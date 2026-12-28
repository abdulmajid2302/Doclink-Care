import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/chat/chat_outbox.dart';
import '../../core/network/api_exception.dart';
import '../../core/realtime/realtime.dart';
import '../../shared/widgets/portal_ui.dart';
import '../patient/chat/chat_widgets.dart';
import '../patient/chat/chat_voice_recorder.dart';
import '../patient/data/chat_models.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// A doctor's side of one private chat: messages live over the socket,
/// plain replies, photos, structured medical replies, and closing the chat.
class DoctorChatThreadScreen extends ConsumerStatefulWidget {
  const DoctorChatThreadScreen({super.key, required this.threadId, required this.mask, this.initiallyClosed = false});

  final String threadId;
  final PatientMask mask;
  final bool initiallyClosed;

  @override
  ConsumerState<DoctorChatThreadScreen> createState() => _DoctorChatThreadScreenState();
}

class _DoctorChatThreadScreenState extends ConsumerState<DoctorChatThreadScreen> {
  List<ChatMessage> _messages = const [];
  late PatientMask _mask = widget.mask;
  late bool _closed = widget.initiallyClosed;
  bool _loading = true;
  String? _error;
  late final ChatOutbox _outbox;
  bool _patientTyping = false;
  bool _typingSent = false;
  Timer? _typingOff;
  Timer? _typingIdle;

  final _input = TextEditingController();
  final _scroll = ScrollController();
  final _voice = ChatVoiceRecorder();
  bool _recordingVoice = false;
  StreamSubscription<RealtimeEvent>? _sub;

  Future<void> _toggleVoiceNote() async {
    if (!_recordingVoice) {
      final ok = await _voice.start();
      if (!mounted) return;
      if (!ok) {
        portalToast(context, 'Microphone permission is required.'.tr, error: true);
        return;
      }
      setState(() => _recordingVoice = true);
      return;
    }
    setState(() => _recordingVoice = false);
    final res = await _voice.stop();
    if (res == null) return;
    try {
      await _repo.sendVoice(widget.threadId, res.bytes, res.filename, durationMs: res.durationMs);
      await _load(quiet: true);
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    }
  }

