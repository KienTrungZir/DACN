import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/auth_session.dart';
import '../../../core/classo_theme.dart';

class _AiTurn {
  const _AiTurn({
    required this.isUser,
    required this.text,
    this.tools = const [],
    this.citationsCount = 0,
  });

  final bool isUser;
  final String text;
  final List<String> tools;
  final int citationsCount;
}

class AiAssistantView extends StatefulWidget {
  const AiAssistantView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<AiAssistantView> createState() => _AiAssistantViewState();
}

class _AiAssistantViewState extends State<AiAssistantView> {
  final _controller = TextEditingController();
  final List<_AiTurn> _turns = [];
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    final role = widget.authRepository.session?.role ?? UserRole.parent;
    _turns.add(
      _AiTurn(
        isUser: false,
        text: role == UserRole.parent
            ? 'Xin chào Quý Phụ huynh! Bạn có thể hỏi về điểm số, chuyên cần, bài tập của con hoặc quy chế, bán trú, lịch họp của trường.'
            : role == UserRole.student
                ? 'Chào bạn! Bạn có thể hỏi về bảng điểm cá nhân, bài tập về nhà, lịch thi, quy chế phòng thi hoặc CLB của trường.'
                : 'Xin chào! Mình là Trợ lý AI Classo hỗ trợ tra cứu quy chế và số liệu thực tế theo phân quyền của bạn.',
      ),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  List<String> _suggestionsFor(UserRole role) {
    switch (role) {
      case UserRole.student:
        return const [
          'Kết quả học tập của con hiện tại thế nào?',
          'Con còn phiếu bài tập và lịch kiểm tra nào sắp tới?',
          'Trường Tiểu học Kim Đồng có CLB năng khiếu nào?',
        ];
      case UserRole.teacher:
        return const [
          'Hiện có bao nhiêu đơn nghỉ chờ duyệt?',
          'Quy định đánh giá học sinh theo Thông tư 27?',
        ];
      case UserRole.schoolNurse:
        return const [
          'Quy định tiếp nhận đơn thuốc và cho học sinh uống thuốc tại trường?',
          'Các lưu ý an toàn thực phẩm và dị ứng bán trú?',
        ];
      case UserRole.schoolAdmin:
        return const [
          'Thống kê chuyên cần toàn trường Tiểu học Kim Đồng hôm nay?',
          'Tỷ lệ học sinh Hoàn thành tốt toàn trường?',
        ];
      case UserRole.parent:
        return const [
          'Tháng này 2 con Minh Khang và Ngọc Hân học tập thế nào?',
          'Hôm nay mình bỏ lỡ thông báo hay bài tập nào?',
          'Tiền ăn bán trú bao nhiêu và báo cắt cơm trước mấy giờ?',
        ];
    }
  }

  Future<void> _ask([String? override]) async {
    final q = (override ?? _controller.text).trim();
    if (q.isEmpty || _sending) return;
    _controller.clear();
    setState(() {
      _sending = true;
      _turns.add(_AiTurn(isUser: true, text: q));
    });

    try {
      final isDemo = widget.authRepository.session?.isDemo ?? true;
      final res = await widget.portalRepository.askAiAssistant(
        question: q,
        isDemo: isDemo,
      );
      final rawTools = res['toolsUsed'] as List<dynamic>? ?? const [];
      final rawCitations = res['citations'] as List<dynamic>? ?? const [];
      if (!mounted) return;
      setState(() {
        _turns.add(
          _AiTurn(
            isUser: false,
            text: (res['answer'] ?? 'Chưa có phản hồi.').toString(),
            tools: rawTools
                .map((e) => ((e as Map<String, dynamic>)['label'] ?? '').toString())
                .where((s) => s.isNotEmpty)
                .toList(),
            citationsCount: rawCitations.length,
          ),
        );
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _turns.add(_AiTurn(isUser: false, text: 'Lỗi kết nối Trợ lý AI: $e'));
      });
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final role = widget.authRepository.session?.role ?? UserRole.parent;
    final suggestions = _suggestionsFor(role);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Trợ lý AI Classo (RAG)'),
      ),
      body: Column(
        children: [
          Container(
            width: double.infinity,
            color: const Color(0xFFEFF6FF),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: suggestions
                    .map(
                      (s) => Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ActionChip(
                          label: Text(s, style: const TextStyle(fontSize: 11)),
                          onPressed: _sending ? null : () => _ask(s),
                        ),
                      ),
                    )
                    .toList(),
              ),
            ),
          ),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(14),
              itemCount: _turns.length + (_sending ? 1 : 0),
              itemBuilder: (context, idx) {
                if (_sending && idx == _turns.length) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 8),
                    child: Row(
                      children: [
                        SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        ),
                        SizedBox(width: 8),
                        Text(
                          'Đang tra cứu pgvector & bảng điểm...',
                          style: TextStyle(fontSize: 12, color: ClassoColors.sapphireBlue),
                        ),
                      ],
                    ),
                  );
                }
                final t = _turns[idx];
                return Align(
                  alignment: t.isUser ? Alignment.centerRight : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    constraints: const BoxConstraints(maxWidth: 320),
                    decoration: BoxDecoration(
                      color: t.isUser ? ClassoColors.sapphireBlue : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: t.isUser ? null : Border.all(color: ClassoColors.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          t.text,
                          style: TextStyle(
                            fontSize: 13,
                            color: t.isUser ? Colors.white : ClassoColors.textPrimary,
                          ),
                        ),
                        if (t.tools.isNotEmpty || t.citationsCount > 0) ...[
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 4,
                            children: [
                              ...t.tools.map(
                                (label) => Chip(
                                  label: Text(label, style: const TextStyle(fontSize: 10)),
                                  visualDensity: VisualDensity.compact,
                                  backgroundColor: const Color(0xFFECFDF5),
                                ),
                              ),
                              if (t.citationsCount > 0)
                                Chip(
                                  label: Text(
                                    '📚 ${t.citationsCount} nguồn trích dẫn',
                                    style: const TextStyle(fontSize: 10),
                                  ),
                                  visualDensity: VisualDensity.compact,
                                ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          SafeArea(
            child: Container(
              color: Colors.white,
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _controller,
                      onSubmitted: (_) => _ask(),
                      decoration: const InputDecoration(
                        hintText: 'Hỏi Trợ lý AI Classo...',
                        isDense: true,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: _sending ? null : () => _ask(),
                    style: IconButton.styleFrom(backgroundColor: ClassoColors.sapphireBlue),
                    icon: const Icon(Icons.auto_awesome, color: Colors.white, size: 18),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
