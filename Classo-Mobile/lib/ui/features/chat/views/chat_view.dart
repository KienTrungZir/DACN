import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../core/classo_theme.dart';

class ChatView extends StatefulWidget {
  const ChatView({
    super.key,
    required this.authRepository,
    required this.portalRepository,
  });

  final AuthRepository authRepository;
  final PortalRepository portalRepository;

  @override
  State<ChatView> createState() => _ChatViewState();
}

class _ChatViewState extends State<ChatView> {
  final _inputController = TextEditingController();
  String _roomKey = 'dm:teacherA_parentB';
  List<ChatMessageItem> _messages = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _inputController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final list = await widget.portalRepository.fetchChatMessages(_roomKey, isDemo: isDemo);
    if (mounted) setState(() => _messages = list);
  }

  Future<void> _send() async {
    final text = _inputController.text.trim();
    if (text.isEmpty) return;
    final session = widget.authRepository.session;
    final updated = await widget.portalRepository.sendChatMessage(
      roomKey: _roomKey,
      senderName: session?.fullName ?? 'Phụ huynh',
      content: text,
      isDemo: session?.isDemo ?? true,
    );
    _inputController.clear();
    if (mounted) setState(() => _messages = updated);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_roomKey == 'class:10A1' ? 'Nhóm Lớp 10A1' : 'GVCN Nguyễn Văn A (1-1)'),
      ),
      body: Column(
        children: [
          Container(
            color: Colors.white,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Row(
              children: [
                Expanded(
                  child: ChoiceChip(
                    label: const Text('Chat 1-1 GVCN'),
                    selected: _roomKey == 'dm:teacherA_parentB',
                    onSelected: (_) {
                      setState(() => _roomKey = 'dm:teacherA_parentB');
                      _load();
                    },
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: ChoiceChip(
                    label: const Text('Nhóm Lớp 10A1'),
                    selected: _roomKey == 'class:10A1',
                    onSelected: (_) {
                      setState(() => _roomKey = 'class:10A1');
                      _load();
                    },
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final msg = _messages[index];
                return Align(
                  alignment: msg.isMe ? Alignment.centerRight : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    constraints: const BoxConstraints(maxWidth: 300),
                    decoration: BoxDecoration(
                      color: msg.isMe ? ClassoColors.sapphireBlue : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: msg.isMe ? null : Border.all(color: ClassoColors.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${msg.senderName} · ${msg.createdAt}',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: msg.isMe ? const Color(0xFFDBEAFE) : ClassoColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          msg.content,
                          style: TextStyle(
                            fontSize: 13,
                            color: msg.isMe ? Colors.white : ClassoColors.textPrimary,
                          ),
                        ),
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
                      controller: _inputController,
                      onSubmitted: (_) => _send(),
                      decoration: const InputDecoration(
                        hintText: 'Nhập tin nhắn...',
                        isDense: true,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: _send,
                    style: IconButton.styleFrom(backgroundColor: ClassoColors.sapphireBlue),
                    icon: const Icon(Icons.send, color: Colors.white, size: 18),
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
