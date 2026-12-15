import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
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
  List<SubjectGrade> _grades = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final items = await widget.portalRepository.fetchGrades(isDemo: isDemo);
    if (mounted) setState(() => _grades = items);
  }

  @override
  Widget build(BuildContext context) {
    final gpa = _grades.isEmpty
        ? 0.0
        : _grades.map((e) => e.average).reduce((a, b) => a + b) / _grades.length;

    return Scaffold(
      appBar: AppBar(title: const Text('Bảng điểm Học kỳ I')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            color: ClassoColors.deepNavy,
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Trần Văn C · Lớp 10A1',
                        style: TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
                      ),
                      SizedBox(height: 4),
                      Text(
                        'Học lực: Giỏi',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    decoration: BoxDecoration(
                      color: ClassoColors.emerald,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      'ĐTB ${gpa.toStringAsFixed(1)}',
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
    );
  }
}
