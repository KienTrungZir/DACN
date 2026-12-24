import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../../domain/models/user_profile.dart';
import '../../../core/classo_theme.dart';

class WeeklyDigestView extends StatefulWidget {
  const WeeklyDigestView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<WeeklyDigestView> createState() => _WeeklyDigestViewState();
}

class _WeeklyDigestViewState extends State<WeeklyDigestView> {
  UserProfile? _profile;
  String? _selectedStudentId;
  WeeklyDigestData? _digest;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final session = widget.authRepository.session;
    if (session == null) return;
    setState(() => _loading = true);
    try {
      final profile = await widget.portalRepository.fetchUserProfile(session);
      final studentId = _selectedStudentId ??
          (profile.children.isNotEmpty ? profile.children.first.id : null);
      final digest = await widget.portalRepository.fetchWeeklyDigest(
        studentId: studentId,
        isDemo: session.isDemo,
      );
      if (!mounted) return;
      setState(() {
        _profile = profile;
        _selectedStudentId = studentId;
        _digest = digest;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Không tải được bản tóm tắt tuần: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final d = _digest;
    return Scaffold(
      appBar: AppBar(title: const Text('Tóm tắt tuần của con')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading || d == null
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if ((_profile?.children.length ?? 0) > 1) ...[
                    Wrap(
                      spacing: 8,
                      children: _profile!.children.map((c) {
                        return ChoiceChip(
                          label: Text('${c.fullName} (${c.className})'),
                          selected: c.id == _selectedStudentId,
                          onSelected: (_) {
                            setState(() => _selectedStudentId = c.id);
                            _load();
                          },
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 12),
                  ],
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: ClassoColors.deepNavy,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'TUẦN ${d.weekLabel}',
                          style: const TextStyle(
                            color: Color(0xFF93C5FD),
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${d.studentName} · Lớp ${d.className}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            Expanded(
                              child: _DigestStat(
                                label: 'Chuyên cần',
                                value: '${d.attendanceRatePercent}%',
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _DigestStat(
                                label: 'Điểm mới',
                                value: '${d.grades.length}',
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: _DigestStat(
                                label: 'Bài tập',
                                value: '${d.homeworkCompleted}/${d.homeworkTotal}',
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Bản tóm tắt theo mẫu',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            d.templateSummary,
                            style: const TextStyle(fontSize: 13, height: 1.5),
                          ),
                          const SizedBox(height: 10),
                          OutlinedButton.icon(
                            onPressed: () {
                              Clipboard.setData(ClipboardData(text: d.templateSummary));
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Đã sao chép bản tóm tắt tuần!')),
                              );
                            },
                            icon: const Icon(Icons.copy, size: 16),
                            label: const Text('Sao chép để gửi gia đình'),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (d.grades.isNotEmpty) ...[
                    const SizedBox(height: 16),
                    const Text(
                      'Điểm số mới trong tuần',
                      style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 8),
                    ...d.grades.map(
                      (g) => Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          title: Text(
                            '${g.subjectName} · ${g.assessmentLabel}',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          subtitle: g.comment != null && g.comment!.isNotEmpty
                              ? Text(g.comment!, style: const TextStyle(fontSize: 12))
                              : null,
                          trailing: CircleAvatar(
                            backgroundColor: ClassoColors.sapphireBlue.withValues(alpha: 0.14),
                            child: Text(
                              g.score != null ? g.score!.toStringAsFixed(1) : '—',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                color: ClassoColors.sapphireBlue,
                                fontSize: 13,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                  if (d.teacherComments.isNotEmpty) ...[
                    const SizedBox(height: 16),
                    const Text(
                      'Nhận xét của Giáo viên',
                      style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 8),
                    ...d.teacherComments.map(
                      (c) => Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          leading: const Icon(Icons.format_quote, color: ClassoColors.indigo),
                          title: Text(
                            c.source,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                          ),
                          subtitle: Text(c.text, style: const TextStyle(fontSize: 13)),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
      ),
    );
  }
}

class _DigestStat extends StatelessWidget {
  const _DigestStat({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 18,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: const TextStyle(color: Color(0xFFCBD5E1), fontSize: 11),
          ),
        ],
      ),
    );
  }
}
