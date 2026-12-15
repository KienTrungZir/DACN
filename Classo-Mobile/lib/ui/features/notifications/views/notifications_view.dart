import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

class NotificationsView extends StatefulWidget {
  const NotificationsView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<NotificationsView> createState() => _NotificationsViewState();
}

class _NotificationsViewState extends State<NotificationsView> {
  List<AppNotification> _items = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final list = await widget.portalRepository.fetchInbox(isDemo: isDemo);
    if (mounted) setState(() => _items = list);
  }

  void _markRead(String id) {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    widget.portalRepository.markNotificationRead(id, isDemo: isDemo);
    setState(() {
      _items = _items
          .map((item) => item.id == id ? item.copyWith(isRead: true) : item)
          .toList();
    });
  }

  @override
  Widget build(BuildContext context) {
    final unread = _items.where((i) => !i.isRead).length;
    return Scaffold(
      appBar: AppBar(
        title: Text('Thông báo ($unread chưa đọc)'),
      ),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _items.length,
        itemBuilder: (context, index) {
          final item = _items[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            color: item.isRead ? Colors.white : const Color(0xFFEFF6FF),
            child: InkWell(
              borderRadius: BorderRadius.circular(16),
              onTap: () => _markRead(item.id),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          item.isUrgent ? 'KHẨN CẤP · ${item.senderName}' : item.senderName,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: item.isUrgent
                                ? ClassoColors.rose
                                : ClassoColors.sapphireBlue,
                          ),
                        ),
                        Text(
                          item.createdAt,
                          style: const TextStyle(
                            fontSize: 11,
                            color: ClassoColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      item.title,
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      item.content,
                      style: const TextStyle(
                        fontSize: 13,
                        color: ClassoColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
