import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/realtime/realtime.dart';
import '../data/chat_models.dart';
import '../data/chat_repository.dart';
import 'chat_widgets.dart';
import '../../../core/l10n/app_lang.dart';

/// Ask All Doctors — one question goes to every verified doctor; answers
/// arrive here as doctors reply. Doctors see only the patient's age and
/// gender, never their identity.
class AskDoctorsScreen extends ConsumerStatefulWidget {
  const AskDoctorsScreen({super.key});

  @override
  ConsumerState<AskDoctorsScreen> createState() => _AskDoctorsScreenState();
}

class _AskDoctorsScreenState extends ConsumerState<AskDoctorsScreen> {
  List<HealthQuestion> _questions = const [];
  bool _loading = true;
  String? _error;
  StreamSubscription<RealtimeEvent>? _sub;

  @override
  void initState() {
    super.initState();
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client?.on({'board:answer'}).listen((_) => _load(quiet: true));
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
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
      final list = await ref.read(chatRepositoryProvider).listQuestions();
      if (!mounted) return;
      setState(() {
        _questions = list;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _error = e.message;
        _loading = false;
      });
    }
  }

  Future<void> _ask() async {
    final asked = await Navigator.of(context).push<HealthQuestion?>(
      MaterialPageRoute(builder: (_) => const _AskQuestionForm()),
    );
    if (asked != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            asked.isUrgent
                ? "Your question is live and was flagged urgent for doctors' attention.".tr
                : 'Your question was sent to every verified doctor.'.tr,
          ),
        ),
      );
      _load(quiet: true);
    }
  }

  Future<void> _open(HealthQuestion q) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => _QuestionDetailScreen(questionId: q.questionId)),
    );
    if (mounted) _load(quiet: true);
  }

  @override
  Widget build(BuildContext context) {
    final signedIn = isPatientSession(ref);
    return Scaffold(
      backgroundColor: ChatPalette.page,
      appBar: ChatPageHeader(
        title: 'Ask All Doctors'.tr,
        caption: 'Every verified doctor · identity hidden'.tr,
        captionIcon: LucideIcons.users,
        onBack: () => context.canPop() ? context.pop() : context.go('/patient'),
      ),
      floatingActionButton: signedIn && !_loading && _error == null && _questions.isNotEmpty
          ? FloatingActionButton.extended(
              onPressed: _ask,
              backgroundColor: ChatPalette.brandGreen,
              foregroundColor: Colors.white,
              icon: const Icon(LucideIcons.plus, size: 18),
              label: Text('Ask a question'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            )
          : null,
      body: !signedIn ? const ChatSignInRequired(what: 'ask the doctors a question') : _body(),
    );
  }

  Widget _body() {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return ChatNotice(
        icon: LucideIcons.wifiOff,
        title: 'Could not load your questions'.tr,
        message: _error!,
        actionLabel: 'Try again'.tr,
        onAction: _load,
      );
    }
    if (_questions.isEmpty) {
      return ChatNotice(
        icon: LucideIcons.messagesSquare,
        title: 'Ask every doctor at once'.tr,
        message: ('Write one question and every verified doctor can answer it. '
            'Doctors see only your age and gender. For an emergency, call 1122.').tr,
        actionLabel: 'Ask a question'.tr,
        onAction: _ask,
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        itemCount: _questions.length,
        separatorBuilder: (_, _) => const SizedBox(height: 10),
        itemBuilder: (_, i) => _tile(_questions[i]),
      ),
    );
  }

  Widget _tile(HealthQuestion q) {
    final unread = q.unreadAnswerCount > 0;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => _open(q),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: unread ? ChatPalette.brandBlue.withValues(alpha: 0.4) : ChatPalette.line),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  _QuestionTag(question: q),
                  const Spacer(),
                  Text(chatTime(q.createdAt),
                      style: const TextStyle(fontSize: 11, color: ChatPalette.muted, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 8),
              Text(q.title.tr,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: ChatPalette.ink)),
              const SizedBox(height: 4),
              Text(q.body.tr,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12.5, color: ChatPalette.body, height: 1.35)),
              const SizedBox(height: 10),
              Row(
                children: [
                  const Icon(LucideIcons.messageSquareText, size: 14, color: ChatPalette.muted),
                  const SizedBox(width: 5),
                  Text(
                    q.answerCount == 1 ? '1 answer'.tr : '{n} answers'.trf({'n': q.answerCount}),
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: ChatPalette.body),
                  ),
                  if (unread) ...[
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                      decoration: BoxDecoration(color: ChatPalette.brandBlue, borderRadius: BorderRadius.circular(99)),
                      child: Text('{n} new'.trf({'n': q.unreadAnswerCount}),
                          style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Colors.white)),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuestionTag extends StatelessWidget {
  const _QuestionTag({required this.question});

  final HealthQuestion question;

  @override
  Widget build(BuildContext context) {
    final q = question;
    final (label, color, bg) = q.isUrgent
        ? ('Urgent', ChatPalette.danger, const Color(0xFFFEF2F2))
        : !q.isOpen
            ? ('Resolved', const Color(0xFF15803D), const Color(0xFFF0FDF4))
            : (q.category.isEmpty ? 'Open' : q.category, const Color(0xFF0369A1), const Color(0xFFF0F9FF));
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(8)),
      child: Text(label.tr.toUpperCase(),
          style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: color)),
    );
  }
}

