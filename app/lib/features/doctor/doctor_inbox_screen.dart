import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../core/realtime/realtime.dart';
import '../../shared/widgets/portal_ui.dart';
import '../patient/data/chat_models.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'doctor_chat_thread_screen.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// Inbox: private patient chats, open questions from the "Ask all doctors"
/// board, and the doctor's own answers. Patients appear only by age and gender.
class DoctorInboxScreen extends ConsumerStatefulWidget {
  const DoctorInboxScreen({super.key, this.initialTab});

  /// `chats`, `questions` or `answers`.
  final String? initialTab;

  @override
  ConsumerState<DoctorInboxScreen> createState() => _DoctorInboxScreenState();
}

class _DoctorInboxScreenState extends ConsumerState<DoctorInboxScreen> {
  late int _tab;

  List<DoctorThreadSummary> _threads = const [];
  List<BoardQuestion> _questions = const [];
  List<MyBoardAnswer> _answers = const [];
  bool _loading = true;
  String? _error;
  StreamSubscription<RealtimeEvent>? _sub;

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _tab = switch (widget.initialTab) { 'questions' => 1, 'answers' => 2, _ => 0 };
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client
            ?.on({'chat:message', 'chat:threadUpdated', 'chat:read'})
            .listen((_) => _load(quiet: true));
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
        _loading = _threads.isEmpty && _questions.isEmpty;
        _error = null;
      });
    }
    try {
      final results = await Future.wait([
        _repo.fetchThreads(),
        _repo.fetchOpenQuestions(),
        _repo.fetchMyAnswers(),
      ]);
      if (!mounted) return;
      setState(() {
        _threads = results[0] as List<DoctorThreadSummary>;
        _questions = results[1] as List<BoardQuestion>;
        _answers = results[2] as List<MyBoardAnswer>;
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

  Future<void> _openThread(DoctorThreadSummary t) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => DoctorChatThreadScreen(threadId: t.threadId, mask: t.mask, initiallyClosed: t.isClosed),
    ));
    if (mounted) _load(quiet: true);
  }

  Future<void> _answer(BoardQuestion q) async {
    final answered = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => _AnswerScreen(question: q)),
    );
    if (answered == true && mounted) {
      portalToast(context, 'Answer sent. The patient has been notified.'.tr);
      _load(quiet: true);
    }
  }

  int get _unread => _threads.fold(0, (s, t) => s + t.unreadCount);

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Inbox'.tr,
      caption: 'Patients are shown by age and gender only'.tr,
      tab: DoctorNavTab.inbox,
      bottom: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: _tabs(),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(onRefresh: _load, child: [_chatList, _questionList, _answerList][_tab]()),
    );
  }

  Widget _tabs() {
    Widget tab(int i, String label, int badge) {
      final active = _tab == i;
      return Expanded(
        child: GestureDetector(
          onTap: () => setState(() => _tab = i),
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 10),
            decoration: BoxDecoration(
              color: active ? PortalColors.ink : Colors.transparent,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Flexible(
                  child: Text(label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                          fontSize: 12, fontWeight: FontWeight.w800, color: active ? Colors.white : PortalColors.body)),
                ),
                if (badge > 0) ...[
                  const SizedBox(width: 5),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                    decoration: BoxDecoration(color: PortalColors.red, borderRadius: BorderRadius.circular(99)),
                    child: Text('$badge',
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.white)),
                  ),
                ],
              ],
            ),
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: PortalColors.page, borderRadius: BorderRadius.circular(16)),
      child: Row(children: [
        tab(0, 'Chats'.tr, _unread),
        tab(1, 'Questions'.tr, _questions.length),
        tab(2, 'My answers'.tr, 0),
      ]),
    );
  }

  Widget _empty(IconData icon, String title, String message) => ListView(children: [
        SizedBox(height: 380, child: PortalNotice(icon: icon, title: title, message: message)),
      ]);

  Widget _chatList() {
    if (_threads.isEmpty) {
      return _empty(LucideIcons.messagesSquare, 'No chats yet',
          'When a patient starts a private chat with you, it appears here.');
    }
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
      itemCount: _threads.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (_, i) {
        final t = _threads[i];
        final unread = t.unreadCount > 0;
        return PortalCard(
          onTap: () => _openThread(t),
          borderColor: unread ? PortalColors.blue.withValues(alpha: 0.4) : null,
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              CircleAvatar(
                radius: 22,
                backgroundColor: t.urgent ? const Color(0xFFFEF2F2) : PortalColors.line,
                child: Icon(t.urgent ? LucideIcons.triangleAlert : LucideIcons.user,
                    size: 18, color: t.urgent ? PortalColors.red : PortalColors.muted),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      Expanded(
                        child: Text(t.mask.label,
                            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                      ),
                      Text(chatTime(t.lastMessageAt),
                          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: PortalColors.muted)),
                    ]),
                    const SizedBox(height: 3),
                    Row(children: [
                      if (t.isClosed)
                        const Padding(
                          padding: EdgeInsets.only(right: 4),
                          child: Icon(LucideIcons.lock, size: 12, color: PortalColors.muted),
                        ),
                      Expanded(
                        child: Text(t.lastMessagePreview.isEmpty ? 'New conversation' : t.lastMessagePreview,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: unread ? FontWeight.w800 : FontWeight.w500,
                                color: unread ? PortalColors.ink : PortalColors.body)),
                      ),
                      if (unread)
                        Container(
                          margin: const EdgeInsets.only(left: 6),
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                          decoration: BoxDecoration(color: PortalColors.blue, borderRadius: BorderRadius.circular(99)),
                          child: Text('${t.unreadCount}',
                              style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: Colors.white)),
                        ),
                    ]),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _questionList() {
    if (_questions.isEmpty) {
      return _empty(LucideIcons.circleHelp, 'All caught up',
          'Open questions from patients that you have not answered appear here.');
    }
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
      itemCount: _questions.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (_, i) => _questionCard(_questions[i], onTap: () => _answer(_questions[i])),
    );
  }

  Widget _questionCard(BoardQuestion q, {VoidCallback? onTap, Widget? footer}) {
    return PortalCard(
      onTap: onTap,
      borderColor: q.isUrgent ? PortalColors.red.withValues(alpha: 0.35) : null,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            if (q.isUrgent)
              Container(
                margin: const EdgeInsets.only(right: 6),
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                decoration: BoxDecoration(color: const Color(0xFFFEF2F2), borderRadius: BorderRadius.circular(6)),
                child: Text('URGENT'.tr,
                    style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: PortalColors.red, letterSpacing: 1)),
              ),
            Expanded(
              child: Text(
                [q.mask.label, if (q.category.isNotEmpty) q.category].join(' · '),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: PortalColors.body),
              ),
            ),
            Text(chatTime(q.createdAt),
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: PortalColors.muted)),
          ]),
          const SizedBox(height: 8),
          Text(q.title, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
          const SizedBox(height: 4),
          Text(q.body,
              maxLines: footer == null ? 3 : 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 12.5, color: PortalColors.body, height: 1.4)),
          if (footer != null) ...[const SizedBox(height: 10), footer]
          else ...[
            const SizedBox(height: 10),
            Row(children: [
              const Icon(LucideIcons.messageSquareText, size: 14, color: PortalColors.muted),
              const SizedBox(width: 5),
              Text((q.answerCount == 1 ? '{n} answer so far' : '{n} answers so far').trf({'n': q.answerCount}),
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.body)),
              const Spacer(),
              Text('ANSWER'.tr, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: PortalColors.blue)),
              const Icon(LucideIcons.chevronRight, size: 14, color: PortalColors.blue),
            ]),
          ],
        ],
      ),
    );
  }

  Widget _answerList() {
    if (_answers.isEmpty) {
      return _empty(LucideIcons.messageSquareText, 'No answers yet', 'Questions you answer are kept here.');
    }
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
      itemCount: _answers.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (_, i) {
        final a = _answers[i];
        final footer = Container(
          width: double.infinity,
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: PortalColors.page, borderRadius: BorderRadius.circular(12)),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Text('YOUR ANSWER'.tr,
                    style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: PortalColors.muted)),
                const Spacer(),
                if (a.isHelpful)
                  Row(children: [
                    Icon(LucideIcons.thumbsUp, size: 12, color: PortalColors.emerald),
                    SizedBox(width: 4),
                    Text('Marked helpful'.tr,
                        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: PortalColors.emerald)),
                  ]),
              ]),
              const SizedBox(height: 4),
              Text(a.body, style: const TextStyle(fontSize: 12.5, color: PortalColors.ink, height: 1.4)),
            ],
          ),
        );
        final q = a.question;
        if (q == null) return PortalCard(child: footer);
        return _questionCard(q, footer: footer);
      },
    );
  }
}

