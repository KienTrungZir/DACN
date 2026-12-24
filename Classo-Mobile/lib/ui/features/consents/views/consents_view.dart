import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

class ConsentsView extends StatefulWidget {
  const ConsentsView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<ConsentsView> createState() => _ConsentsViewState();
}

class _ConsentsViewState extends State<ConsentsView> {
  List<ConsentItem> _items = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    setState(() => _loading = true);
    final list = await widget.portalRepository.fetchMyConsents(isDemo: isDemo);
    if (!mounted) return;
    setState(() {
      _items = list;
      _loading = false;
    });
  }

  Future<void> _respond(ConsentItem item, String decision) async {
    final noteController = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          decision == 'APPROVED' ? 'Xác nhận ĐỒNG Ý' : 'Xác nhận KHÔNG ĐỒNG Ý',
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('${item.title} (${item.studentName})', style: const TextStyle(fontSize: 13)),
            const SizedBox(height: 12),
            TextField(
              controller: noteController,
              maxLines: 2,
              decoration: const InputDecoration(
                labelText: 'Ghi chú cho GVCN (tùy chọn)',
                hintText: 'VD: Con có say xe nhẹ, nhờ cô chú ý...',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: FilledButton.styleFrom(
              backgroundColor: decision == 'APPROVED' ? ClassoColors.emerald : ClassoColors.rose,
            ),
            child: const Text('Gửi xác nhận'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    final isDemo = widget.authRepository.session?.isDemo ?? true;
    try {
      await widget.portalRepository.respondConsent(
        formId: item.formId,
        studentId: item.studentId,
        decision: decision,
        note: noteController.text,
        isDemo: isDemo,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã ghi nhận phản hồi phiếu đồng ý điện tử!')),
        );
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final pending = _items.where((i) => !i.isResponded).toList();
    final history = _items.where((i) => i.isResponded).toList();

    return Scaffold(
      appBar: AppBar(title: const Text('Phiếu đồng ý điện tử')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Text(
                    'Chờ phụ huynh phản hồi (${pending.length})',
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  if (pending.isEmpty)
                    const Card(
                      child: ListTile(
                        leading: Icon(Icons.check_circle_outline, color: ClassoColors.emerald),
                        title: Text('Bạn đã phản hồi toàn bộ phiếu đồng ý hiện có.'),
                      ),
                    )
                  else
                    ...pending.map(_buildCard),
                  const SizedBox(height: 18),
                  Text(
                    'Lịch sử đã xác nhận (${history.length})',
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  if (history.isEmpty)
                    const Card(
                      child: ListTile(
                        title: Text('Chưa có lịch sử xác nhận phiếu đồng ý.'),
                      ),
                    )
                  else
                    ...history.map(_buildCard),
                ],
              ),
      ),
    );
  }

  Widget _buildCard(ConsentItem item) {
    final canRespond = item.status == 'OPEN' && !item.isExpired;
    final badgeColor = !item.isResponded
        ? ClassoColors.amber
        : item.decision == 'APPROVED'
            ? ClassoColors.emerald
            : ClassoColors.rose;
    final badgeText = !item.isResponded
        ? 'Chờ phản hồi'
        : item.decision == 'APPROVED'
            ? 'Đã đồng ý'
            : 'Không đồng ý';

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
                Text(
                  '${item.categoryLabel} · ${item.studentName} (${item.className})',
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: ClassoColors.sapphireBlue,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: badgeColor.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    badgeText,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                      color: badgeColor,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              item.title,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
            ),
            const SizedBox(height: 4),
            Text(
              item.description,
              style: const TextStyle(fontSize: 13, color: ClassoColors.textSecondary),
            ),
            const SizedBox(height: 6),
            Text(
              'Hạn phản hồi: ${item.deadline} · Người tạo: ${item.creatorName}',
              style: const TextStyle(fontSize: 11, color: ClassoColors.textSecondary),
            ),
            if (item.responseNote != null && item.responseNote!.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                'Ghi chú của PH: ${item.responseNote}',
                style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic),
              ),
            ],
            if (canRespond) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: () => _respond(item, 'APPROVED'),
                      style: FilledButton.styleFrom(backgroundColor: ClassoColors.emerald),
                      icon: const Icon(Icons.check, size: 16),
                      label: const Text('Đồng ý'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _respond(item, 'DECLINED'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: ClassoColors.rose,
                        side: const BorderSide(color: ClassoColors.rose),
                      ),
                      icon: const Icon(Icons.close, size: 16),
                      label: const Text('Không đồng ý'),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
