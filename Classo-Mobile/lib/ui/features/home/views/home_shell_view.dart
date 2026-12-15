import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

class HomeShellView extends StatefulWidget {
  const HomeShellView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<HomeShellView> createState() => _HomeShellViewState();
}

class _HomeShellViewState extends State<HomeShellView> {
  List<TimetableSlot> _slots = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final slots = await widget.portalRepository.fetchTodayTimetable(isDemo: isDemo);
    if (mounted) {
      setState(() {
        _slots = slots;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.authRepository,
      builder: (context, _) {
        final session = widget.authRepository.session;
        final isStudent = session?.role == UserRole.student;

        return RefreshIndicator(
          onRefresh: _loadData,
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Container(
                  padding: const EdgeInsets.fromLTRB(20, 52, 20, 24),
                  decoration: BoxDecoration(
                    color: isStudent ? ClassoColors.indigo : ClassoColors.deepNavy,
                    borderRadius: const BorderRadius.vertical(
                      bottom: Radius.circular(24),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            isStudent ? 'CLASSO HỌC SINH' : 'CLASSO PHỤ HUYNH',
                            style: const TextStyle(
                              color: Color(0xFF93C5FD),
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.1,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              session?.schoolName ?? 'THPT Chu Văn An',
                              style: const TextStyle(color: Colors.white, fontSize: 11),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Xin chào, ${session?.fullName ?? 'Thành viên Classo'}',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        isStudent
                            ? 'Mã HS: HS2026-001 · Lớp 10A1 · Học kỳ I'
                            : 'Con: Trần Văn C · Lớp 10A1 · GVCN Nguyễn Văn A',
                        style: const TextStyle(color: Color(0xFFCBD5E1), fontSize: 13),
                      ),
                    ],
                  ),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.all(16),
                sliver: SliverList.list(
                  children: [
                    // Attendance Realtime Status Card
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: const Color(0xFFA7F3D0)),
                      ),
                      child: const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'ĐIỂM DANH HÔM NAY · REALTIME',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF047857),
                            ),
                          ),
                          SizedBox(height: 4),
                          Text(
                            '✓ Đã đến trường đúng giờ',
                            style: TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.bold,
                              color: Color(0xFF065F46),
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'Ghi nhận lúc 07:12 bởi GVCN Nguyễn Văn A · Chuyên cần 98.5%',
                            style: TextStyle(fontSize: 12, color: Color(0xFF047857)),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    // 4 Tiện ích nhanh 1-chạm (đồng bộ Figma Page 03)
                    Row(
                      children: [
                        Expanded(
                          child: _QuickActionTile(
                            icon: Icons.event_note,
                            label: 'Xin nghỉ học',
                            color: ClassoColors.amber,
                            onTap: () => context.push('/leave-requests'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _QuickActionTile(
                            icon: Icons.newspaper,
                            label: 'Bảng tin',
                            color: ClassoColors.sapphireBlue,
                            onTap: () => context.push('/feed'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _QuickActionTile(
                            icon: Icons.chat_bubble_outline,
                            label: 'Nhắn GVCN',
                            color: ClassoColors.emerald,
                            onTap: () => context.push('/chat'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'Thời khóa biểu hôm nay (Lớp 10A1)',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.bold,
                        color: ClassoColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    if (_loading)
                      const Center(child: CircularProgressIndicator())
                    else
                      ..._slots.map(
                        (slot) => Card(
                          margin: const EdgeInsets.only(bottom: 10),
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: ClassoColors.sapphireBlue.withValues(alpha: 0.12),
                              child: Text(
                                'T${slot.period}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: ClassoColors.sapphireBlue,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                            title: Text(
                              slot.subjectName,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                            ),
                            subtitle: Text(
                              '${slot.timeRange} · ${slot.teacherName}',
                              style: const TextStyle(fontSize: 12),
                            ),
                            trailing: Chip(
                              label: Text(slot.room, style: const TextStyle(fontSize: 11)),
                              visualDensity: VisualDensity.compact,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _QuickActionTile extends StatelessWidget {
  const _QuickActionTile({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
          child: Column(
            children: [
              CircleAvatar(
                radius: 18,
                backgroundColor: color.withValues(alpha: 0.14),
                child: Icon(icon, color: color, size: 18),
              ),
              const SizedBox(height: 6),
              Text(
                label,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
