import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

class FeedView extends StatefulWidget {
  const FeedView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<FeedView> createState() => _FeedViewState();
}

class _FeedViewState extends State<FeedView> {
  List<FeedPostItem> _posts = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final list = await widget.portalRepository.fetchFeedPosts(isDemo: isDemo);
    if (mounted) setState(() => _posts = list);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Bảng tin Trường học')),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _posts.length,
        itemBuilder: (context, index) {
          final post = _posts[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          if (post.pinned)
                            Container(
                              margin: const EdgeInsets.only(right: 6),
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                              decoration: BoxDecoration(
                                color: ClassoColors.sapphireBlue.withValues(alpha: 0.14),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Text(
                                'GHIM',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w800,
                                  color: ClassoColors.sapphireBlue,
                                ),
                              ),
                            ),
                          Text(
                            '#${post.tag}',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: ClassoColors.indigo,
                            ),
                          ),
                        ],
                      ),
                      Text(
                        post.createdAt,
                        style: const TextStyle(fontSize: 11, color: ClassoColors.textSecondary),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    post.title,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    post.content,
                    style: const TextStyle(fontSize: 13, color: ClassoColors.textSecondary),
                  ),
                  const SizedBox(height: 10),
                  const Divider(height: 1),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        post.authorName,
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                      ),
                      TextButton.icon(
                        onPressed: () {
                          setState(() {
                            _posts = widget.portalRepository.toggleFeedLike(post.id);
                          });
                        },
                        icon: Icon(
                          post.likedByMe ? Icons.favorite : Icons.favorite_border,
                          size: 18,
                          color: post.likedByMe ? ClassoColors.rose : ClassoColors.textSecondary,
                        ),
                        label: Text(
                          '${post.likes}',
                          style: TextStyle(
                            color: post.likedByMe ? ClassoColors.rose : ClassoColors.textSecondary,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
