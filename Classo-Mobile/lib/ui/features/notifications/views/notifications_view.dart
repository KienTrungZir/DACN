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

  Future<void> _acknowledge(String id) async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final ok = await widget.portalRepository.acknowledgeNotification(id, isDemo: isDemo);
    if (!mounted || !ok) return;
    setState(() {
      _items = _items
          .map(
            (item) => item.id == id
                ? item.copyWith(
                    isRead: true,
                    isAcknowledged: true,
                    acknowledgedAt: DateTime.now().toIso8601String(),
                  )
                : item,
          )
          .toList();
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Đã ghi nhận xác nhận đã đọc tới Nhà trường!')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final unread = _items.where((i) => !i.isRead).length;
    return Scaffold(
      appBar: AppBar(
        title: Text('Thông báo ($unread chưa đọc)'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView.builder(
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
                          Flexible(
                            child: Text(
                              item.isUrgent ? 'KHẨN CẤP · ${item.senderName}' : item.senderName,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                                color: item.isUrgent
                                    ? ClassoColors.rose
                                    : ClassoColors.sapphireBlue,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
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
                      if (item.requireAcknowledge) ...[
                        const SizedBox(height: 10),
                        if (item.isAcknowledged)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.verified, size: 15, color: ClassoColors.emerald),
                                SizedBox(width: 6),
                                Text(
                                  'Đã xác nhận đã đọc',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                    color: ClassoColors.emerald,
                                  ),
                                ),
                              ],
                            ),
                          )
                        else
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton.icon(
                              onPressed: () => _acknowledge(item.id),
                              style: FilledButton.styleFrom(
                                backgroundColor: ClassoColors.sapphireBlue,
                              ),
                              icon: const Icon(Icons.check_circle_outline, size: 16),
                              label: const Text('Tôi đã đọc và xác nhận'),
                            ),
                          ),
                      ],
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
