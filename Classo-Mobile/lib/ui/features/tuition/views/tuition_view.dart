import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

/// Màn hình Học phí & Khoản thu dành cho Phụ huynh.
/// Quy tắc bảo mật: TUYỆT ĐỐI KHÔNG có nút để Phụ huynh tự xác nhận đã thanh toán.
/// Trạng thái chỉ chuyển PAID khi có Webhook ngân hàng (SePay/payOS/Casso) hoặc Kế toán duyệt.
class TuitionView extends StatefulWidget {
  const TuitionView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<TuitionView> createState() => _TuitionViewState();
}

class _TuitionViewState extends State<TuitionView> {
  List<TuitionInvoiceItem> _invoices = const [];
  String? _selectedId;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    setState(() => _loading = true);
    final list = await widget.portalRepository.fetchMyTuition(isDemo: isDemo);
    if (!mounted) return;
    final defaultSelected = _selectedId ??
        (list.isNotEmpty
            ? list.firstWhere((e) => !e.isPaid, orElse: () => list.first).id
            : null);
    setState(() {
      _invoices = list;
      _selectedId = defaultSelected;
      _loading = false;
    });
  }

  TuitionInvoiceItem? get _activeInvoice {
    if (_invoices.isEmpty) return null;
    return _invoices.firstWhere(
      (e) => e.id == _selectedId,
      orElse: () => _invoices.first,
    );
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

  void _copy(String value, String label) {
    Clipboard.setData(ClipboardData(text: value));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Đã sao chép $label: $value')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final totalRemaining = _invoices
        .where((i) => !i.isPaid && i.status != 'CANCELLED')
        .fold<int>(0, (sum, i) => sum + i.remainingAmount);
    final active = _activeInvoice;

    return Scaffold(
      appBar: AppBar(title: const Text('Học phí & VietQR')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: ClassoColors.deepNavy,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'TỔNG CÔNG NỢ CẦN ĐÓNG',
                          style: TextStyle(
                            color: Color(0xFF93C5FD),
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          _formatVnd(totalRemaining),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Hệ thống chỉ cập nhật "Đã thanh toán" khi có đối soát tự động từ Ngân hàng (SePay/payOS) hoặc Kế toán nhà trường xác nhận.',
                          style: TextStyle(color: Color(0xFFCBD5E1), fontSize: 11),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Danh sách khoản thu (Chạm để xem chi tiết & QR)',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  if (_invoices.isEmpty)
                    const Card(
                      child: ListTile(
                        leading: Icon(Icons.check_circle_outline, color: ClassoColors.emerald),
                        title: Text('Không có khoản thu nào cần thanh toán.'),
                      ),
                    )
                  else
                    ..._invoices.map((inv) {
                      final selected = inv.id == active?.id;
                      final statusColor = inv.isPaid ? ClassoColors.emerald : ClassoColors.amber;
                      final statusLabel = inv.isPaid ? 'Đã thanh toán' : 'Chờ đối soát';
                      return Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: BorderSide(
                            color: selected
                                ? ClassoColors.sapphireBlue
                                : Colors.grey.shade200,
                            width: selected ? 1.8 : 1,
                          ),
                        ),
                        child: ListTile(
                          onTap: () => setState(() => _selectedId = inv.id),
                          title: Text(
                            inv.title,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          subtitle: Text(
                            '${inv.studentName} (${inv.className}) · Mã ${inv.invoiceCode}\nHạn: ${inv.dueDate}',
                            style: const TextStyle(fontSize: 12),
                          ),
                          trailing: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                _formatVnd(inv.isPaid ? inv.totalAmount : inv.remainingAmount),
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 14,
                                  color: ClassoColors.deepNavy,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color: statusColor.withValues(alpha: 0.14),
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Text(
                                  statusLabel,
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                    color: statusColor,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }),
                  if (active != null) ...[
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Text(
                              'Chi tiết: ${active.title}',
                              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                            ),
                            const SizedBox(height: 8),
                            ...active.items.map(
                              (line) => Padding(
                                padding: const EdgeInsets.symmetric(vertical: 3),
                                child: Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(line.name, style: const TextStyle(fontSize: 13)),
                                    ),
                                    Text(
                                      _formatVnd(line.amount),
                                      style: const TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const Divider(height: 20),
                            if (!active.isPaid && active.vietQr != null) ...[
                              const Text(
                                'Quét mã VietQR để chuyển khoản đúng số tiền & nội dung',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 13,
                                  color: ClassoColors.sapphireBlue,
                                ),
                              ),
                              const SizedBox(height: 10),
                              Center(
                                child: ClipRRect(
                                  borderRadius: BorderRadius.circular(12),
                                  child: Image.network(
                                    active.vietQr!.qrImageUrl,
                                    width: 220,
                                    height: 220,
                                    fit: BoxFit.contain,
                                    errorBuilder: (_, __, ___) => Container(
                                      width: 220,
                                      height: 120,
                                      alignment: Alignment.center,
                                      color: const Color(0xFFF1F5F9),
                                      child: const Text(
                                        'Không tải được ảnh QR\nVui lòng dùng STK bên dưới',
                                        textAlign: TextAlign.center,
                                        style: TextStyle(fontSize: 12),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 12),
                              _CopyInfoRow(
                                label: 'Ngân hàng',
                                value: active.vietQr!.bankName,
                              ),
                              _CopyInfoRow(
                                label: 'Số tài khoản',
                                value: active.vietQr!.accountNo,
                                onCopy: () => _copy(active.vietQr!.accountNo, 'STK'),
                              ),
                              _CopyInfoRow(
                                label: 'Chủ tài khoản',
                                value: active.vietQr!.accountName,
                              ),
                              _CopyInfoRow(
                                label: 'Nội dung CK (bắt buộc)',
                                value: active.vietQr!.transferContent,
                                highlight: true,
                                onCopy: () =>
                                    _copy(active.vietQr!.transferContent, 'nội dung CK'),
                              ),
                              const SizedBox(height: 10),
                              Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFEFF6FF),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: const Text(
                                  'ℹ️ Sau khi chuyển khoản, không cần chụp bill gửi lại. Hệ thống sẽ tự động gạch nợ ngay khi ngân hàng báo có.',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: ClassoColors.sapphireBlue,
                                  ),
                                ),
                              ),
                            ] else if (active.isPaid) ...[
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFECFDF5),
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text(
                                      '✓ Đã thanh toán & Đối soát thành công',
                                      style: TextStyle(
                                        fontWeight: FontWeight.bold,
                                        color: ClassoColors.emerald,
                                      ),
                                    ),
                                    for (final p in active.payments) ...[
                                      const SizedBox(height: 4),
                                      Text(
                                        '• ${p.paidAt} · ${_formatVnd(p.amount)} (${p.provider ?? p.method})${p.externalTxId != null ? ' · Mã GD: ${p.externalTxId}' : ''}',
                                        style: const TextStyle(fontSize: 12),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ],
                          ],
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

class _CopyInfoRow extends StatelessWidget {
  const _CopyInfoRow({
    required this.label,
    required this.value,
    this.highlight = false,
    this.onCopy,
  });

  final String label;
  final String value;
  final bool highlight;
  final VoidCallback? onCopy;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(fontSize: 11, color: ClassoColors.textSecondary),
                ),
                Text(
                  value,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.bold,
                    color: highlight ? ClassoColors.rose : ClassoColors.textPrimary,
                  ),
                ),
              ],
            ),
          ),
          if (onCopy != null)
            IconButton(
              onPressed: onCopy,
              icon: const Icon(Icons.copy, size: 18, color: ClassoColors.sapphireBlue),
              tooltip: 'Sao chép',
            ),
        ],
      ),
    );
  }
}
