import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../../core/auth/session.dart';
import '../../../core/chat/chat_outbox.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/realtime/realtime.dart';
import '../../../core/utils/prescription_pdf.dart';
import '../data/chat_models.dart';
import '../data/chat_repository.dart';
import 'chat_widgets.dart';
import 'chat_voice_recorder.dart';
import '../../../core/l10n/app_lang.dart';

/// One 1:1 conversation with a doctor, live over the socket.
///
/// Opened with [threadId] (an existing chat) or [doctorId] (the backend opens
/// the chat with that doctor, or reuses the open one).
class ChatThreadScreen extends ConsumerStatefulWidget {
  const ChatThreadScreen({super.key, this.threadId, this.doctorId, this.doctor, this.initiallyClosed = false})
      : assert(threadId != null || doctorId != null);

  final String? threadId;
  final String? doctorId;
  final ChatDoctor? doctor;

  /// The chat list knows when the doctor closed it (the thread payload does not).
  final bool initiallyClosed;

  @override
  ConsumerState<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends ConsumerState<ChatThreadScreen> {
  ChatThread? _thread;
  bool _loading = true;
  String? _error;
  bool _closed = false;

  ChatOutbox? _outbox;
  bool _doctorTyping = false;
  Timer? _typingOff;
  Timer? _typingIdle;
  bool _typingSent = false;

  final _input = TextEditingController();
  final _scroll = ScrollController();
  final _voice = ChatVoiceRecorder();
  bool _recordingVoice = false;
  StreamSubscription<RealtimeEvent>? _sub;

  Future<void> _toggleVoiceNote() async {
    final tid = _threadId;
    if (tid == null) return;
    if (!_recordingVoice) {
      final ok = await _voice.start();
      if (!mounted) return;
      if (!ok) {
        _toast('Microphone permission is required.'.tr);
        return;
      }
      setState(() => _recordingVoice = true);
      return;
    }
    setState(() => _recordingVoice = false);
    final res = await _voice.stop();
    if (res == null) return;
    try {
      await _repo.sendVoice(tid, res.bytes, res.filename, durationMs: res.durationMs);
      await _load(quiet: true);
    } on ApiException catch (e) {
      if (mounted) _toast(e.message);
    }
  }

  ChatRepository get _repo => ref.read(chatRepositoryProvider);
  String? get _threadId => _thread?.threadId ?? widget.threadId;

  @override
  void initState() {
    super.initState();
    _closed = widget.initiallyClosed;
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client
            ?.on({'chat:message', 'chat:closed', 'chat:read', 'chat:typing', 'chat:delivered', 'connect'})
            .listen(_onEvent);
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _setTyping(false);
    _sub?.cancel();
    _typingOff?.cancel();
    _typingIdle?.cancel();
    _outbox?.dispose();
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _load({bool quiet = false}) async {
    if (!quiet) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final thread = _threadId != null
          ? await _repo.getThread(_threadId!)
          : await _repo.openWithDoctor(widget.doctorId!);
      if (!mounted) return;
      setState(() {
        _thread = thread;
        _loading = false;
        _error = null;
      });
      _ensureOutbox(thread.threadId);
      _outbox?.reconcile(thread.messages.map((m) => m.clientMessageId).whereType<String>());
      _scrollToEnd();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _error = e.message;
        _loading = false;
      });
    }
  }

  /// One outbox per thread, owned by the signed-in account.
  void _ensureOutbox(String threadId) {
    if (_outbox != null || threadId.isEmpty) return;
    final user = ref.read(sessionProvider).user;
    final owner = (user['_id'] ?? user['id'] ?? user['email'] ?? 'me').toString();
    final box = ChatOutbox(
      threadId: threadId,
      ownerKey: 'patient_$owner',
      send: (m) async {
        if (m.isImage) {
          await _repo.sendImage(threadId, m.imageBytes!, m.imageName ?? 'photo.jpg',
              mimeType: m.imageMime, clientMessageId: m.clientMessageId);
        } else {
          final (_, urgentScan) =
              await _repo.sendMessage(threadId, m.text, clientMessageId: m.clientMessageId);
          if (urgentScan && mounted) {
            _toast(
              'This message was flagged as URGENT. Please call emergency services if the situation is life-threatening.'
                  .tr,
            );
          }
        }
      },
      onDelivered: () => _load(quiet: true),
      store: ref.read(outboxStoreProvider),
    );
    box.addListener(() {
      if (!mounted) return;
      setState(() {});
      if (box.items.any((m) => m.state == OutgoingState.failed && (m.error ?? '').toLowerCase().contains('closed'))) {
        _closed = true;
      }
    });
    _outbox = box;
    box.restore();
  }

  void _onEvent(RealtimeEvent e) {
    if (e.name == 'connect') {
      // Back online: resend anything queued and pick up missed messages.
      _outbox?.onReconnected();
      _load(quiet: true);
      return;
    }
    final id = e.payload['threadId']?.toString();
    if (id == null || id != _threadId) return;
    switch (e.name) {
      case 'chat:typing':
        if (e.payload['peerRole'] == 'doctor' || e.payload['role'] == 'doctor') {
          setState(() => _doctorTyping = e.payload['isTyping'] == true);
          _typingOff?.cancel();
          if (_doctorTyping) {
            _typingOff = Timer(const Duration(seconds: 6), () {
              if (mounted) setState(() => _doctorTyping = false);
            });
          }
        }
      case 'chat:closed':
        setState(() => _closed = true);
        _load(quiet: true);
      default:
        if (e.name == 'chat:message') {
          setState(() => _doctorTyping = false);
          // Tell the doctor's device this phone received it (two ticks).
          final msg = e.payload['message'];
          final msgId = msg is Map ? msg['id']?.toString() : null;
          if (msgId != null && msg is Map && msg['senderRole'] != 'patient') {
            ref.read(realtimeProvider)?.emit('chat:delivered', {'threadId': id, 'messageIds': [msgId]});
          }
        }
        _load(quiet: true);
    }
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _setTyping(bool typing) {
    final id = _threadId;
    if (id == null || typing == _typingSent) return;
    _typingSent = typing;
    ref.read(realtimeProvider)?.emit('chat:typing', {
      'threadId': id,
      'role': 'patient',
      'isTyping': typing,
    });
  }

  void _onInputChanged(String value) {
    setState(() {});
    _setTyping(value.trim().isNotEmpty);
    _typingIdle?.cancel();
    _typingIdle = Timer(const Duration(seconds: 3), () => _setTyping(false));
  }

  /// Like WhatsApp: the message appears at once and is delivered in the
  /// background, retrying on its own until the server confirms it.
  Future<void> _send() async {
    final text = _input.text.trim();
    final box = _outbox;
    if (text.isEmpty || box == null) return;
    if (text.length > 5000) {
      _toast('Message is too long (5000 characters at most).'.tr);
      return;
    }
    _input.clear();
    _setTyping(false);
    setState(() {});
    _scrollToEnd();
    await box.enqueue(OutgoingMessage(clientMessageId: ChatOutbox.newClientId(), createdAt: DateTime.now(), text: text));
  }

  Future<void> _sendImage() async {
    final box = _outbox;
    if (box == null) return;
    final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 2000, imageQuality: 85);
    if (file == null) return;
    final bytes = await file.readAsBytes();
    if (bytes.length > 5 * 1024 * 1024) {
      _toast('Image is too large (5 MB at most).'.tr);
      return;
    }
    _scrollToEnd();
    await box.enqueue(OutgoingMessage(
      clientMessageId: ChatOutbox.newClientId(),
      createdAt: DateTime.now(),
      imageBytes: bytes,
      imageName: file.name,
      imageMime: file.mimeType,
    ));
  }

  void _toast(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  /// The web's "Download PDF" on a doctor's medical reply.
  Future<void> _downloadReply(Map<String, dynamic> reply) async {
    try {
      final doctor = _thread?.doctor ?? widget.doctor;
      final user = ref.read(sessionProvider).user;
      final patientName = (user['name'] ?? user['fullName'] ?? 'DocLink Patient').toString();
      await downloadPrescriptionPdf(
        doctorName: doctor?.name ?? '',
        doctorSpecialty: doctor?.specialization ?? '',
        patientName: patientName,
        prescription: reply,
      );
    } catch (_) {
      _toast('Could not download prescription.'.tr);
    }
  }

  @override
  Widget build(BuildContext context) {
    final doctor = _thread?.doctor ?? widget.doctor;
    return Scaffold(
      backgroundColor: ChatPalette.page,
      appBar: ChatPageHeader(
        title: doctor?.displayName ?? 'Doctor',
        caption: _doctorTyping
            ? 'Typing…'
            : (doctor?.specialization.isNotEmpty ?? false)
                ? doctor!.specialization
                : 'Private consultation',
        captionIcon: _doctorTyping ? LucideIcons.pencil : LucideIcons.stethoscope,
        leading: ChatDoctorAvatar(doctor: doctor, size: 38),
      ),
      body: !isPatientSession(ref)
          ? const ChatSignInRequired(what: 'chat with a doctor')
          : _body(),
    );
  }

  Widget _body() {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return ChatNotice(
        icon: LucideIcons.wifiOff,
        title: 'Could not open this chat'.tr,
        message: _error!,
        actionLabel: 'Try again'.tr,
        onAction: _load,
      );
    }
    final messages = _thread?.messages ?? const [];
    final pending = _outbox?.items ?? const <OutgoingMessage>[];
    final total = messages.length + pending.length;
    return Column(
      children: [
        Expanded(
          child: total == 0
              ? ChatNotice(
                  icon: LucideIcons.messageCircle,
                  title: 'Start the conversation'.tr,
                  message: ('Describe your symptoms. The doctor will reply here. '
                      'For an emergency, call 1122.').tr,
                )
              : ListView.builder(
                  controller: _scroll,
                  padding: const EdgeInsets.fromLTRB(14, 16, 14, 12),
                  itemCount: total,
                  itemBuilder: (_, i) =>
                      i < messages.length ? _bubble(messages[i]) : _pendingBubble(pending[i - messages.length]),
                ),
        ),
        _closed ? _closedBar() : _composer(),
      ],
    );
  }

  Widget _pendingBubble(OutgoingMessage m) {
    final failed = m.state == OutgoingState.failed;
    return Align(
      alignment: Alignment.centerRight,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.78),
        child: GestureDetector(
          onTap: failed ? () => _failedOptions(m) : null,
          child: Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 7),
            decoration: BoxDecoration(
              color: ChatPalette.ink.withValues(alpha: failed ? 0.55 : 0.85),
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(18),
                topRight: Radius.circular(18),
                bottomLeft: Radius.circular(18),
                bottomRight: Radius.circular(4),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (m.isImage)
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.memory(Uint8List.fromList(m.imageBytes!), height: 160, fit: BoxFit.cover),
                  ),
                if (m.text.isNotEmpty)
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(m.text, style: const TextStyle(fontSize: 14, color: Colors.white, height: 1.35)),
                  ),
                const SizedBox(height: 3),
                Row(mainAxisSize: MainAxisSize.min, children: [
                  Text(
                    failed
                        ? 'Not sent · tap for options'
                        : m.state == OutgoingState.waiting
                            ? 'Waiting for connection'
                            : 'Sending…',
                    style: TextStyle(fontSize: 10, color: failed ? const Color(0xFFFCA5A5) : Colors.white60),
                  ),
                  const SizedBox(width: 4),
                  MessageTicks(
                    state: failed
                        ? TickState.failed
                        : m.state == OutgoingState.waiting
                            ? TickState.waiting
                            : TickState.sending,
                  ),
                ]),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _failedOptions(OutgoingMessage m) async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (m.error != null)
            Padding(padding: const EdgeInsets.all(16), child: Text(m.error!, textAlign: TextAlign.center)),
          ListTile(
            leading: const Icon(LucideIcons.refreshCw),
            title: Text('Try again'.tr),
            onTap: () => Navigator.pop(ctx, 'retry'),
          ),
          ListTile(
            leading: const Icon(LucideIcons.trash2, color: ChatPalette.danger),
            title: Text('Delete message'.tr, style: TextStyle(color: ChatPalette.danger)),
            onTap: () => Navigator.pop(ctx, 'delete'),
          ),
        ]),
      ),
    );
    if (choice == 'retry') await _outbox?.retry(m.clientMessageId);
    if (choice == 'delete') await _outbox?.remove(m.clientMessageId);
  }

  Widget _bubble(ChatMessage m) {
    final mine = m.isMine;
    final bg = mine ? ChatPalette.ink : Colors.white;
    final fg = mine ? Colors.white : ChatPalette.ink;
    final reply = m.medicalReply;
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.78),
        child: Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 7),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(18),
              topRight: const Radius.circular(18),
              bottomLeft: Radius.circular(mine ? 18 : 4),
              bottomRight: Radius.circular(mine ? 4 : 18),
            ),
            border: mine ? null : Border.all(color: ChatPalette.line),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (m.isUrgent)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(LucideIcons.triangleAlert, size: 12, color: ChatPalette.danger),
                      SizedBox(width: 4),
                      Text('URGENT'.tr,
                          style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: ChatPalette.danger, letterSpacing: 1)),
                    ],
                  ),
                ),
              if (m.kind == 'image' && m.imageUrl != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.network(
                      chatImageUrl(m.imageUrl!),
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) => Container(
                        height: 120,
                        color: ChatPalette.line,
                        alignment: Alignment.center,
                        child: const Icon(LucideIcons.imageOff, color: ChatPalette.muted),
                      ),
                    ),
                  ),
                ),
              if (m.kind == 'voice' && m.imageUrl != null)
                VoiceNoteBubble(
                  url: m.imageUrl!,
                  transcript: m.transcript,
                  durationMs: m.durationMs,
                  onDark: mine,
                ),
              if (m.kind == 'action' && m.actionCard != null)
                ActionCardBubble(
                  card: m.actionCard!,
                  isPatient: true,
                  onDecision: (decision) async {
                    final tid = _threadId;
                    if (tid == null) return;
                    try {
                      await _repo.respondActionCard(tid, m.id, decision);
                      await _load(quiet: true);
                      if (decision == 'accepted' &&
                          m.actionCard?['type'] == 'followup_invite' &&
                          mounted) {
                        context.go('/patient/doctors');
                      }
                    } on ApiException catch (e) {
                      if (mounted) _toast(e.message);
                    }
                  },
                ),
              if (reply != null)
                MedicalReplyCard(reply: reply, onDownload: () => _downloadReply(reply)),
              if (m.text.isNotEmpty && m.kind != 'voice' && m.kind != 'action')
                Text(m.text, style: TextStyle(fontSize: 14, color: fg, height: 1.35)),
              const SizedBox(height: 3),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    chatTime(m.createdAt),
                    style: TextStyle(fontSize: 10, color: mine ? Colors.white60 : ChatPalette.muted),
                  ),
                  if (mine) ...[
                    const SizedBox(width: 4),
                    MessageTicks(state: serverTick(m, 'patient')),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _closedBar() {
    return SafeArea(
      top: false,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        color: Colors.white,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(LucideIcons.lock, size: 14, color: ChatPalette.muted),
            SizedBox(width: 6),
            Text('The doctor closed this conversation.'.tr,
                style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: ChatPalette.body)),
          ],
        ),
      ),
    );
  }

  Widget _composer() {
    final canSend = _input.text.trim().isNotEmpty && _outbox != null;
    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(8, 8, 8, 8),
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: ChatPalette.line)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            IconButton(
              tooltip: 'Send a photo'.tr,
              onPressed: _outbox == null ? null : _sendImage,
              icon: const Icon(LucideIcons.imagePlus, size: 20, color: ChatPalette.body),
            ),
            IconButton(
              tooltip: 'Voice note'.tr,
              onPressed: _threadId == null ? null : _toggleVoiceNote,
              icon: Icon(
                _recordingVoice ? LucideIcons.square : LucideIcons.mic,
                size: 20,
                color: _recordingVoice ? ChatPalette.danger : ChatPalette.body,
              ),
            ),
            Expanded(
              child: TextField(
                controller: _input,
                onChanged: _onInputChanged,
                minLines: 1,
                maxLines: 5,
                maxLength: 5000,
                textCapitalization: TextCapitalization.sentences,
                decoration: InputDecoration(
                  hintText: 'Type your message…'.tr,
                  counterText: '',
                  hintStyle: const TextStyle(fontSize: 13.5, color: ChatPalette.muted),
                  filled: true,
                  fillColor: ChatPalette.page,
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(18),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
            Padding(
              padding: const EdgeInsets.only(bottom: 2),
              child: Material(
                color: canSend ? ChatPalette.brandGreen : const Color(0xFFE2E8F0),
                borderRadius: BorderRadius.circular(14),
                child: InkWell(
                  key: const Key('chat-send'),
                  borderRadius: BorderRadius.circular(14),
                  onTap: canSend ? _send : null,
                  child: SizedBox(
                    width: 44,
                    height: 44,
                    child: Icon(LucideIcons.send, size: 18, color: canSend ? Colors.white : ChatPalette.muted),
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
