import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../../domain/models/user_profile.dart';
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
  late List<String> _dateOptions;
  late String _selectedDate;
  UserProfile? _profile;
  List<LeaveRequestItem> _parentItems = const [];
  List<LeaveInboxItem> _inboxItems = const [];
  bool _loading = true;

  static const _quickReasons = [
    'Con bị sốt / cảm cúm cần nghỉ theo dõi tại nhà',
    'Con đi khám bệnh theo lịch hẹn bác sĩ',
    'Gia đình có việc riêng đột xuất',
  ];

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _dateOptions = List.generate(3, (i) {
      final d = now.add(Duration(days: i));
      return '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
    });
    _selectedDate = _dateOptions.first;
    _load();
  }

  @override
  void dispose() {
    _reasonController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final session = widget.authRepository.session;
    if (session == null) return;
    setState(() => _loading = true);

    final profile = await widget.portalRepository.fetchUserProfile(session);
    final role = profile.role;

    List<LeaveRequestItem> parentItems = const [];
    List<LeaveInboxItem> inboxItems = const [];

    if (role == UserRole.teacher || role == UserRole.schoolAdmin) {
      inboxItems = await widget.portalRepository.fetchLeaveInbox(isDemo: session.isDemo);
    } else if (role == UserRole.parent) {
      parentItems = await widget.portalRepository.fetchLeaveRequests(isDemo: session.isDemo);
    }

    if (!mounted) return;
    setState(() {
      _profile = profile;
      _parentItems = parentItems;
      _inboxItems = inboxItems;
      _loading = false;
    });
  }

  Future<void> _submitParentLeave() async {
    final reason = _reasonController.text.trim();
    if (reason.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng nhập hoặc chọn lý do xin nghỉ học.')),
      );
      return;
    }
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final childId = (_profile?.children.isNotEmpty ?? false) ? _profile!.children.first.id : null;
    await widget.portalRepository.submitLeaveRequest(
      fromDate: _selectedDate,
      toDate: _selectedDate,
      reason: reason,
      isDemo: isDemo,
      studentId: childId,
    );
    _reasonController.clear();
    await _load();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Đã gửi đơn xin nghỉ tới Giáo viên chủ nhiệm!')),
      );
    }
  }

  Future<void> _reviewInboxItem(LeaveInboxItem item, {required bool approve}) async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final ok = await widget.portalRepository.reviewLeaveRequest(
      id: item.id,
      approve: approve,
      reviewNote: approve ? 'Đã duyệt trên ứng dụng Classo Mobile.' : 'Chưa đủ thông tin xác nhận.',
      isDemo: isDemo,
    );
    if (!mounted) return;
    if (ok) {
      setState(() {
        _inboxItems = _inboxItems
            .map((e) => e.id == item.id
                ? e.copyWith(
                    status: approve ? LeaveRequestStatus.approved : LeaveRequestStatus.rejected,
                    reviewNote: approve ? 'Đã phê duyệt & đồng bộ Điểm danh.' : 'Đã từ chối đơn.',
                  )
                : e)
            .toList();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(approve ? 'Đã phê duyệt đơn của ${item.studentName}!' : 'Đã từ chối đơn.'),
        ),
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
    final role = _profile?.role ?? widget.authRepository.session?.role ?? UserRole.parent;

    if (role == UserRole.teacher || role == UserRole.schoolAdmin) {
      return _buildReviewerInboxView(role);
    }
    if (role == UserRole.student) {
      return Scaffold(
        appBar: AppBar(title: const Text('Đơn xin nghỉ phép')),
        body: const Padding(
          padding: EdgeInsets.all(20),
          child: Card(
            child: Padding(
              padding: EdgeInsets.all(18),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.family_restroom, size: 42, color: ClassoColors.sapphireBlue),
                  SizedBox(height: 10),
                  Text(
                    'Quy định nộp đơn xin nghỉ học',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                  SizedBox(height: 6),
                  Text(
                    'Theo quy định an toàn học sinh, Phụ huynh sẽ là người gửi đơn xin phép nghỉ học trực tuyến cho Giáo viên chủ nhiệm xác nhận.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13, color: ClassoColors.textSecondary),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }
    return _buildParentLeaveView();
  }

  Widget _buildReviewerInboxView(UserRole role) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          role == UserRole.schoolAdmin ? 'Đơn xin nghỉ toàn trường' : 'Hộp thư duyệt đơn nghỉ',
        ),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : _inboxItems.isEmpty
                ? ListView(
                    padding: const EdgeInsets.all(16),
                    children: const [
                      Card(
                        child: ListTile(
                          leading: Icon(Icons.check_circle_outline, color: ClassoColors.emerald),
                          title: Text('Hiện không có đơn xin nghỉ nào trong hộp thư.'),
                        ),
                      ),
                    ],
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _inboxItems.length,
                    itemBuilder: (context, index) {
                      final item = _inboxItems[index];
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
                                  Flexible(
                                    child: Text(
                                      '${item.studentName} · Lớp ${item.className}',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.bold,
                                        fontSize: 15,
                                      ),
                                    ),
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
                              const SizedBox(height: 4),
                              Text(
                                'Ngày nghỉ: ${item.fromDate}${item.parentName.isNotEmpty ? ' · PH: ${item.parentName}' : ''}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: ClassoColors.textSecondary,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(item.reason, style: const TextStyle(fontSize: 13)),
                              if (item.status == LeaveRequestStatus.pending) ...[
                                const SizedBox(height: 12),
                                Row(
                                  children: [
                                    Expanded(
                                      child: FilledButton.icon(
                                        onPressed: () => _reviewInboxItem(item, approve: true),
                                        style: FilledButton.styleFrom(
                                          backgroundColor: ClassoColors.emerald,
                                        ),
                                        icon: const Icon(Icons.check, size: 16),
                                        label: const Text('Phê duyệt'),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: OutlinedButton.icon(
                                        onPressed: () => _reviewInboxItem(item, approve: false),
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
                              ] else if (item.reviewNote != null && item.reviewNote!.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text(
                                  item.reviewNote!,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: _statusColor(item.status),
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    },
                  ),
      ),
    );
  }

  Widget _buildParentLeaveView() {
    final child = (_profile?.children.isNotEmpty ?? false) ? _profile!.children.first : null;
    final childInfo = child != null
        ? 'Học sinh: ${child.fullName} · Lớp ${child.className}${child.homeroomTeacherName.isNotEmpty ? ' · GVCN: ${child.homeroomTeacherName}' : ''}'
        : 'Gửi đơn xin nghỉ trực tuyến tới Giáo viên chủ nhiệm';

    return Scaffold(
      appBar: AppBar(title: const Text('Đơn xin nghỉ học')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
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
                    Text(
                      childInfo,
                      style: const TextStyle(fontSize: 12, color: ClassoColors.textSecondary),
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      initialValue: _selectedDate,
                      decoration: const InputDecoration(labelText: 'Ngày xin nghỉ'),
                      items: [
                        DropdownMenuItem(value: _dateOptions[0], child: Text('Hôm nay (${_dateOptions[0]})')),
                        DropdownMenuItem(value: _dateOptions[1], child: Text('Ngày mai (${_dateOptions[1]})')),
                        DropdownMenuItem(value: _dateOptions[2], child: Text('Ngày kia (${_dateOptions[2]})')),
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
                      onPressed: _submitParentLeave,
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
            if (_loading)
              const Center(child: CircularProgressIndicator())
            else if (_parentItems.isEmpty)
              const Card(
                child: ListTile(
                  title: Text('Chưa có đơn xin nghỉ học nào được gửi.'),
                ),
              )
            else
              ..._parentItems.map(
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
      ),
    );
  }
}
