import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../../domain/models/user_profile.dart';
import '../../../core/classo_theme.dart';

class GradesView extends StatefulWidget {
  const GradesView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<GradesView> createState() => _GradesViewState();
}

class _GradesViewState extends State<GradesView> {
  UserProfile? _profile;
  List<SubjectGrade> _grades = const [];
  SchoolAnalyticsSummary? _analytics;
  bool _loading = true;
  String? _loadedKey;

  @override
  void initState() {
    super.initState();
    widget.authRepository.addListener(_onSessionChanged);
    _load();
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
      _load();
    }
  }

  Future<void> _load() async {
    final session = widget.authRepository.session;
    if (session == null) return;
    _loadedKey = '${session.userId}:${session.role.apiValue}:${session.isDemo}';

    setState(() => _loading = true);
    final profile = await widget.portalRepository.fetchUserProfile(session);
    final role = profile.role;

    List<SubjectGrade> grades = const [];
    SchoolAnalyticsSummary? analytics;

    if (role == UserRole.schoolAdmin) {
      analytics = await widget.portalRepository.fetchSchoolAnalytics(isDemo: session.isDemo);
    } else if (role == UserRole.parent || role == UserRole.student) {
      grades = await widget.portalRepository.fetchGrades(
        isDemo: session.isDemo,
        role: role,
      );
    }

    if (!mounted) return;
    setState(() {
      _profile = profile;
      _grades = grades;
      _analytics = analytics;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.authRepository,
      builder: (context, _) {
        final role = _profile?.role ?? widget.authRepository.session?.role ?? UserRole.parent;

        if (role == UserRole.schoolAdmin) {
          return _buildAdminAnalyticsView();
        }
        if (role == UserRole.teacher) {
          return _buildTeacherAssignmentsView(context);
        }
        if (role == UserRole.schoolNurse) {
          return Scaffold(
            appBar: AppBar(title: const Text('Quản lý Dặn thuốc Y tế')),
            body: Padding(
              padding: const EdgeInsets.all(20),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const CircleAvatar(
                        radius: 28,
                        backgroundColor: Color(0xFFFFE4E6),
                        child: Icon(Icons.medication, color: ClassoColors.rose, size: 30),
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        'Hàng đợi Dặn thuốc từ Phụ huynh',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Kiểm duyệt ảnh đơn thuốc bác sĩ, phê duyệt lịch uống và ghi nhận nhật ký cho học sinh uống thuốc mỗi ngày.',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 13, color: ClassoColors.textSecondary),
                      ),
                      const SizedBox(height: 16),
                      FilledButton.icon(
                        onPressed: () => context.push('/medications'),
                        style: FilledButton.styleFrom(backgroundColor: ClassoColors.rose),
                        icon: const Icon(Icons.open_in_new, size: 18),
                        label: const Text('Mở hàng đợi Dặn thuốc'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        }
        return _buildStudentOrParentGradesView(role);
      },
    );
  }

  Widget _buildAdminAnalyticsView() {
    final stats = _analytics;
    return Scaffold(
      appBar: AppBar(title: const Text('Học lực toàn trường')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Card(
              color: const Color(0xFF0F172A),
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _profile?.schoolName ?? 'Toàn trường',
                      style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Tổng số: ${stats?.totalStudents ?? 0} học sinh',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            if (_loading)
              const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator()))
            else ...[
              _AnalyticsTile('Học lực Giỏi', stats?.gioi ?? 0, ClassoColors.emerald),
              _AnalyticsTile('Học lực Khá', stats?.kha ?? 0, ClassoColors.sapphireBlue),
              _AnalyticsTile('Học lực Trung bình', stats?.trungBinh ?? 0, ClassoColors.amber),
              _AnalyticsTile('Học lực Yếu', stats?.yeu ?? 0, ClassoColors.rose),
              if ((stats?.ungraded ?? 0) > 0)
                _AnalyticsTile('Chưa đủ điểm xếp loại', stats!.ungraded, Colors.blueGrey),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildTeacherAssignmentsView(BuildContext context) {
    final homerooms = _profile?.homeroomClasses ?? const [];
    final assignments = _profile?.assignments ?? const [];

    return Scaffold(
      appBar: AppBar(title: const Text('Phân công giảng dạy')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Card(
              color: const Color(0xFF0F4C5C),
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Mã GV: ${_profile?.teacherCode.isNotEmpty == true ? _profile!.teacherCode : 'GV'} · ${_profile?.specialtySubject ?? 'Bộ môn'}',
                      style: const TextStyle(color: Color(0xFF99F6E4), fontSize: 12),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      homerooms.isNotEmpty
                          ? 'Chủ nhiệm: ${homerooms.join(', ')}'
                          : 'Giáo viên Bộ môn',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: FilledButton.icon(
                    onPressed: () => context.push('/leave-requests'),
                    style: FilledButton.styleFrom(backgroundColor: ClassoColors.sapphireBlue),
                    icon: const Icon(Icons.fact_check_outlined, size: 18),
                    label: const Text('Duyệt đơn nghỉ'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => context.push('/chat'),
                    icon: const Icon(Icons.chat_bubble_outline, size: 18),
                    label: const Text('Chat PH & Lớp'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),
            const Text(
              'Danh sách lớp & môn được phân công',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),
            if (_loading)
              const Center(child: CircularProgressIndicator())
            else if (assignments.isEmpty)
              const Card(
                child: ListTile(
                  leading: Icon(Icons.info_outline, color: ClassoColors.sapphireBlue),
                  title: Text('Chưa có phân công giảng dạy trong niên khóa này.'),
                ),
              )
            else
              ...assignments.map(
                (a) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundColor: Color(0xFFE0F2FE),
                      child: Icon(Icons.book_outlined, color: ClassoColors.sapphireBlue),
                    ),
                    title: Text(
                      'Môn ${a.subjectName}',
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                    subtitle: Text('Lớp ${a.className}'),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildStudentOrParentGradesView(UserRole role) {
    final scored = _grades.where((e) => e.average > 0).toList();
    final gpa = scored.isEmpty
        ? 0.0
        : scored.map((e) => e.average).reduce((a, b) => a + b) / scored.length;
    final rankLabel = computeRankFromGpa(gpa);

    String studentLine;
    if (role == UserRole.parent && (_profile?.children.isNotEmpty ?? false)) {
      final c = _profile!.children.first;
      studentLine = '${c.fullName} · Lớp ${c.className}';
    } else if (role == UserRole.student && _profile != null) {
      final cls = _profile!.className.isNotEmpty ? ' · Lớp ${_profile!.className}' : '';
      studentLine = '${_profile!.fullName}$cls';
    } else {
      studentLine = widget.authRepository.session?.fullName ?? 'Học sinh';
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(role == UserRole.student ? 'Kết quả học tập' : 'Bảng điểm của con'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Card(
              color: role == UserRole.student ? ClassoColors.indigo : ClassoColors.deepNavy,
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Flexible(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            studentLine,
                            style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Học lực: $rankLabel',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      decoration: BoxDecoration(
                        color: ClassoColors.emerald,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        gpa > 0 ? 'ĐTB ${gpa.toStringAsFixed(1)}' : 'ĐTB —',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w800,
                          fontSize: 16,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            if (_loading)
              const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator()))
            else if (_grades.isEmpty)
              const Card(
                child: ListTile(
                  leading: Icon(Icons.school_outlined, color: ClassoColors.sapphireBlue),
                  title: Text('Chưa có điểm môn học nào được nhập trong học kỳ này.'),
                ),
              )
            else
              ..._grades.map(
                (g) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              g.subjectName,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                            ),
                            Text(
                              '${g.average.toStringAsFixed(1)} · ${g.rank}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                color: ClassoColors.sapphireBlue,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Miệng: ${g.oral}  |  15p: ${g.quiz15}  |  Giữa kỳ: ${g.midterm}  |  Cuối kỳ: ${g.finalExam}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: ClassoColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _AnalyticsTile extends StatelessWidget {
  const _AnalyticsTile(this.label, this.count, this.color);

  final String label;
  final int count;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: color.withValues(alpha: 0.14),
          child: Icon(Icons.bar_chart, color: color),
        ),
        title: Text(label, style: const TextStyle(fontWeight: FontWeight.bold)),
        trailing: Text(
          '$count HS',
          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15, color: color),
        ),
      ),
    );
  }
}
