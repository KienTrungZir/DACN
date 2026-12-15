import 'package:flutter/material.dart';
import '../../../../data/repositories/auth_repository.dart';
import '../../../../data/repositories/portal_repository.dart';
import '../../../../domain/models/portal_models.dart';
import '../../../../domain/models/user_profile.dart';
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
  List<ChatRoomSummary> _rooms = const [];
  String _roomKey = '';
  List<ChatMessageItem> _messages = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadRoomsAndMessages();
  }

  @override
  void dispose() {
    _inputController.dispose();
    super.dispose();
  }

  Future<void> _loadRoomsAndMessages() async {
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final rooms = await widget.portalRepository.fetchChatRooms(isDemo: isDemo);
    final selectedKey = rooms.isNotEmpty
        ? (rooms.any((r) => r.roomKey == _roomKey) ? _roomKey : rooms.first.roomKey)
        : '';

    List<ChatMessageItem> msgs = const [];
    if (selectedKey.isNotEmpty) {
      msgs = await widget.portalRepository.fetchChatMessages(selectedKey, isDemo: isDemo);
    }

    if (!mounted) return;
    setState(() {
      _rooms = rooms;
      _roomKey = selectedKey;
      _messages = msgs;
      _loading = false;
    });
  }

  Future<void> _selectRoom(String key) async {
    setState(() {
      _roomKey = key;
      _loading = true;
    });
    final isDemo = widget.authRepository.session?.isDemo ?? true;
    final msgs = await widget.portalRepository.fetchChatMessages(key, isDemo: isDemo);
    if (!mounted) return;
    setState(() {
      _messages = msgs;
      _loading = false;
    });
  }

  Future<void> _send() async {
    final text = _inputController.text.trim();
    if (text.isEmpty || _roomKey.isEmpty) return;
    final session = widget.authRepository.session;
    final updated = await widget.portalRepository.sendChatMessage(
      roomKey: _roomKey,
      senderName: session?.fullName ?? 'Thành viên',
      content: text,
      isDemo: session?.isDemo ?? true,
    );
    _inputController.clear();
    if (mounted) setState(() => _messages = updated);
  }

  @override
  Widget build(BuildContext context) {
    final activeRoom = _rooms.cast<ChatRoomSummary?>().firstWhere(
          (r) => r?.roomKey == _roomKey,
          orElse: () => null,
        );

    return Scaffold(
      appBar: AppBar(
        title: Text(activeRoom?.name ?? 'Tin nhắn Classo'),
      ),
      body: Column(
        children: [
          if (_rooms.isNotEmpty)
            Container(
              color: Colors.white,
              height: 54,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                itemCount: _rooms.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, idx) {
                  final r = _rooms[idx];
                  return ChoiceChip(
                    label: Text(r.name),
                    selected: _roomKey == r.roomKey,
                    onSelected: (_) => _selectRoom(r.roomKey),
                  );
                },
              ),
            ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _messages.isEmpty
                    ? const Center(
                        child: Text(
                          'Chưa có tin nhắn nào trong phòng này.\nHãy bắt đầu cuộc trò chuyện!',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: ClassoColors.textSecondary, fontSize: 13),
                        ),
                      )
                    : ListView.builder(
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
                                      color: msg.isMe
                                          ? const Color(0xFFDBEAFE)
                                          : ClassoColors.textSecondary,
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
