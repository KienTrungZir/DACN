import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

const _commonAllergens = [
  'Hải sản / Cá',
  'Sữa bò',
  'Đậu phộng / Hạt',
  'Trứng',
  'Đậu nành',
  'Gluten / Lúa mì',
];

class MealsView extends StatefulWidget {
  const MealsView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<MealsView> createState() => _MealsViewState();
}

class _MealsViewState extends State<MealsView> {
  WeeklyMealsData? _data;
  String? _selectedStudentId;
  bool _loading = true;
  bool _savingAllergy = false;

  Set<String> _allergens = {};
  final _otherController = TextEditingController();
  final _subController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _otherController.dispose();
    _subController.dispose();
    super.dispose();
  }

  ChildMealsData? get _activeChild {
    final children = _data?.children ?? const [];
    if (children.isEmpty) return null;
    return children.firstWhere(
      (c) => c.studentId == _selectedStudentId,
      orElse: () => children.first,
    );
  }

  void _syncAllergyForm(ChildMealsData? child) {
    if (child == null) return;
    _allergens = Set<String>.from(child.allergens);
    _otherController.text = child.otherAllergy;
    _subController.text = child.substituteNote;
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    setState(() => _loading = true);
    try {
      final data = await widget.portalRepository.fetchWeeklyMeals(isDemo: isDemo);
      if (!mounted) return;
      final nextId = _selectedStudentId ??
          (data.children.isNotEmpty ? data.children.first.studentId : null);
      setState(() {
        _data = data;
        _selectedStudentId = nextId;
        _loading = false;
      });
      _syncAllergyForm(_activeChild);
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Không tải được thực đơn bán trú: $e')),
      );
    }
  }

  Future<void> _toggleMealCut(MealMenuDay day, MealCutItem? existingCut) async {
    final child = _activeChild;
    if (child == null) return;
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    try {
      if (existingCut != null) {
        await widget.portalRepository.cancelMealCut(
          cutId: existingCut.id,
          mealDate: day.dateStr,
          isDemo: isDemo,
        );
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Đã hủy báo cắt cơm ngày ${day.dateStr}.')),
          );
        }
      } else {
        await widget.portalRepository.requestMealCut(
          studentId: child.studentId,
          mealDate: day.dateStr,
          reason: 'Phụ huynh báo cắt cơm trên Classo Mobile',
          isDemo: isDemo,
        );
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                'Đã báo cắt cơm ${day.dayLabel} (${day.dateStr}) — Hoàn ${_formatVnd(_data?.mealPricePerDay ?? 35000)}.',
              ),
            ),
          );
        }
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.toString())),
        );
      }
    }
  }

  Future<void> _saveAllergy() async {
    final child = _activeChild;
    if (child == null) return;
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    setState(() => _savingAllergy = true);
    try {
      await widget.portalRepository.updateDietaryProfile(
        studentId: child.studentId,
        allergens: _allergens.toList(),
        otherAllergy: _otherController.text,
        substituteNote: _subController.text,
        isDemo: isDemo,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Đã đồng bộ hồ sơ dị ứng thực phẩm tới Nhà bếp & GVCN!'),
          ),
        );
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _savingAllergy = false);
    }
  }

  String _formatVnd(int v) {
    final s = v.toString();
    final buf = StringBuffer();
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 == 0) buf.write('.');
      buf.write(s[i]);
    }
    buf.write('đ');
    return buf.toString();
  }

  @override
  Widget build(BuildContext context) {
    final child = _activeChild;
    final menu = _data?.menu ?? const [];
    final cutMap = {
      for (final c in (child?.cuts ?? const <MealCutItem>[])) c.mealDate: c,
    };

    return Scaffold(
      appBar: AppBar(title: const Text('Bán trú · Cắt cơm & Dị ứng')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFFBEB),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFFDE68A)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.schedule, color: ClassoColors.amber),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Quy chế bếp ăn: Báo hoặc hủy cắt cơm trước ${_data?.cutoffLabel ?? '08:00'} sáng để hoàn ${_formatVnd(_data?.mealPricePerDay ?? 35000)}/ngày.',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF92400E),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  if ((_data?.children.length ?? 0) > 1) ...[
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      children: _data!.children.map((c) {
                        final selected = c.studentId == child?.studentId;
                        return ChoiceChip(
                          label: Text('${c.fullName} (${c.className})'),
                          selected: selected,
                          onSelected: (_) {
                            setState(() => _selectedStudentId = c.studentId);
                            _syncAllergyForm(c);
                          },
                        );
                      }).toList(),
                    ),
                  ],
                  if (child != null) ...[
                    const SizedBox(height: 12),
                    Card(
                      color: const Color(0xFFECFDF5),
                      child: ListTile(
                        leading: const CircleAvatar(
                          backgroundColor: ClassoColors.emerald,
                          child: Icon(Icons.savings_outlined, color: Colors.white),
                        ),
                        title: Text(
                          'Tháng này đã cắt ${child.monthCutCount} bữa',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                        ),
                        subtitle: Text(
                          'Hoàn dự kiến: ${_formatVnd(child.monthRefundAmount)} (trừ vào kỳ thu kế tiếp)',
                          style: const TextStyle(fontSize: 12),
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: 16),
                  const Text(
                    'Thực đơn tuần (Bữa trưa & Bữa xế)',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  ...menu.map((day) {
                    final existingCut = cutMap[day.dateStr];
                    final isCut = existingCut != null;
                    final clashAllergens = child == null
                        ? const <String>[]
                        : day.allergenTags
                            .where((tag) => child.allergens.contains(tag))
                            .toList();

                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                        side: BorderSide(
                          color: day.isToday
                              ? ClassoColors.sapphireBlue
                              : Colors.grey.shade200,
                          width: day.isToday ? 1.5 : 1,
                        ),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  '${day.dayLabel} · ${day.dateStr}${day.isToday ? ' (Hôm nay)' : ''}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 14,
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: isCut
                                        ? const Color(0xFFFFF1F2)
                                        : const Color(0xFFECFDF5),
                                    borderRadius: BorderRadius.circular(20),
                                  ),
                                  child: Text(
                                    isCut ? 'Đã cắt cơm' : 'Ăn bán trú',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                      color: isCut ? ClassoColors.rose : ClassoColors.emerald,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text('• Món mặn: ${day.lunchMain}', style: const TextStyle(fontSize: 13)),
                            Text('• Món phụ: ${day.lunchSide}', style: const TextStyle(fontSize: 13)),
                            Text('• Canh: ${day.lunchSoup} · Tráng miệng: ${day.fruit}',
                                style: const TextStyle(fontSize: 13)),
                            Text(
                              '• Bữa xế: ${day.afternoonSnack}',
                              style: const TextStyle(
                                fontSize: 12,
                                color: ClassoColors.sapphireBlue,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            if (clashAllergens.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFFF1F2),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  '⚠ Cảnh báo dị ứng: Thực đơn có ${clashAllergens.join(', ')} (Nhà bếp sẽ chuẩn bị suất thay thế).',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: ClassoColors.rose,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                            const SizedBox(height: 10),
                            if (day.canModify)
                              SizedBox(
                                width: double.infinity,
                                child: isCut
                                    ? OutlinedButton.icon(
                                        onPressed: () => _toggleMealCut(day, existingCut),
                                        icon: const Icon(Icons.undo, size: 16),
                                        label: const Text('Hủy cắt cơm (Ăn lại)'),
                                      )
                                    : FilledButton.icon(
                                        onPressed: () => _toggleMealCut(day, null),
                                        style: FilledButton.styleFrom(
                                          backgroundColor: ClassoColors.amber,
                                        ),
                                        icon: const Icon(Icons.no_meals_outlined, size: 16),
                                        label: const Text('Báo cắt cơm (Hoàn 35.000đ)'),
                                      ),
                              )
                            else
                              Text(
                                '🔒 ${day.lockReason ?? 'Đã khóa báo cắt cơm'}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: ClassoColors.textSecondary,
                                  fontStyle: FontStyle.italic,
                                ),
                              ),
                          ],
                        ),
                      ),
                    );
                  }),
                  const SizedBox(height: 16),
                  const Text(
                    'Khai báo Dị ứng thực phẩm (Đồng bộ Nhà bếp & GVCN)',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: _commonAllergens.map((al) {
                              final selected = _allergens.contains(al);
                              return FilterChip(
                                label: Text(al, style: const TextStyle(fontSize: 12)),
                                selected: selected,
                                selectedColor: const Color(0xFFFFE4E6),
                                onSelected: (v) {
                                  setState(() {
                                    if (v) {
                                      _allergens.add(al);
                                    } else {
                                      _allergens.remove(al);
                                    }
                                  });
                                },
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _otherController,
                            decoration: const InputDecoration(
                              labelText: 'Dị ứng thực phẩm khác (nếu có)',
                              hintText: 'VD: Mè, mật ong, kiwi...',
                            ),
                          ),
                          const SizedBox(height: 10),
                          TextField(
                            controller: _subController,
                            decoration: const InputDecoration(
                              labelText: 'Đề xuất món thay thế cho Nhà bếp',
                              hintText: 'VD: Đổi tôm/cá sang thịt nạc băm',
                            ),
                          ),
                          const SizedBox(height: 12),
                          FilledButton.icon(
                            onPressed: _savingAllergy ? null : _saveAllergy,
                            style: FilledButton.styleFrom(
                              backgroundColor: ClassoColors.sapphireBlue,
                            ),
                            icon: const Icon(Icons.save_outlined, size: 18),
                            label: Text(
                              _savingAllergy ? 'Đang lưu...' : 'Lưu hồ sơ dị ứng',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}
