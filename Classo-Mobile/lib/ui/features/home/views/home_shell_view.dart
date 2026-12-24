import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../../domain/models/user_profile.dart';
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
  UserProfile? _profile;
  AttendanceToday? _attendance;
  AdminDashboardSummary? _adminSummary;
  List<LeaveInboxItem> _pendingLeaves = const [];
  List<HomeworkSummary> _homeworks = const [];
  List<TimetableSlot> _slots = const [];
  List<ParentActionItem> _parentActions = const [];
  List<MedicationRequestItem> _pendingMeds = const [];
  bool _loading = true;
  String? _loadedKey;

  @override
  void initState() {
    super.initState();
    widget.authRepository.addListener(_onSessionChanged);
    _loadData();
  }

  @override
  void dispose() {
    widget.authRepository.removeListener(_onSessionChanged);
    super.dispose();
  }

  void _onSessionChanged() {
    final session = widget.authRepository.session;
    final key = '${session?.userId}:${session?.role.apiValue}:${session?.isDemo}';
    if (key != _loadedKey) {
      _loadData();
    }
  }

  Future<void> _loadData() async {
    final session = widget.authRepository.session;
    if (session == null) return;
    _loadedKey = '${session.userId}:${session.role.apiValue}:${session.isDemo}';

    setState(() => _loading = true);
    final isDemo = session.isDemo;

    final profileFuture = widget.portalRepository.fetchUserProfile(session);
    final slotsFuture = (session.role == UserRole.schoolAdmin || session.role == UserRole.schoolNurse)
        ? Future.value(const <TimetableSlot>[])
        : widget.portalRepository.fetchTodayTimetable(isDemo: isDemo);

    final attendanceFuture = (session.role == UserRole.parent || session.role == UserRole.student)
        ? widget.portalRepository.fetchTodayAttendance(session)
        : Future<AttendanceToday?>.value(null);

    final adminFuture = session.role == UserRole.schoolAdmin
        ? widget.portalRepository.fetchAdminDashboard(isDemo: isDemo)
        : Future<AdminDashboardSummary?>.value(null);

    final leavesFuture = (session.role == UserRole.teacher || session.role == UserRole.schoolAdmin)
        ? widget.portalRepository.fetchLeaveInbox(isDemo: isDemo)
        : Future.value(const <LeaveInboxItem>[]);

    final homeworksFuture = session.role == UserRole.student
        ? widget.portalRepository.fetchHomeworks(isDemo: isDemo)
        : Future.value(const <HomeworkSummary>[]);

    final parentActionsFuture = session.role == UserRole.parent
        ? widget.portalRepository.fetchParentTodayActions(isDemo: isDemo)
        : Future.value(const <ParentActionItem>[]);

    final medsFuture = session.role == UserRole.schoolNurse
        ? widget.portalRepository.fetchMedications(role: session.role, isDemo: isDemo)
        : Future.value(const <MedicationRequestItem>[]);

    final results = await Future.wait([
      profileFuture,
      slotsFuture,
      attendanceFuture,
      adminFuture,
      leavesFuture,
      homeworksFuture,
      parentActionsFuture,
      medsFuture,
    ]);

    if (!mounted) return;
    setState(() {
      _profile = results[0] as UserProfile;
      _slots = results[1] as List<TimetableSlot>;
      _attendance = results[2] as AttendanceToday?;
      _adminSummary = results[3] as AdminDashboardSummary?;
      _pendingLeaves = (results[4] as List<LeaveInboxItem>)
          .where((l) => l.status == LeaveRequestStatus.pending)
          .toList();
      _homeworks = results[5] as List<HomeworkSummary>;
      _parentActions = results[6] as List<ParentActionItem>;
      _pendingMeds = (results[7] as List<MedicationRequestItem>)
          .where((m) => m.status == 'PENDING_NURSE' || m.status == 'APPROVED')
          .toList();
      _loading = false;
    });
  }

  Future<void> _toggleHomework(HomeworkSummary hw) async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    await widget.portalRepository.toggleHomework(hw.id, isDemo: isDemo);
    if (!mounted) return;
    setState(() {
      _homeworks = _homeworks
          .map((item) => item.id == hw.id ? item.copyWith(done: !item.done) : item)
          .toList();
    });
  }

  Color _headerColor(UserRole role) {
    switch (role) {
      case UserRole.schoolAdmin:
        return const Color(0xFF0F172A);
      case UserRole.teacher:
        return const Color(0xFF0F4C5C);
      case UserRole.schoolNurse:
        return const Color(0xFF9F1239);
      case UserRole.student:
        return ClassoColors.indigo;
      case UserRole.parent:
        return ClassoColors.deepNavy;
    }
  }

  String _portalBadge(UserRole role) {
    switch (role) {
      case UserRole.schoolAdmin:
        return 'CLASSO BAN GIÁM HIỆU';
      case UserRole.teacher:
        return 'CLASSO GIÁO VIÊN';
      case UserRole.schoolNurse:
        return 'CLASSO Y TẾ TRƯỜNG';
      case UserRole.student:
        return 'CLASSO HỌC SINH';
      case UserRole.parent:
        return 'CLASSO PHỤ HUYNH';
    }
  }

  String _subtitleForRole(UserRole role, UserProfile? p) {
    final yearPart = (p != null && p.academicYearName.isNotEmpty)
        ? ' · ${p.academicYearName}'
        : '';
    switch (role) {
      case UserRole.schoolAdmin:
        return 'Bảng điều hành Ban Giám Hiệu$yearPart';
      case UserRole.teacher:
        final homeroom = (p != null && p.homeroomClasses.isNotEmpty)
            ? 'GVCN ${p.homeroomClasses.join(', ')}'
            : 'Giáo viên bộ môn';
        final spec = (p != null && p.specialtySubject.isNotEmpty)
            ? ' · Môn ${p.specialtySubject}'
            : '';
        return '$homeroom$spec$yearPart';
      case UserRole.schoolNurse:
        return 'Phòng Y tế học đường · Kiểm duyệt đơn thuốc & Nhật ký uống thuốc$yearPart';
      case UserRole.student:
        final code = (p != null && p.studentCode.isNotEmpty) ? 'Mã HS: ${p.studentCode}' : 'Học sinh';
        final cls = (p != null && p.className.isNotEmpty) ? ' · Lớp ${p.className}' : '';
        return '$code$cls$yearPart';
      case UserRole.parent:
        if (p != null && p.children.isNotEmpty) {
          final c = p.children.first;
          final gvcn = c.homeroomTeacherName.isNotEmpty ? ' · GVCN ${c.homeroomTeacherName}' : '';
          return 'Con: ${c.fullName} · Lớp ${c.className}$gvcn';
        }
        return 'Theo dõi chuyên cần & kết quả học tập của con$yearPart';
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.authRepository,
      builder: (context, _) {
        final session = widget.authRepository.session;
        final role = _profile?.role ?? session?.role ?? UserRole.parent;

        return RefreshIndicator(
          onRefresh: _loadData,
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Container(
                  padding: const EdgeInsets.fromLTRB(20, 52, 20, 24),
                  decoration: BoxDecoration(
                    color: _headerColor(role),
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
                            _portalBadge(role),
                            style: const TextStyle(
                              color: Color(0xFF93C5FD),
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.1,
                            ),
                          ),
                          Flexible(
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.14),
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Text(
                                _profile?.schoolName ?? session?.schoolName ?? 'Classo',
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(color: Colors.white, fontSize: 11),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Xin chào, ${_profile?.fullName ?? session?.fullName ?? 'Thành viên Classo'}',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        _subtitleForRole(role, _profile),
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
                    if (role == UserRole.schoolAdmin) ..._buildAdminBody(context),
                    if (role == UserRole.teacher) ..._buildTeacherBody(context),
                    if (role == UserRole.schoolNurse) ..._buildNurseBody(context),
                    if (role == UserRole.parent) ..._buildParentBody(context),
                    if (role == UserRole.student) ..._buildStudentBody(context),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  List<Widget> _buildAdminBody(BuildContext context) {
    final kpi = _adminSummary;
    final rateText = kpi?.attendanceRate != null
        ? '${kpi!.attendanceRate!.toStringAsFixed(1)}%'
        : 'Chưa có lượt';

    return [
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: const Color(0xFFEFF6FF),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFBFDBFE)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'CHỈ SỐ TOÀN TRƯỜNG HÔM NAY',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: ClassoColors.sapphireBlue,
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: _KpiMiniTile(
                    label: 'Học sinh',
                    value: '${kpi?.totalStudents ?? '—'}',
                    color: ClassoColors.sapphireBlue,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _KpiMiniTile(
                    label: 'Giáo viên',
                    value: '${kpi?.totalTeachers ?? '—'}',
                    color: ClassoColors.indigo,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _KpiMiniTile(
                    label: 'Lớp học',
                    value: '${kpi?.totalClasses ?? '—'}',
                    color: ClassoColors.emerald,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              'Chuyên cần hôm nay: $rateText · Đơn xin nghỉ chờ duyệt: ${kpi?.pendingLeaves ?? _pendingLeaves.length}',
              style: const TextStyle(fontSize: 12, color: ClassoColors.textSecondary),
            ),
          ],
        ),
      ),
      const SizedBox(height: 16),
      Row(
        children: [
          Expanded(
            child: _QuickActionTile(
              icon: Icons.approval_outlined,
              label: 'Duyệt đơn (${_pendingLeaves.length})',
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
              label: 'Trao đổi GV',
              color: ClassoColors.emerald,
              onTap: () => context.push('/chat'),
            ),
          ),
        ],
      ),
      const SizedBox(height: 20),
      const Text(
        'Đơn xin nghỉ chờ xử lý toàn trường',
        style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
      ),
      const SizedBox(height: 10),
      if (_loading)
        const Center(child: CircularProgressIndicator())
      else if (_pendingLeaves.isEmpty)
        const Card(
          child: ListTile(
            leading: Icon(Icons.check_circle_outline, color: ClassoColors.emerald),
            title: Text('Không có đơn xin nghỉ nào đang chờ duyệt'),
          ),
        )
      else
        ..._pendingLeaves.take(5).map(
              (item) => Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: ListTile(
                  title: Text(
                    '${item.studentName} · Lớp ${item.className}',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  subtitle: Text('${item.fromDate}: ${item.reason}'),
                  trailing: TextButton(
                    onPressed: () => context.push('/leave-requests'),
                    child: const Text('Xử lý'),
                  ),
                ),
              ),
            ),
    ];
  }

  List<Widget> _buildTeacherBody(BuildContext context) {
    final homeroom = _profile?.homeroomClasses.join(', ') ?? '';
    return [
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: const Color(0xFFF0FDFA),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFF99F6E4)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'NHIỆM VỤ GIẢNG DẠY & CHỦ NHIỆM',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: Color(0xFF0F766E),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              homeroom.isNotEmpty
                  ? 'Chủ nhiệm lớp: $homeroom · ${_pendingLeaves.length} đơn nghỉ chờ duyệt'
                  : '${_profile?.assignments.length ?? 0} lớp bộ môn được phân công',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Color(0xFF115E59),
              ),
            ),
            const SizedBox(height: 2),
            Text(
              'Hôm nay có ${_slots.length} tiết giảng dạy theo Thời khóa biểu',
              style: const TextStyle(fontSize: 12, color: Color(0xFF0F766E)),
            ),
          ],
        ),
      ),
      const SizedBox(height: 16),
      Row(
        children: [
          Expanded(
            child: _QuickActionTile(
              icon: Icons.fact_check_outlined,
              label: 'Duyệt đơn (${_pendingLeaves.length})',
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
              label: 'Nhắn PH & Lớp',
              color: ClassoColors.emerald,
              onTap: () => context.push('/chat'),
            ),
          ),
        ],
      ),
      const SizedBox(height: 20),
      const Text(
        'Lịch giảng dạy hôm nay',
        style: TextStyle(
          fontSize: 15,
          fontWeight: FontWeight.bold,
          color: ClassoColors.textPrimary,
        ),
      ),
      const SizedBox(height: 10),
      ..._buildTimetableList(emptyText: 'Hôm nay thầy/cô chưa có tiết giảng dạy nào.'),
    ];
  }

  List<Widget> _buildNurseBody(BuildContext context) {
    final waiting = _pendingMeds.where((m) => m.status == 'PENDING_NURSE').toList();
    final active = _pendingMeds.where((m) => m.status == 'APPROVED').toList();

    return [
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: const Color(0xFFFFF1F2),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFFECDD3)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'PHÒNG Y TẾ HỌC ĐƯỜNG · HÔM NAY',
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: ClassoColors.rose,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              '${waiting.length} đơn thuốc chờ duyệt · ${active.length} đơn đang cho uống',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Color(0xFF881337),
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'Kiểm duyệt ảnh đơn thuốc bác sĩ và ghi nhật ký sau mỗi cữ uống thuốc của học sinh.',
              style: TextStyle(fontSize: 12, color: Color(0xFF9F1239)),
            ),
          ],
        ),
      ),
      const SizedBox(height: 14),
      Row(
        children: [
          Expanded(
            child: _QuickActionTile(
              icon: Icons.medication_outlined,
              label: 'Duyệt đơn thuốc',
              color: ClassoColors.rose,
              onTap: () => context.push('/medications'),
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
              label: 'Trao đổi PH',
              color: ClassoColors.emerald,
              onTap: () => context.push('/chat'),
            ),
          ),
        ],
      ),
      const SizedBox(height: 18),
      const Text(
        'Hàng đợi đơn thuốc cần xử lý',
        style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
      ),
      const SizedBox(height: 8),
      if (_loading)
        const Center(child: CircularProgressIndicator())
      else if (_pendingMeds.isEmpty)
        const Card(
          child: ListTile(
            leading: Icon(Icons.check_circle_outline, color: ClassoColors.emerald),
            title: Text('Không có đơn thuốc nào cần xử lý lúc này.'),
          ),
        )
      else
        ..._pendingMeds.take(5).map(
              (m) => Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: ListTile(
                  title: Text(
                    '${m.medicineName} · ${m.studentName} (${m.className})',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  subtitle: Text('${m.dosage} · ${m.startDate} → ${m.endDate}'),
                  trailing: TextButton(
                    onPressed: () => context.push('/medications'),
                    child: const Text('Mở'),
                  ),
                ),
              ),
            ),
    ];
  }

  List<Widget> _buildParentBody(BuildContext context) {
    final className = _profile?.primaryClassName ?? '';
    final scheduleTitle = className.isNotEmpty
        ? 'Thời khóa biểu hôm nay (Lớp $className)'
        : 'Thời khóa biểu hôm nay';

    return [
      _buildAttendanceCard(),
      if (_parentActions.isNotEmpty) ...[
        const SizedBox(height: 14),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Việc cần làm hôm nay (${_parentActions.length})',
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.bold,
                color: ClassoColors.textPrimary,
              ),
            ),
            TextButton(
              onPressed: () => context.push('/weekly-digest'),
              child: const Text('Tóm tắt tuần →', style: TextStyle(fontSize: 12)),
            ),
          ],
        ),
        ..._parentActions.take(4).map((act) {
          final sevColor = act.severity == 'HIGH'
              ? ClassoColors.rose
              : act.severity == 'MEDIUM'
                  ? ClassoColors.amber
                  : ClassoColors.sapphireBlue;
          return Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: sevColor.withValues(alpha: 0.14),
                child: Icon(
                  act.type == 'TUITION'
                      ? Icons.qr_code_2
                      : act.type == 'CONSENT'
                          ? Icons.fact_check_outlined
                          : act.type == 'MEDICATION'
                              ? Icons.medication_outlined
                              : Icons.notifications_active_outlined,
                  color: sevColor,
                  size: 18,
                ),
              ),
              title: Text(
                act.title,
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
              ),
              subtitle: Text(
                act.subtitle,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11),
              ),
              trailing: Text(
                act.ctaLabel,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                  color: sevColor,
                ),
              ),
              onTap: () => context.push(act.route),
            ),
          );
        }),
      ],
      const SizedBox(height: 12),
      _buildAiBanner(context, 'Hỏi AI về điểm số, chuyên cần của con & quy chế trường'),
      const SizedBox(height: 14),
      const Text(
        'Tiện ích Phụ huynh',
        style: TextStyle(
          fontSize: 15,
          fontWeight: FontWeight.bold,
          color: ClassoColors.textPrimary,
        ),
      ),
      const SizedBox(height: 8),
      Row(
        children: [
          Expanded(
            child: _QuickActionTile(
              icon: Icons.restaurant_menu,
              label: 'Bán trú & Cơm',
              color: ClassoColors.emerald,
              onTap: () => context.push('/meals'),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _QuickActionTile(
              icon: Icons.backpack_outlined,
              label: 'TKB & Đồ dùng',
              color: ClassoColors.indigo,
              onTap: () => context.push('/timetable'),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _QuickActionTile(
              icon: Icons.qr_code_2,
              label: 'Học phí QR',
              color: ClassoColors.sapphireBlue,
              onTap: () => context.push('/tuition'),
            ),
          ),
        ],
      ),
      const SizedBox(height: 8),
      Row(
        children: [
          Expanded(
            child: _QuickActionTile(
              icon: Icons.fact_check_outlined,
              label: 'Phiếu đồng ý',
              color: const Color(0xFF7C3AED),
              onTap: () => context.push('/consents'),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _QuickActionTile(
              icon: Icons.medication_outlined,
              label: 'Dặn thuốc',
              color: ClassoColors.rose,
              onTap: () => context.push('/medications'),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _QuickActionTile(
              icon: Icons.summarize_outlined,
              label: 'Tóm tắt tuần',
              color: const Color(0xFF0F766E),
              onTap: () => context.push('/weekly-digest'),
            ),
          ),
        ],
      ),
      const SizedBox(height: 8),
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
      Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Text(
              scheduleTitle,
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.bold,
                color: ClassoColors.textPrimary,
              ),
            ),
          ),
          TextButton(
            onPressed: () => context.push('/timetable'),
            child: const Text('Cả tuần & Đồ dùng →', style: TextStyle(fontSize: 12)),
          ),
        ],
      ),
      const SizedBox(height: 10),
      ..._buildTimetableList(emptyText: 'Chưa có lịch học được xếp cho lớp hôm nay.'),
    ];
  }

  List<Widget> _buildStudentBody(BuildContext context) {
    final className = _profile?.primaryClassName ?? '';
    final scheduleTitle = className.isNotEmpty
        ? 'Thời khóa biểu hôm nay (Lớp $className)'
        : 'Thời khóa biểu hôm nay';

    return [
      _buildAttendanceCard(),
      const SizedBox(height: 12),
      _buildAiBanner(context, 'Hỏi AI về bảng điểm, bài tập, lịch thi & quy chế phòng thi'),
      const SizedBox(height: 12),
      Row(
        children: [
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
              label: 'Nhắn lớp học',
              color: ClassoColors.emerald,
              onTap: () => context.push('/chat'),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: _QuickActionTile(
              icon: Icons.assignment_outlined,
              label: 'Đơn nghỉ phép',
              color: ClassoColors.amber,
              onTap: () => context.push('/leave-requests'),
            ),
          ),
        ],
      ),
      if (_homeworks.isNotEmpty) ...[
        const SizedBox(height: 20),
        Text(
          'Bài tập về nhà (${_homeworks.where((h) => !h.done).length} chưa xong)',
          style: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.bold,
            color: ClassoColors.textPrimary,
          ),
        ),
        const SizedBox(height: 8),
        ..._homeworks.take(4).map(
              (hw) => Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: CheckboxListTile(
                  value: hw.done,
                  onChanged: (_) => _toggleHomework(hw),
                  title: Text(
                    hw.title,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      decoration: hw.done ? TextDecoration.lineThrough : null,
                    ),
                  ),
                  subtitle: Text(
                    '${hw.subjectName}${hw.dueDate.isNotEmpty ? ' · Hạn ${hw.dueDate}' : ''}',
                    style: const TextStyle(fontSize: 11),
                  ),
                ),
              ),
            ),
      ],
      const SizedBox(height: 20),
      Text(
        scheduleTitle,
        style: const TextStyle(
          fontSize: 15,
          fontWeight: FontWeight.bold,
          color: ClassoColors.textPrimary,
        ),
      ),
      const SizedBox(height: 10),
      ..._buildTimetableList(emptyText: 'Hôm nay em không có tiết học nào.'),
    ];
  }

  Widget _buildAiBanner(BuildContext context, String subtitle) {
    return Card(
      color: const Color(0xFFEEF2FF),
      child: ListTile(
        leading: const CircleAvatar(
          backgroundColor: ClassoColors.sapphireBlue,
          child: Icon(Icons.auto_awesome, color: Colors.white, size: 18),
        ),
        title: const Text(
          'Trợ lý AI Classo (RAG)',
          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
        ),
        subtitle: Text(subtitle, style: const TextStyle(fontSize: 12)),
        trailing: const Icon(Icons.chevron_right, color: ClassoColors.sapphireBlue),
        onTap: () => context.push('/ai'),
      ),
    );
  }

  Widget _buildAttendanceCard() {
    final att = _attendance;
    final isWarning = att?.status == AttendanceStatus.unexcusedAbsence ||
        att?.status == AttendanceStatus.late;
    final isAbsentExcused = att?.status == AttendanceStatus.excusedAbsence;
    final bgColor = isWarning
        ? const Color(0xFFFFF1F2)
        : isAbsentExcused
            ? const Color(0xFFFFFBEB)
            : const Color(0xFFECFDF5);
    final borderColor = isWarning
        ? const Color(0xFFFECDD3)
        : isAbsentExcused
            ? const Color(0xFFFDE68A)
            : const Color(0xFFA7F3D0);
    final textColor = isWarning
        ? const Color(0xFFBE123C)
        : isAbsentExcused
            ? const Color(0xFFB45309)
            : const Color(0xFF047857);

    final statusHeadline = att?.status != null
        ? '✓ ${att!.statusLabel}'
        : 'Đang chờ GV điểm danh hôm nay';
    final subInfo = att?.recordedBy != null && att!.recordedBy!.isNotEmpty
        ? 'Ghi nhận bởi ${att.recordedBy}${att.reason != null ? ' · ${att.reason}' : ''}'
        : (att?.statusLabel ?? 'Dữ liệu điểm danh đồng bộ realtime từ giáo viên');

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'ĐIỂM DANH HÔM NAY · REALTIME',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w800,
              color: textColor,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            statusHeadline,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: textColor,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subInfo,
            style: TextStyle(fontSize: 12, color: textColor),
          ),
        ],
      ),
    );
  }

  List<Widget> _buildTimetableList({required String emptyText}) {
    if (_loading) {
      return const [Center(child: CircularProgressIndicator())];
    }
    if (_slots.isEmpty) {
      return [
        Card(
          child: ListTile(
            leading: const Icon(Icons.event_available_outlined, color: ClassoColors.sapphireBlue),
            title: Text(emptyText, style: const TextStyle(fontSize: 13)),
          ),
        ),
      ];
    }
    return _slots
        .map(
          (slot) => Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: (slot.isAfternoon
                        ? ClassoColors.indigo
                        : ClassoColors.sapphireBlue)
                    .withValues(alpha: 0.12),
                child: Text(
                  'T${slot.period}',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    color: slot.isAfternoon
                        ? ClassoColors.indigo
                        : ClassoColors.sapphireBlue,
                    fontSize: 13,
                  ),
                ),
              ),
              title: Text(
                slot.subjectName,
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
              ),
              subtitle: Text(
                '${slot.isAfternoon ? 'Chiều' : 'Sáng'} · ${slot.timeRange} · ${slot.teacherName}',
                style: const TextStyle(fontSize: 12),
              ),
              trailing: Chip(
                label: Text(slot.room, style: const TextStyle(fontSize: 11)),
                visualDensity: VisualDensity.compact,
              ),
            ),
          ),
        )
        .toList();
  }
}

class _KpiMiniTile extends StatelessWidget {
  const _KpiMiniTile({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: color,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: const TextStyle(fontSize: 11, color: ClassoColors.textSecondary),
          ),
        ],
      ),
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
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