  Future<void> _showQuickActions() async {
    await showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(LucideIcons.shieldCheck, color: PortalColors.blue),
              title: Text('Request Health Passport'.tr),
              onTap: () async {
                Navigator.of(ctx).pop();
                try {
                  await _repo.sendActionCard(widget.threadId, 'passport_request');
                  await _load(quiet: true);
                } on ApiException catch (e) {
                  if (mounted) portalToast(context, e.message, error: true);
                }
              },
            ),
            ListTile(
              leading: const Icon(LucideIcons.calendarPlus, color: PortalColors.emerald),
              title: Text('Suggest Follow-up Visit'.tr),
              onTap: () async {
                Navigator.of(ctx).pop();
                try {
                  await _repo.sendActionCard(widget.threadId, 'followup_invite');
                  await _load(quiet: true);
                } on ApiException catch (e) {
                  if (mounted) portalToast(context, e.message, error: true);
                }
              },
            ),
          ],
        ),
      ),
    );
  }

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    final user = ref.read(sessionProvider).user;
    final owner = (user['_id'] ?? user['id'] ?? user['email'] ?? 'me').toString();
    _outbox = ChatOutbox(
      threadId: widget.threadId,
      ownerKey: 'doctor_$owner',
      send: (m) async {
        if (m.isImage) {
          await _repo.sendImage(widget.threadId, m.imageBytes!, m.imageName ?? 'photo.jpg',
              mimeType: m.imageMime, clientMessageId: m.clientMessageId);
        } else {
          await _repo.sendMessage(widget.threadId,
              text: m.text, medicalReply: m.medicalReply, clientMessageId: m.clientMessageId);
        }
      },
      onDelivered: () => _load(quiet: true),
      store: ref.read(outboxStoreProvider),
    )..addListener(() {
        if (!mounted) return;
        setState(() {
          if (_outbox.items.any((m) => m.state == OutgoingState.failed && (m.error ?? '').toLowerCase().contains('closed'))) {
            _closed = true;
          }
        });
      });
    _outbox.restore();
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client?.on({'chat:message', 'chat:read', 'chat:typing', 'chat:delivered', 'connect'}).listen(_onEvent);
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
    _outbox.dispose();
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
      final (mask, status, messages) = await _repo.fetchThread(widget.threadId);
      if (!mounted) return;
      setState(() {
        _mask = mask;
        _closed = status == 'closed';
        _messages = messages;
        _outbox.reconcile(messages.map((m) => m.clientMessageId).whereType<String>());
        _loading = false;
        _error = null;
      });
      _scrollToEnd();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _error = e.message;
        _loading = false;
      });
    }
  }

  void _onEvent(RealtimeEvent e) {
    if (e.name == 'connect') {
      // Back online: resend anything queued and pick up missed messages.
      _outbox.onReconnected();
      _load(quiet: true);
      return;
    }
    if (e.payload['threadId']?.toString() != widget.threadId) return;
    if (e.name == 'chat:typing') {
      if (e.payload['peerRole'] != 'patient' && e.payload['role'] != 'patient') return;
      setState(() => _patientTyping = e.payload['isTyping'] == true);
      _typingOff?.cancel();
      if (_patientTyping) {
        _typingOff = Timer(const Duration(seconds: 6), () {
          if (mounted) setState(() => _patientTyping = false);
        });
      }
      return;
    }
    if (e.name == 'chat:message') {
      setState(() => _patientTyping = false);
      // Tell the patient's device this one received it (two ticks).
      final msg = e.payload['message'];
      if (msg is Map && msg['senderRole'] == 'patient' && msg['id'] != null) {
        ref.read(realtimeProvider)?.emit('chat:delivered', {
          'threadId': widget.threadId,
          'messageIds': [msg['id'].toString()],
        });
      }
    }
    _load(quiet: true);
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(_scroll.position.maxScrollExtent,
            duration: const Duration(milliseconds: 220), curve: Curves.easeOut);
      }
    });
  }

  void _setTyping(bool typing) {
    if (typing == _typingSent) return;
    _typingSent = typing;
    ref.read(realtimeProvider)?.emit('chat:typing', {
      'threadId': widget.threadId,
      'role': 'doctor',
      'isTyping': typing,
    });
  }

  void _onInputChanged(String value) {
    setState(() {});
    _setTyping(value.trim().isNotEmpty);
    _typingIdle?.cancel();
    _typingIdle = Timer(const Duration(seconds: 3), () => _setTyping(false));
  }

  /// The message shows at once and is delivered in the background, retrying
  /// on its own until the server confirms it.
  Future<void> _send({Map<String, dynamic>? medicalReply}) async {
    final text = _input.text.trim();
    if (text.isEmpty && medicalReply == null) return;
    if (medicalReply == null) _input.clear();
    _setTyping(false);
    setState(() {});
    _scrollToEnd();
    await _outbox.enqueue(OutgoingMessage(
      clientMessageId: ChatOutbox.newClientId(),
      createdAt: DateTime.now(),
      text: medicalReply == null ? text : '',
      medicalReply: medicalReply,
    ));
  }

  Future<void> _sendImage() async {
    final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 2000, imageQuality: 85);
    if (file == null) return;
    final bytes = await file.readAsBytes();
    if (bytes.length > 5 * 1024 * 1024) {
      if (mounted) portalToast(context, 'Image is too large (5 MB at most).', error: true);
      return;
    }
    _scrollToEnd();
    await _outbox.enqueue(OutgoingMessage(
      clientMessageId: ChatOutbox.newClientId(),
      createdAt: DateTime.now(),
      imageBytes: bytes,
      imageName: file.name,
      imageMime: file.mimeType,
    ));
  }

  Widget _pendingBubble(OutgoingMessage m) {
    final failed = m.state == OutgoingState.failed;
    return Align(
      alignment: Alignment.centerRight,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.8),
        child: GestureDetector(
          onTap: failed ? () => _failedOptions(m) : null,
          child: Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 7),
            decoration: BoxDecoration(
              color: PortalColors.ink.withValues(alpha: failed ? 0.55 : 0.85),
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
                if (m.medicalReply != null) MedicalReplyCard(reply: m.medicalReply!),
                if (m.text.isNotEmpty)
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(m.text, style: const TextStyle(fontSize: 14, height: 1.35, color: Colors.white)),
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
          if (m.error != null) Padding(padding: const EdgeInsets.all(16), child: Text(m.error!, textAlign: TextAlign.center)),
          ListTile(
            leading: const Icon(LucideIcons.refreshCw),
            title: Text('Try again'.tr),
            onTap: () => Navigator.pop(ctx, 'retry'),
          ),
          ListTile(
            leading: const Icon(LucideIcons.trash2, color: PortalColors.red),
            title: Text('Delete message'.tr, style: TextStyle(color: PortalColors.red)),
            onTap: () => Navigator.pop(ctx, 'delete'),
          ),
        ]),
      ),
    );
    if (choice == 'retry') await _outbox.retry(m.clientMessageId);
    if (choice == 'delete') await _outbox.remove(m.clientMessageId);
  }

  Future<void> _medicalReply() async {
    final reply = await MedicalReplySheet.show(context);
    if (reply != null) await _send(medicalReply: reply);
  }

  Future<void> _close() async {
    final ok = await portalConfirm(
      context,
      title: 'Close this chat?'.tr,
      message: 'The patient will no longer be able to send messages here.'.tr,
      confirmLabel: 'Close chat'.tr,
      destructive: true,
    );
    if (!ok) return;
    try {
      await _repo.closeThread(widget.threadId);
      if (!mounted) return;
      setState(() => _closed = true);
      portalToast(context, 'Chat closed.');
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: _mask.label,
      caption: _patientTyping ? 'Typing…' : (_closed ? 'Closed' : 'Private consultation'.tr),
      backTo: '/doctor/inbox',
      actions: [
        if (!_closed && !_loading)
          IconButton(
            tooltip: 'Close chat'.tr,
            icon: const Icon(LucideIcons.lock, size: 18, color: PortalColors.body),
            onPressed: _close,
          ),
      ],
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : Column(
                  children: [
                    Expanded(
                      child: _messages.isEmpty && _outbox.items.isEmpty
                          ? PortalNotice(
                              icon: LucideIcons.messageCircle,
                              title: 'No messages yet'.tr,
                              message: 'The patient opened this chat. Say hello or ask about their symptoms.'.tr,
                            )
                          : ListView.builder(
                              controller: _scroll,
                              padding: const EdgeInsets.fromLTRB(14, 16, 14, 12),
                              itemCount: _messages.length + _outbox.items.length,
                              itemBuilder: (_, i) => i < _messages.length
                                  ? _bubble(_messages[i])
                                  : _pendingBubble(_outbox.items[i - _messages.length]),
                            ),
                    ),
                    _closed ? _closedBar() : _composer(),
                  ],
                ),
    );
  }

  Widget _bubble(ChatMessage m) {
    final mine = m.senderRole == 'doctor';
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.8),
        child: Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 7),
          decoration: BoxDecoration(
            color: mine ? PortalColors.ink : Colors.white,
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(18),
              topRight: const Radius.circular(18),
              bottomLeft: Radius.circular(mine ? 18 : 4),
              bottomRight: Radius.circular(mine ? 4 : 18),
            ),
            border: mine ? null : Border.all(color: PortalColors.line),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (m.isUrgent)
                Padding(
                  padding: EdgeInsets.only(bottom: 4),
                  child: Text('URGENT'.tr,
                      style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: PortalColors.red, letterSpacing: 1)),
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
                        color: PortalColors.line,
                        alignment: Alignment.center,
                        child: const Icon(LucideIcons.imageOff, color: PortalColors.muted),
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
                  isPatient: false,
                ),
              if (m.medicalReply != null) MedicalReplyCard(reply: m.medicalReply!),
              if (m.text.isNotEmpty && m.kind != 'voice' && m.kind != 'action')
                Text(m.text, style: TextStyle(fontSize: 14, height: 1.35, color: mine ? Colors.white : PortalColors.ink)),
              const SizedBox(height: 3),
              Row(mainAxisSize: MainAxisSize.min, children: [
                Text(chatTime(m.createdAt),
                    style: TextStyle(fontSize: 10, color: mine ? Colors.white60 : PortalColors.muted)),
                if (mine) ...[
                  const SizedBox(width: 4),
                  MessageTicks(state: serverTick(m, 'doctor')),
                ],
              ]),
            ],
          ),
        ),
      ),
    );
  }

  Widget _closedBar() => SafeArea(
        top: false,
        child: Padding(
          padding: EdgeInsets.all(16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(LucideIcons.lock, size: 14, color: PortalColors.muted),
              SizedBox(width: 6),
              Text('This chat is closed.'.tr,
                  style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
            ],
          ),
        ),
      );

  Widget _composer() {
    final canSend = _input.text.trim().isNotEmpty;
    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.all(8),
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: PortalColors.line)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            IconButton(
              tooltip: 'Medical reply'.tr,
              onPressed: _medicalReply,
              icon: const Icon(LucideIcons.clipboardPlus, size: 20, color: PortalColors.emerald),
            ),
            IconButton(
              tooltip: 'Quick actions'.tr,
              onPressed: _showQuickActions,
              icon: const Icon(LucideIcons.shieldCheck, size: 20, color: PortalColors.blue),
            ),
            IconButton(
              tooltip: 'Send a photo'.tr,
              onPressed: _sendImage,
              icon: const Icon(LucideIcons.imagePlus, size: 20, color: PortalColors.body),
            ),
            IconButton(
              tooltip: 'Voice note'.tr,
              onPressed: _toggleVoiceNote,
              icon: Icon(
                _recordingVoice ? LucideIcons.square : LucideIcons.mic,
                size: 20,
                color: _recordingVoice ? PortalColors.red : PortalColors.body,
              ),
            ),
            Expanded(
              child: TextField(
                key: const Key('doctor-chat-input'),
                controller: _input,
                onChanged: _onInputChanged,
                minLines: 1,
                maxLines: 5,
                maxLength: 5000,
                textCapitalization: TextCapitalization.sentences,
                decoration: InputDecoration(
                  hintText: 'Reply…'.tr,
                  counterText: '',
                  filled: true,
                  fillColor: PortalColors.page,
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(18), borderSide: BorderSide.none),
                ),
              ),
            ),
            const SizedBox(width: 6),
            Material(
              color: canSend ? PortalColors.blue : PortalColors.border,
              borderRadius: BorderRadius.circular(14),
              child: InkWell(
                key: const Key('doctor-chat-send'),
                borderRadius: BorderRadius.circular(14),
                onTap: canSend ? () => _send() : null,
                child: SizedBox(
                  width: 44,
                  height: 44,
                  child: Icon(LucideIcons.send, size: 18, color: canSend ? Colors.white : PortalColors.muted),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Form for a structured medical reply. Returns the payload or null.
class MedicalReplySheet extends StatefulWidget {
  const MedicalReplySheet({super.key});

  static Future<Map<String, dynamic>?> show(BuildContext context) => showModalBottomSheet<Map<String, dynamic>>(
        context: context,
        isScrollControlled: true,
        backgroundColor: PortalColors.page,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
        builder: (_) => const MedicalReplySheet(),
      );

  @override
  State<MedicalReplySheet> createState() => _MedicalReplySheetState();
}

class _ReplyMed {
  final name = TextEditingController();
  final dosage = TextEditingController();
  final timing = TextEditingController();
  final duration = TextEditingController();

  void dispose() {
    for (final c in [name, dosage, timing, duration]) {
      c.dispose();
    }
  }
}

class _MedicalReplySheetState extends State<MedicalReplySheet> {
  final _diagnosis = TextEditingController();
  final _advice = TextEditingController();
  final _followUp = TextEditingController();
  final List<_ReplyMed> _meds = [_ReplyMed()];

  @override
  void dispose() {
    _diagnosis.dispose();
    _advice.dispose();
    _followUp.dispose();
    for (final m in _meds) {
      m.dispose();
    }
    super.dispose();
  }

  void _submit() {
    final meds = [
      for (final m in _meds)
        if (m.name.text.trim().isNotEmpty)
          {
            'name': m.name.text.trim(),
            'dosage': m.dosage.text.trim(),
            'timing': m.timing.text.trim(),
            'duration': m.duration.text.trim(),
          },
    ];
    if (_diagnosis.text.trim().isEmpty && meds.isEmpty && _advice.text.trim().isEmpty && _followUp.text.trim().isEmpty) {
      portalToast(context, 'Fill in at least one part of the reply.', error: true);
      return;
    }
    Navigator.pop(context, {
      'diagnosis': _diagnosis.text.trim(),
      'medications': meds,
      'advice': _advice.text.trim(),
      'followUp': _followUp.text.trim(),
    });
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.85,
        maxChildSize: 0.95,
        builder: (_, scroll) => ListView(
          controller: scroll,
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 28),
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(color: PortalColors.border, borderRadius: BorderRadius.circular(9)),
              ),
            ),
            const SizedBox(height: 14),
            Text('Medical reply'.tr, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: PortalColors.ink)),
            Text('Sent to the patient as a structured card.'.tr,
                style: TextStyle(fontSize: 12.5, color: PortalColors.body)),
            const SizedBox(height: 16),
            TextField(
              key: const Key('mr-diagnosis'),
              controller: _diagnosis,
              maxLines: 3,
              maxLength: 3000,
              decoration: portalInput('Likely diagnosis', label: 'Diagnosis'.tr),
            ),
            const SizedBox(height: 12),
            PortalLabel(
              'Medications',
              trailing: TextButton.icon(
                onPressed: _meds.length >= 30 ? null : () => setState(() => _meds.add(_ReplyMed())),
                icon: const Icon(LucideIcons.plus, size: 14),
                label: Text('Add'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
            for (var i = 0; i < _meds.length; i++)
              Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: PortalColors.line),
                ),
                child: Column(children: [
                  Row(children: [
                    Expanded(
                      child: TextField(
                        controller: _meds[i].name,
                        maxLength: 200,
                        decoration: portalInput('Medicine name', label: 'Medicine'.tr),
                      ),
                    ),
                    if (_meds.length > 1)
                      IconButton(
                        tooltip: 'Remove medicine'.tr,
                        onPressed: () => setState(() => _meds.removeAt(i).dispose()),
                        icon: const Icon(LucideIcons.trash2, size: 16, color: PortalColors.red),
                      ),
                  ]),
                  const SizedBox(height: 8),
                  Row(children: [
                    Expanded(
                        child: TextField(
                            controller: _meds[i].dosage, maxLength: 200, decoration: portalInput('1+0+1', label: 'Dosage'.tr))),
                    const SizedBox(width: 8),
                    Expanded(
                        child: TextField(
                            controller: _meds[i].timing,
                            maxLength: 200,
                            decoration: portalInput('After food', label: 'Timing'.tr))),
                  ]),
                  const SizedBox(height: 8),
                  TextField(
                      controller: _meds[i].duration, maxLength: 200, decoration: portalInput('5 days', label: 'Duration'.tr)),
                ]),
              ),
            TextField(
              controller: _advice,
              maxLines: 3,
              maxLength: 3000,
              decoration: portalInput('Rest, fluids, diet…', label: 'Advice'.tr),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _followUp,
              maxLength: 1000,
              decoration: portalInput('e.g. Visit the clinic if fever lasts 3 more days', label: 'Follow-up'.tr),
            ),
            const SizedBox(height: 18),
            SizedBox(
              height: 50,
              child: FilledButton.icon(
                key: const Key('mr-send'),
                style: FilledButton.styleFrom(
                  backgroundColor: PortalColors.emerald,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                onPressed: _submit,
                icon: const Icon(LucideIcons.send, size: 16),
                label: Text('Send medical reply'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
