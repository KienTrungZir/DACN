import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../../domain/models/user_profile.dart';
import '../../../core/classo_theme.dart';

class _AutoChecklistItem {
  const _AutoChecklistItem({
    required this.key,
    required this.title,
    required this.subtitle,
    required this.isFromTeacher,
  });

  final String key;
  final String title;
  final String subtitle;
  final bool isFromTeacher;
}

class TimetableChecklistView extends StatefulWidget {
  const TimetableChecklistView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<TimetableChecklistView> createState() => _TimetableChecklistViewState();
}

class _TimetableChecklistViewState extends State<TimetableChecklistView> {
  UserProfile? _profile;
  String? _selectedStudentId;
  List<TimetableSlot> _slots = const [];
  List<ClassChecklistItemData> _teacherItems = const [];
  int _selectedDay = 2; // 2=Thứ 2 .. 6=Thứ 6
  final Set<String> _checkedKeys = {};
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    final nowWd = DateTime.now().weekday; // 1=Mon..7=Sun
    _selectedDay = (nowWd >= 1 && nowWd <= 5) ? nowWd + 1 : 2;
    _load();
  }

  ChildSummary? get _activeChild {
    final children = _profile?.children ?? const [];
    if (children.isEmpty) return null;
    return children.firstWhere(
      (c) => c.id == _selectedStudentId,
      orElse: () => children.first,
    );
  }

  int get _tomorrowDayOfWeek {
    final wd = DateTime.now().weekday; // 1=Mon..5=Fri, 6=Sat, 7=Sun
    if (wd >= 1 && wd <= 4) return wd + 2; // Tue(3)..Fri(6)
    return 2; // Next Monday
  }

  Future<void> _load() async {
    final session = widget.authRepository.session;
    if (session == null) return;
    setState(() => _loading = true);
    final profile = await widget.portalRepository.fetchUserProfile(session);
    final child = profile.children.isNotEmpty
        ? profile.children.firstWhere(
            (c) => c.id == _selectedStudentId,
            orElse: () => profile.children.first,
          )
        : null;
    final slots = await widget.portalRepository.fetchFullTimetable(
      studentId: child?.id,
      isDemo: session.isDemo,
    );
    final checklist = await widget.portalRepository.fetchClassChecklist(
      classId: child?.classId ?? '',
      isDemo: session.isDemo,
    );
    if (!mounted) return;
    setState(() {
      _profile = profile;
      _selectedStudentId = child?.id;
      _slots = slots;
      _teacherItems = checklist;
      _loading = false;
    });
  }

  List<_AutoChecklistItem> _buildTomorrowChecklist() {
    final tomorrow = _tomorrowDayOfWeek;
    final tomorrowSlots = _slots.where((s) => s.dayOfWeek == tomorrow).toList();
    final items = <_AutoChecklistItem>[];

    if (tomorrow == 2) {
      items.add(
        const _AutoChecklistItem(
          key: 'auto-monday-uniform',
          title: 'Áo sơ mi trắng & Khăn quàng đỏ (Chào cờ)',
          subtitle: 'Quy định đồng phục Thứ Hai hàng tuần',
          isFromTeacher: false,
        ),
      );
    }

    final seen = <String>{};
    for (final slot in tomorrowSlots) {
      final lower = slot.subjectName.toLowerCase();
      if (lower.contains('thể chất') || lower.contains('thể dục')) {
        if (seen.add('pe')) {
          items.add(
            const _AutoChecklistItem(
              key: 'auto-pe',
              title: 'Đồ thể dục, giày thể thao & bình nước cá nhân',
              subtitle: 'Có tiết Giáo dục Thể chất',
              isFromTeacher: false,
            ),
          );
        }
      } else if (lower.contains('mĩ thuật') || lower.contains('mỹ thuật')) {
        if (seen.add('art')) {
          items.add(
            const _AutoChecklistItem(
              key: 'auto-art',
              title: 'Hộp bút màu, giấy vẽ & kéo thủ công',
              subtitle: 'Có tiết Mĩ thuật',
              isFromTeacher: false,
            ),
          );
        }
      } else if (lower.contains('âm nhạc')) {
        if (seen.add('music')) {
          items.add(
            const _AutoChecklistItem(
              key: 'auto-music',
              title: 'Vở chép nhạc & nhạc cụ (thanh phách/sáo)',
              subtitle: 'Có tiết Âm nhạc',
              isFromTeacher: false,
            ),
          );
        }
      } else if (lower.contains('tin học')) {
        if (seen.add('it')) {
          items.add(
            const _AutoChecklistItem(
              key: 'auto-it',
              title: 'Sách giáo khoa & vở ghi Tin học',
              subtitle: 'Có tiết thực hành phòng Tin học',
              isFromTeacher: false,
            ),
          );
        }
      }
    }

    items.add(
      const _AutoChecklistItem(
        key: 'auto-books',
        title: 'Sách giáo khoa, vở bài tập & hộp bút đầy đủ',
        subtitle: 'Chuẩn bị theo các môn ngày Thứ ${''}',
        isFromTeacher: false,
      ),
    );

    for (final t in _teacherItems.where((x) => x.dayOfWeek == tomorrow)) {
      items.add(
        _AutoChecklistItem(
          key: 'teacher-${t.id}',
          title: t.title,
          subtitle: '${t.createdByName}${t.note != null && t.note!.isNotEmpty ? ' · ${t.note}' : ''}',
          isFromTeacher: true,
        ),
      );
    }

    return items;
  }

  @override
  Widget build(BuildContext context) {
    final daySlots = _slots.where((s) => s.dayOfWeek == _selectedDay).toList()
      ..sort((a, b) => a.period.compareTo(b.period));
    final morning = daySlots.where((s) => !s.isAfternoon).toList();
    final afternoon = daySlots.where((s) => s.isAfternoon).toList();
    final tomorrowChecklist = _buildTomorrowChecklist();

    return Scaffold(
      appBar: AppBar(title: const Text('TKB Sáng – Chiều & Đồ dùng')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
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
                          selected: c.id == _activeChild?.id,
                          onSelected: (_) {
                            setState(() => _selectedStudentId = c.id);
                            _load();
                          },
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 12),
                  ],
                  // Tomorrow Supply Checklist Card
                  Card(
                    color: const Color(0xFFEEF2FF),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              const Icon(Icons.backpack_outlined, color: ClassoColors.indigo),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'Nhắc chuẩn bị cặp sách ngày mai (Thứ $_tomorrowDayOfWeek)',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 14,
                                    color: ClassoColors.deepNavy,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          ...tomorrowChecklist.map((item) {
                            final checked = _checkedKeys.contains(item.key);
                            return CheckboxListTile(
                              dense: true,
                              contentPadding: EdgeInsets.zero,
                              value: checked,
                              onChanged: (v) {
                                setState(() {
                                  if (v == true) {
                                    _checkedKeys.add(item.key);
                                  } else {
                                    _checkedKeys.remove(item.key);
                                  }
                                });
                              },
                              title: Text(
                                item.isFromTeacher ? '[GVCN dặn] ${item.title}' : item.title,
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  decoration: checked ? TextDecoration.lineThrough : null,
                                ),
                              ),
                              subtitle: Text(
                                item.subtitle,
                                style: const TextStyle(fontSize: 11),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Thời khóa biểu 2 buổi / ngày',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [2, 3, 4, 5, 6].map((d) {
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text('Thứ $d'),
                            selected: _selectedDay == d,
                            onSelected: (_) => setState(() => _selectedDay = d),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  _buildSessionHeader('BUỔI SÁNG (Tiết 1 – 4)', Icons.wb_sunny_outlined, ClassoColors.amber),
                  const SizedBox(height: 6),
                  if (morning.isEmpty)
                    const Card(
                      child: ListTile(
                        title: Text('Không có tiết học buổi sáng.', style: TextStyle(fontSize: 13)),
                      ),
                    )
                  else
                    ...morning.map(_buildSlotCard),
                  const SizedBox(height: 12),
                  _buildSessionHeader('BUỔI CHIỀU (Tiết 5 – 7)', Icons.wb_twilight, ClassoColors.indigo),
                  const SizedBox(height: 6),
                  if (afternoon.isEmpty)
                    const Card(
                      child: ListTile(
                        title: Text('Không có tiết học buổi chiều.', style: TextStyle(fontSize: 13)),
                      ),
                    )
                  else
                    ...afternoon.map(_buildSlotCard),
                ],
              ),
      ),
    );
  }

  Widget _buildSessionHeader(String title, IconData icon, Color color) {
    return Row(
      children: [
        Icon(icon, size: 16, color: color),
        const SizedBox(width: 6),
        Text(
          title,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w800,
            color: color,
          ),
        ),
      ],
    );
  }

  Widget _buildSlotCard(TimetableSlot slot) {
    final badgeColor = slot.isAfternoon ? ClassoColors.indigo : ClassoColors.sapphireBlue;
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: badgeColor.withValues(alpha: 0.14),
          child: Text(
            'T${slot.period}',
            style: TextStyle(
              fontWeight: FontWeight.bold,
              color: badgeColor,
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
    );
  }
}