/// Writing an answer to one board question.
class _AnswerScreen extends ConsumerStatefulWidget {
  const _AnswerScreen({required this.question});

  final BoardQuestion question;

  @override
  ConsumerState<_AnswerScreen> createState() => _AnswerScreenState();
}

class _AnswerScreenState extends ConsumerState<_AnswerScreen> {
  final _ctrl = TextEditingController();
  bool _sending = false;

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final text = _ctrl.text.trim();
    if (text.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      await ref.read(doctorRepositoryProvider).answerQuestion(widget.question.questionId, text);
      if (mounted) Navigator.pop(context, true);
    } on ApiException catch (e) {
      if (!mounted) return;
      portalToast(context, e.message, error: true);
      setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.question;
    return DoctorPage(
      title: 'Answer question'.tr,
      caption: q.mask.label,
      backTo: '/doctor/inbox',
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          PortalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(q.title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                const SizedBox(height: 8),
                Text(q.body, style: const TextStyle(fontSize: 13.5, color: PortalColors.body, height: 1.45)),
                if (q.lastDisease.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Text('Past illness: {x}'.trf({'x': q.lastDisease}),
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.body)),
                ],
              ],
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            key: const Key('answer-field'),
            controller: _ctrl,
            minLines: 6,
            maxLines: 12,
            maxLength: 5000,
            onChanged: (_) => setState(() {}),
            textCapitalization: TextCapitalization.sentences,
            decoration: portalInput('Write a clear, general answer. Advise a visit when an exam is needed.'.tr),
          ),
          const SizedBox(height: 8),
          Text(
            'Your name and specialty are shown with your answer. One answer per question.'.tr,
            style: TextStyle(fontSize: 11.5, color: PortalColors.muted),
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 50,
            child: FilledButton.icon(
              key: const Key('answer-send'),
              style: FilledButton.styleFrom(
                backgroundColor: PortalColors.ink,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              onPressed: _ctrl.text.trim().isEmpty || _sending ? null : _send,
              icon: _sending
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(LucideIcons.send, size: 16),
              label: Text('Send answer'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ),
        ],
      ),
    );
  }
}
