import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../../domain/models/user_profile.dart';
import '../../../core/classo_theme.dart';

class MedicationsView extends StatefulWidget {
  const MedicationsView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<MedicationsView> createState() => _MedicationsViewState();
}

class _MedicationsViewState extends State<MedicationsView> {
  UserProfile? _profile;
  List<MedicationRequestItem> _items = const [];
  bool _loading = true;
  bool _submitting = false;

  String? _selectedStudentId;
  final _medicineController = TextEditingController();
  final _dosageController = TextEditingController();
  final _startController = TextEditingController();
  final _endController = TextEditingController();
  final _imageUrlController = TextEditingController();
  final _allergyController = TextEditingController();
  final Set<String> _selectedTimes = {'Sau ăn trưa (11:30)'};

  static const _timeSlots = [
    'Đầu giờ sáng (07:45)',
    'Sau ăn trưa (11:30)',
    'Sau bữa xế (14:45)',
  ];

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    String fmt(DateTime d) =>
        '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
    _startController.text = fmt(now);
    _endController.text = fmt(now.add(const Duration(days: 2)));
    _load();
  }

  @override
  void dispose() {
    _medicineController.dispose();
    _dosageController.dispose();
    _startController.dispose();
    _endController.dispose();
    _imageUrlController.dispose();
    _allergyController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final session = widget.authRepository.session;
    if (session == null) return;
    setState(() => _loading = true);
    final profile = await widget.portalRepository.fetchUserProfile(session);
    final list = await widget.portalRepository.fetchMedications(
      role: profile.role,
      isDemo: session.isDemo,
    );
    if (!mounted) return;
    setState(() {
      _profile = profile;
      _selectedStudentId ??=
          profile.children.isNotEmpty ? profile.children.first.id : null;
      _items = list;
      _loading = false;
    });
  }

  Future<void> _submitParentRequest() async {
    if (_medicineController.text.trim().isEmpty ||
        _dosageController.text.trim().isEmpty ||
        _startController.text.trim().isEmpty ||
        _endController.text.trim().isEmpty ||
        _imageUrlController.text.trim().length < 10) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Bắt buộc nhập tên thuốc, liều lượng, ngày bắt đầu, ngày kết thúc và ảnh đơn thuốc bác sĩ!',
          ),
        ),
      );
      return;
    }
    final studentId = _selectedStudentId ??
        (_profile?.children.isNotEmpty == true ? _profile!.children.first.id : 'demo-student-1');
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    setState(() => _submitting = true);
    try {
      await widget.portalRepository.submitMedicationRequest(
        studentId: studentId,
        medicineName: _medicineController.text,
        dosage: _dosageController.text,
        scheduleTimes: _selectedTimes.isEmpty ? ['Sau ăn trưa (11:30)'] : _selectedTimes.toList(),
        startDate: _startController.text.trim(),
        endDate: _endController.text.trim(),
        prescriptionImageUrl: _imageUrlController.text.trim(),
        allergyNotes: _allergyController.text,
        isDemo: isDemo,
      );
      _medicineController.clear();
      _dosageController.clear();
      _imageUrlController.clear();
      _allergyController.clear();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Đã gửi phiếu dặn thuốc tới Phòng Y tế trường để kiểm duyệt!'),
          ),
        );
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _review(MedicationRequestItem item, bool approve) async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    try {
      await widget.portalRepository.reviewMedication(
        id: item.id,
        approve: approve,
        nurseNote: approve
            ? 'Đã kiểm tra đơn thuốc bác sĩ, đồng ý tiếp nhận cho uống tại Phòng Y tế.'
            : 'Vui lòng bổ sung ảnh đơn thuốc rõ chữ ký bác sĩ.',
        isDemo: isDemo,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(approve ? 'Đã phê duyệt đơn thuốc!' : 'Đã từ chối đơn thuốc.'),
          ),
        );
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    }
  }

  Future<void> _logGiven(MedicationRequestItem item) async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final today = DateTime.now().toIso8601String().substring(0, 10);
    final slot = item.scheduleTimes.isNotEmpty ? item.scheduleTimes.first : 'Sau ăn trưa (11:30)';
    try {
      await widget.portalRepository.logMedicationAdministered(
        requestId: item.id,
        administeredDate: today,
        timeSlot: slot,
        note: 'Học sinh đã uống đủ liều, sức khỏe ổn định.',
        isDemo: isDemo,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã ghi nhận nhật ký cho uống thuốc và báo Phụ huynh!')),
        );
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'APPROVED':
      case 'COMPLETED':
        return ClassoColors.emerald;
      case 'REJECTED':
        return ClassoColors.rose;
      default:
        return ClassoColors.amber;
    }
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'APPROVED':
        return 'Y tế đã duyệt';
      case 'COMPLETED':
        return 'Hoàn thành';
      case 'REJECTED':
        return 'Từ chối';
      default:
        return 'Chờ Y tế duyệt';
    }
  }

  @override
  Widget build(BuildContext context) {
    final role = _profile?.role ?? widget.authRepository.session?.role ?? UserRole.parent;
    final isParent = role == UserRole.parent;
    final canReview = role == UserRole.schoolNurse || role == UserRole.schoolAdmin;
    final canLog = canReview || role == UserRole.teacher;

    return Scaffold(
      appBar: AppBar(
        title: Text(isParent ? 'Dặn thuốc & Y tế trường' : 'Quản lý Dặn thuốc Y tế'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if (isParent) ...[
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Text(
                              'Gửi phiếu dặn thuốc mới',
                              style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                            ),
                            const SizedBox(height: 4),
                            const Text(
                              'Bắt buộc ghi rõ ngày bắt đầu – kết thúc (tối đa 14 ngày) và đính kèm ảnh đơn thuốc bác sĩ để Y tế trường kiểm duyệt.',
                              style: TextStyle(fontSize: 12, color: ClassoColors.textSecondary),
                            ),
                            if ((_profile?.children.length ?? 0) > 1) ...[
                              const SizedBox(height: 10),
                              DropdownButtonFormField<String>(
                                initialValue: _selectedStudentId,
                                decoration: const InputDecoration(labelText: 'Chọn con'),
                                items: _profile!.children
                                    .map((c) => DropdownMenuItem(
                                          value: c.id,
                                          child: Text('${c.fullName} (${c.className})'),
                                        ))
                                    .toList(),
                                onChanged: (v) => setState(() => _selectedStudentId = v),
                              ),
                            ],
                            const SizedBox(height: 10),
                            TextField(
                              controller: _medicineController,
                              decoration: const InputDecoration(
                                labelText: 'Tên thuốc *',
                                hintText: 'VD: Siro ho Prospan',
                              ),
                            ),
                            const SizedBox(height: 10),
                            TextField(
                              controller: _dosageController,
                              decoration: const InputDecoration(
                                labelText: 'Liều lượng & cách dùng *',
                                hintText: 'VD: 5ml sau ăn trưa 15 phút',
                              ),
                            ),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                Expanded(
                                  child: TextField(
                                    controller: _startController,
                                    decoration: const InputDecoration(
                                      labelText: 'Từ ngày * (YYYY-MM-DD)',
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: TextField(
                                    controller: _endController,
                                    decoration: const InputDecoration(
                                      labelText: 'Đến ngày * (YYYY-MM-DD)',
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 6,
                              children: _timeSlots.map((slot) {
                                final selected = _selectedTimes.contains(slot);
                                return FilterChip(
                                  label: Text(slot, style: const TextStyle(fontSize: 11)),
                                  selected: selected,
                                  onSelected: (v) {
                                    setState(() {
                                      if (v) {
                                        _selectedTimes.add(slot);
                                      } else {
                                        _selectedTimes.remove(slot);
                                      }
                                    });
                                  },
                                );
                              }).toList(),
                            ),
                            const SizedBox(height: 10),
                            TextField(
                              controller: _imageUrlController,
                              decoration: InputDecoration(
                                labelText: 'Link ảnh đơn thuốc bác sĩ (Bắt buộc) *',
                                hintText: 'https://...',
                                suffixIcon: TextButton(
                                  onPressed: () {
                                    _imageUrlController.text =
                                        'https://placehold.co/600x400/eff6ff/1d4ed8?text=Don+thuoc+bac+si';
                                  },
                                  child: const Text('Ảnh mẫu', style: TextStyle(fontSize: 11)),
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),
                            TextField(
                              controller: _allergyController,
                              decoration: const InputDecoration(
                                labelText: 'Lưu ý dị ứng thuốc (nếu có)',
                              ),
                            ),
                            const SizedBox(height: 12),
                            FilledButton.icon(
                              onPressed: _submitting ? null : _submitParentRequest,
                              style: FilledButton.styleFrom(
                                backgroundColor: ClassoColors.rose,
                                padding: const EdgeInsets.symmetric(vertical: 13),
                              ),
                              icon: const Icon(Icons.medical_services_outlined, size: 18),
                              label: Text(_submitting ? 'Đang gửi...' : 'Gửi tới Phòng Y tế trường'),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                  ],
                  Text(
                    isParent
                        ? 'Lịch sử đơn thuốc & Nhật ký đã uống (${_items.length})'
                        : 'Danh sách phiếu dặn thuốc (${_items.length})',
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  if (_items.isEmpty)
                    const Card(
                      child: ListTile(
                        title: Text('Hiện chưa có phiếu dặn thuốc nào.'),
                      ),
                    )
                  else
                    ..._items.map((item) {
                      final color = _statusColor(item.status);
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Text(
                                      '${item.medicineName} · ${item.studentName} (${item.className})',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.bold,
                                        fontSize: 14,
                                      ),
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: color.withValues(alpha: 0.14),
                                      borderRadius: BorderRadius.circular(20),
                                    ),
                                    child: Text(
                                      _statusLabel(item.status),
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        color: color,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text('Liều dùng: ${item.dosage}', style: const TextStyle(fontSize: 13)),
                              Text(
                                'Hiệu lực: ${item.startDate} → ${item.endDate} · Giờ: ${item.scheduleTimes.join(', ')}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: ClassoColors.textSecondary,
                                ),
                              ),
                              if (item.nurseNote != null && item.nurseNote!.isNotEmpty) ...[
                                const SizedBox(height: 4),
                                Text(
                                  'Y tế (${item.reviewerName ?? 'Phòng Y tế'}): ${item.nurseNote}',
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: color,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                              if (item.logs.isNotEmpty) ...[
                                const Divider(height: 16),
                                const Text(
                                  'Nhật ký đã cho uống:',
                                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                                ),
                                ...item.logs.map(
                                  (log) => Text(
                                    '✓ ${log.administeredDate} · ${log.timeSlot} (${log.administeredBy})',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: ClassoColors.emerald,
                                    ),
                                  ),
                                ),
                              ],
                              if (canReview && item.status == 'PENDING_NURSE') ...[
                                const SizedBox(height: 10),
                                Row(
                                  children: [
                                    Expanded(
                                      child: FilledButton.icon(
                                        onPressed: () => _review(item, true),
                                        style: FilledButton.styleFrom(
                                          backgroundColor: ClassoColors.emerald,
                                        ),
                                        icon: const Icon(Icons.check, size: 16),
                                        label: const Text('Y tế Duyệt'),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: OutlinedButton.icon(
                                        onPressed: () => _review(item, false),
                                        style: OutlinedButton.styleFrom(
                                          foregroundColor: ClassoColors.rose,
                                          side: const BorderSide(color: ClassoColors.rose),
                                        ),
                                        icon: const Icon(Icons.close, size: 16),
                                        label: const Text('Từ chối'),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                              if (canLog && item.status == 'APPROVED') ...[
                                const SizedBox(height: 10),
                                SizedBox(
                                  width: double.infinity,
                                  child: FilledButton.icon(
                                    onPressed: () => _logGiven(item),
                                    style: FilledButton.styleFrom(
                                      backgroundColor: ClassoColors.sapphireBlue,
                                    ),
                                    icon: const Icon(Icons.medication_liquid, size: 16),
                                    label: const Text('Ghi nhận đã cho uống thuốc hôm nay'),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    }),
                ],
              ),
      ),
    );
  }
}
