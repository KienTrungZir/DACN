import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/services/offline_cache_service.dart';
import '../../../../data/services/push_notification_service.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../core/classo_theme.dart';

class ProfileView extends StatefulWidget {
  const ProfileView({
    super.key,
    required this.authRepository,
    this.cacheService,
    this.pushService,
  });

  final AuthRepository authRepository;
  final OfflineCacheService? cacheService;
  final PushNotificationService? pushService;

  @override
  State<ProfileView> createState() => _ProfileViewState();
}

class _ProfileViewState extends State<ProfileView> {
  DateTime? _lastSyncedAt;
  int _cachedBuckets = 0;

  @override
  void initState() {
    super.initState();
    _loadCacheStats();
  }

  Future<void> _loadCacheStats() async {
    final cache = widget.cacheService;
    if (cache == null) return;
    final synced = await cache.getLastSyncedAt();
    final buckets = await cache.countCachedBuckets();
    if (!mounted) return;
    setState(() {
      _lastSyncedAt = synced;
      _cachedBuckets = buckets;
    });
  }

  Future<void> _clearCache() async {
    final cache = widget.cacheService;
    if (cache == null) return;
    await cache.clearPortalCache();
    await _loadCacheStats();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Đã xóa bộ nhớ đệm Offline thành công.')),
    );
  }

  String _formatSyncTime(DateTime? dt) {
    if (dt == null) return 'Chưa đồng bộ';
    final d = dt.day.toString().padLeft(2, '0');
    final m = dt.month.toString().padLeft(2, '0');
    final h = dt.hour.toString().padLeft(2, '0');
    final min = dt.minute.toString().padLeft(2, '0');
    return '$h:$min · $d/$m/${dt.year}';
  }

  @override
  Widget build(BuildContext context) {
    final listenables = <Listenable>[
      widget.authRepository,
      if (widget.pushService != null) widget.pushService!,
    ];

    return ListenableBuilder(
      listenable: Listenable.merge(listenables),
      builder: (context, _) {
        final session = widget.authRepository.session;
        final push = widget.pushService;

        return Scaffold(
          appBar: AppBar(title: const Text('Tài khoản & Cài đặt')),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                child: ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: ClassoColors.sapphireBlue,
                    child: Icon(Icons.person, color: Colors.white),
                  ),
                  title: Text(
                    session?.fullName ?? 'Người dùng Classo',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  subtitle: Text(
                    '${session?.role.displayLabel ?? ''} · ${session?.schoolName ?? ''}',
                  ),
                ),
              ),
              if (push != null) ...[
                const SizedBox(height: 12),
                Card(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ListTile(
                        leading: Icon(
                          Icons.notifications_active_outlined,
                          color: push.isRegisteredWithServer
                              ? ClassoColors.emerald
                              : ClassoColors.sapphireBlue,
                        ),
                        title: const Text(
                          'Thông báo đẩy (FCM Push)',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                        subtitle: Text(
                          push.isRegisteredWithServer
                              ? 'Thiết bị đã kết nối máy chủ nhận thông báo tức thì'
                              : 'Chế độ Demo / Chờ kết nối FCM thiết bị thật',
                        ),
                      ),
                      const Divider(height: 1),
                      SwitchListTile(
                        title: const Text('Cảnh báo Điểm danh & Vắng mặt'),
                        value: push.attendanceAlerts,
                        onChanged: (v) =>
                            push.setChannelPreference(attendanceAlerts: v),
                      ),
                      SwitchListTile(
                        title: const Text('Cập nhật Điểm số & Học tập'),
                        value: push.gradeUpdates,
                        onChanged: (v) =>
                            push.setChannelPreference(gradeUpdates: v),
                      ),
                      SwitchListTile(
                        title: const Text('Thông báo từ Nhà trường & GVCN'),
                        value: push.schoolAnnouncements,
                        onChanged: (v) =>
                            push.setChannelPreference(schoolAnnouncements: v),
                      ),
                      SwitchListTile(
                        title: const Text('Tin nhắn Chat lớp & Chat 1-1'),
                        value: push.chatMessages,
                        onChanged: (v) =>
                            push.setChannelPreference(chatMessages: v),
                      ),
                    ],
                  ),
                ),
              ],
              if (widget.cacheService != null) ...[
                const SizedBox(height: 12),
                Card(
                  child: Column(
                    children: [
                      ListTile(
                        leading: const Icon(
                          Icons.offline_pin_outlined,
                          color: ClassoColors.emerald,
                        ),
                        title: const Text(
                          'Bộ nhớ đệm Offline',
                          style: TextStyle(fontWeight: FontWeight.bold),
                        ),
                        subtitle: Text(
                          'Đồng bộ gần nhất: ${_formatSyncTime(_lastSyncedAt)} · $_cachedBuckets mục đã lưu',
                        ),
                        trailing: TextButton(
                          onPressed: _clearCache,
                          child: const Text('Xóa cache'),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              if (session?.isDemo == true) ...[
                const SizedBox(height: 12),
                Card(
                  child: Column(
                    children: [
                      ListTile(
                        leading: const Icon(Icons.swap_horiz, color: ClassoColors.indigo),
                        title: const Text('Chuyển sang giao diện Phụ huynh (Demo)'),
                        onTap: () =>
                            widget.authRepository.switchDemoRole(UserRole.parent),
                      ),
                      const Divider(height: 1),
                      ListTile(
                        leading: const Icon(Icons.backpack_outlined, color: ClassoColors.emerald),
                        title: const Text('Chuyển sang giao diện Học sinh (Demo)'),
                        onTap: () =>
                            widget.authRepository.switchDemoRole(UserRole.student),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 16),
              OutlinedButton.icon(
                onPressed: widget.authRepository.logout,
                style: OutlinedButton.styleFrom(
                  foregroundColor: ClassoColors.rose,
                  side: const BorderSide(color: ClassoColors.rose),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                icon: const Icon(Icons.logout),
                label: const Text(
                  'Đăng xuất',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