/// The ask form: title, details, age, optional category and past illness.
class _AskQuestionForm extends ConsumerStatefulWidget {
  const _AskQuestionForm();

  @override
  ConsumerState<_AskQuestionForm> createState() => _AskQuestionFormState();
}

class _AskQuestionFormState extends ConsumerState<_AskQuestionForm> {
  final _form = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _body = TextEditingController();
  final _age = TextEditingController();
  final _category = TextEditingController();
  final _lastDisease = TextEditingController();
  bool _posting = false;

  @override
  void dispose() {
    for (final c in [_title, _body, _age, _category, _lastDisease]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (_posting || !(_form.currentState?.validate() ?? false)) return;
    setState(() => _posting = true);
    try {
      final q = await ref.read(chatRepositoryProvider).askQuestion(
            title: _title.text,
            body: _body.text,
            age: int.parse(_age.text.trim()),
            category: _category.text,
            lastDisease: _lastDisease.text,
          );
      if (mounted) Navigator.of(context).pop(q);
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      setState(() => _posting = false);
    }
  }

  InputDecoration _decor(String hint) => InputDecoration(
        hintText: hint,
        hintStyle: const TextStyle(fontSize: 13, color: ChatPalette.muted),
        filled: true,
        fillColor: Colors.white,
        counterText: '',
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: ChatPalette.brandBlue, width: 1.5),
        ),
      );

  Widget _label(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 6, top: 14),
        child: Text(text.tr.toUpperCase(),
            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.3, color: ChatPalette.muted)),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: ChatPalette.page,
      appBar: ChatPageHeader(
        title: 'Ask a question'.tr,
        caption: 'Sent to every verified doctor'.tr,
        captionIcon: LucideIcons.users,
      ),
      body: Form(
        key: _form,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 6, 16, 32),
          children: [
            _label('Title'),
            TextFormField(
              key: const Key('ask-title'),
              controller: _title,
              maxLength: 300,
              textCapitalization: TextCapitalization.sentences,
              decoration: _decor('e.g. Fever and headache for 3 days'),
              validator: (v) => (v ?? '').trim().isEmpty ? 'Please add a short title.' : null,
            ),
            _label('Your question'),
            TextFormField(
              key: const Key('ask-body'),
              controller: _body,
              maxLength: 5000,
              minLines: 4,
              maxLines: 8,
              textCapitalization: TextCapitalization.sentences,
              decoration: _decor('Describe your symptoms, how long, and anything you have tried.'),
              validator: (v) => (v ?? '').trim().isEmpty ? 'Please describe your question.' : null,
            ),
            _label('Age'),
            TextFormField(
              key: const Key('ask-age'),
              controller: _age,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(3)],
              decoration: _decor('Your age'),
              validator: (v) {
                final n = int.tryParse((v ?? '').trim());
                return n == null || n < 0 || n > 120 ? 'Please provide your age (0-120).' : null;
              },
            ),
            _label('Category (optional)'),
            TextFormField(
              controller: _category,
              maxLength: 100,
              decoration: _decor('e.g. Skin, Digestion, Children'),
            ),
            _label('Past illness (optional)'),
            TextFormField(
              controller: _lastDisease,
              maxLength: 500,
              decoration: _decor('e.g. Diabetes, asthma'),
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFF0FDF4),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: const Color(0xFFBBF7D0)),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(LucideIcons.shieldCheck, size: 16, color: Color(0xFF15803D)),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      ('Your identity is masked — doctors see only your age and gender. '
                      'For a medical emergency, call 1122 instead of waiting for an answer.').tr,
                      style: TextStyle(fontSize: 12, color: Color(0xFF166534), height: 1.4),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            SizedBox(
              height: 52,
              child: FilledButton.icon(
                key: const Key('ask-submit'),
                style: FilledButton.styleFrom(
                  backgroundColor: ChatPalette.ink,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
                onPressed: _posting ? null : _submit,
                icon: _posting
                    ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(LucideIcons.send, size: 16),
                label: Text('Send to all doctors'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// One question with every doctor's answer; mark answers helpful or close it.
class _QuestionDetailScreen extends ConsumerStatefulWidget {
  const _QuestionDetailScreen({required this.questionId});

  final String questionId;

  @override
  ConsumerState<_QuestionDetailScreen> createState() => _QuestionDetailScreenState();
}

class _QuestionDetailScreenState extends ConsumerState<_QuestionDetailScreen> {
  HealthQuestion? _question;
  List<QuestionAnswer> _answers = const [];
  bool _loading = true;
  String? _error;
  bool _busy = false;
  StreamSubscription<RealtimeEvent>? _sub;

  ChatRepository get _repo => ref.read(chatRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client?.on({'board:answer'}).listen((e) {
          final id = e.payload['questionId']?.toString();
          if (id == null || id == widget.questionId) _load(quiet: true);
        });
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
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
      final (q, answers) = await _repo.getQuestion(widget.questionId);
      if (!mounted) return;
      setState(() {
        _question = q;
        _answers = answers;
        _loading = false;
        _error = null;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _error = e.message;
        _loading = false;
      });
    }
  }

  Future<void> _run(Future<void> Function() action) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await action();
      await _load(quiet: true);
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _close() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Mark as resolved?'.tr),
        content: Text('Doctors will no longer be able to answer this question.'.tr),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text('Cancel'.tr)),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: Text('Resolve'.tr)),
        ],
      ),
    );
    if (ok == true) await _run(() => _repo.closeQuestion(widget.questionId));
  }

  @override
  Widget build(BuildContext context) {
    final q = _question;
    return Scaffold(
      backgroundColor: ChatPalette.page,
      appBar: ChatPageHeader(
        title: q?.title ?? 'Question',
        caption: q == null ? 'Ask All Doctors' : (q.isOpen ? 'Open · doctors can answer' : 'Resolved'),
        captionIcon: LucideIcons.messagesSquare,
        actions: [
          if (q != null && q.isOpen)
            TextButton(
              onPressed: _busy ? null : _close,
              child: Text('Resolve'.tr, style: TextStyle(fontWeight: FontWeight.w900, color: ChatPalette.ink)),
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? ChatNotice(
                  icon: LucideIcons.wifiOff,
                  title: 'Could not load this question'.tr,
                  message: _error!,
                  actionLabel: 'Try again'.tr,
                  onAction: _load,
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                    children: [
                      _questionCard(q!),
                      const SizedBox(height: 18),
                      Text(
                        _answers.isEmpty ? 'NO ANSWERS YET'.tr : 'ANSWERS ({n})'.trf({'n': _answers.length}),
                        style: const TextStyle(
                            fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1.3, color: ChatPalette.muted),
                      ),
                      const SizedBox(height: 10),
                      if (_answers.isEmpty)
                        Text(
                          'Doctors have been notified. Answers will appear here as they reply.'.tr,
                          style: TextStyle(fontSize: 13, color: ChatPalette.body, height: 1.4),
                        ),
                      for (final a in _answers) _answerCard(a),
                    ],
                  ),
                ),
    );
  }

  Widget _questionCard(HealthQuestion q) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: ChatPalette.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            _QuestionTag(question: q),
            const Spacer(),
            Text(chatTime(q.createdAt),
                style: const TextStyle(fontSize: 11, color: ChatPalette.muted, fontWeight: FontWeight.w700)),
          ]),
          const SizedBox(height: 10),
          Text(q.title.tr, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: ChatPalette.ink)),
          const SizedBox(height: 6),
          Text(q.body.tr, style: const TextStyle(fontSize: 13.5, color: ChatPalette.body, height: 1.45)),
        ],
      ),
    );
  }

  Widget _answerCard(QuestionAnswer a) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: a.isHelpful ? const Color(0xFFBBF7D0) : ChatPalette.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              ChatDoctorAvatar(doctor: a.doctor, size: 38),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(a.doctor?.displayName ?? 'Doctor',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: ChatPalette.ink)),
                    if ((a.doctor?.specialization ?? '').isNotEmpty)
                      Text(a.doctor!.specialization,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 11.5, color: ChatPalette.body, fontWeight: FontWeight.w600)),
                  ],
                ),
              ),
              Text(chatTime(a.createdAt),
                  style: const TextStyle(fontSize: 11, color: ChatPalette.muted, fontWeight: FontWeight.w700)),
            ],
          ),
          const SizedBox(height: 10),
          Text(a.body.tr, style: const TextStyle(fontSize: 13.5, color: ChatPalette.ink, height: 1.45)),
          const SizedBox(height: 8),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton.icon(
              onPressed: _busy
                  ? null
                  : () => _run(() => _repo.markHelpful(widget.questionId, a.answerId, helpful: !a.isHelpful)),
              icon: Icon(LucideIcons.thumbsUp,
                  size: 15, color: a.isHelpful ? const Color(0xFF15803D) : ChatPalette.muted),
              label: Text(
                a.isHelpful ? 'Helpful' : 'Mark helpful',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: a.isHelpful ? const Color(0xFF15803D) : ChatPalette.body,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
