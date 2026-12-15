import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

class LeaveRequestsView extends StatefulWidget {
  const LeaveRequestsView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<LeaveRequestsView> createState() => _LeaveRequestsViewState();
}

class _LeaveRequestsViewState extends State<LeaveRequestsView> {
  final _reasonController = TextEditingController();
  String _selectedDate = '09/12/2026';
  List<LeaveRequestItem> _items = const [];

  static const _quickReasons = [
    'Con bị sốt / cảm cúm cần nghỉ theo dõi tại nhà',
    'Con đi khám bệnh theo lịch hẹn bác sĩ',
    'Gia đình có việc riêng đột xuất',
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _reasonController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final list = await widget.portalRepository.fetchLeaveRequests(isDemo: isDemo);
    if (mounted) setState(() => _items = list);
  }

  Future<void> _submit() async {
    final reason = _reasonController.text.trim();
    if (reason.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng nhập hoặc chọn lý do xin nghỉ học.')),
      );
      return;
    }
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    await widget.portalRepository.submitLeaveRequest(
      fromDate: _selectedDate,
      toDate: _selectedDate,
      reason: reason,
      isDemo: isDemo,
    );
    _reasonController.clear();
    await _load();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã gửi đơn xin nghỉ tới GVCN Nguyễn Văn A!')),
      );
    }
  }

  Color _statusColor(LeaveRequestStatus status) {
    switch (status) {
      case LeaveRequestStatus.approved:
        return ClassoColors.emerald;
      case LeaveRequestStatus.rejected:
        return ClassoColors.rose;
      case LeaveRequestStatus.pending:
        return ClassoColors.amber;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Đơn xin nghỉ học')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    'Gửi đơn xin phép nghỉ học',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Học sinh: Trần Văn C · Lớp 10A1 · GVCN: Nguyễn Văn A',
                    style: TextStyle(fontSize: 12, color: ClassoColors.textSecondary),
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: _selectedDate,
                    decoration: const InputDecoration(labelText: 'Ngày xin nghỉ'),
                    items: const [
                      DropdownMenuItem(value: '08/12/2026', child: Text('Hôm nay (08/12/2026)')),
                      DropdownMenuItem(value: '09/12/2026', child: Text('Ngày mai (09/12/2026)')),
                      DropdownMenuItem(value: '10/12/2026', child: Text('Thứ Năm (10/12/2026)')),
                    ],
                    onChanged: (v) {
                      if (v != null) setState(() => _selectedDate = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: _quickReasons
                        .map(
                          (text) => ActionChip(
                            label: Text(text, style: const TextStyle(fontSize: 11)),
                            onPressed: () => _reasonController.text = text,
                          ),
                        )
                        .toList(),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _reasonController,
                    maxLines: 3,
                    decoration: const InputDecoration(
                      labelText: 'Lý do chi tiết',
                      hintText: 'Nhập lý do xin nghỉ học...',
                    ),
                  ),
                  const SizedBox(height: 14),
                  FilledButton.icon(
                    onPressed: _submit,
                    style: FilledButton.styleFrom(
                      backgroundColor: ClassoColors.sapphireBlue,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                    icon: const Icon(Icons.send, size: 18),
                    label: const Text('Gửi đơn tới GVCN', style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          const Text(
            'Lịch sử đơn đã gửi',
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 10),
          ..._items.map(
            (item) => Card(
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
                          'Ngày nghỉ: ${item.fromDate}',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: _statusColor(item.status).withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            item.status.label,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: _statusColor(item.status),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(item.reason, style: const TextStyle(fontSize: 13)),
                    if (item.reviewNote != null) ...[
                      const SizedBox(height: 6),
                      Text(
                        item.reviewNote!,
                        style: const TextStyle(
                          fontSize: 12,
                          color: ClassoColors.emerald,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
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
