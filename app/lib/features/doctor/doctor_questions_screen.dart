import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import '../patient/data/chat_models.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';

/// The doctor's question-board pages (the web's /doctor/questions): open
/// questions from patients plus the doctor's own answers.
class DoctorQuestionsScreen extends ConsumerStatefulWidget {
  const DoctorQuestionsScreen({super.key});

  @override
  ConsumerState<DoctorQuestionsScreen> createState() => _DoctorQuestionsScreenState();
}

class _DoctorQuestionsScreenState extends ConsumerState<DoctorQuestionsScreen> {
  List<BoardQuestion> _questions = const [];
  List<MyBoardAnswer> _answers = const [];
  int _tab = 0;
  bool _loading = true;
  String? _error;

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool quiet = false}) async {
    if (!quiet) {
      setState(() {
        _loading = _questions.isEmpty && _answers.isEmpty;
        _error = null;
      });
    }
    try {
      final results = await Future.wait([
        _repo.fetchOpenQuestions(),
        _repo.fetchMyAnswers(),
      ]);
      if (!mounted) return;
      setState(() {
        _questions = results[0] as List<BoardQuestion>;
        _answers = results[1] as List<MyBoardAnswer>;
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

  Future<void> _answer(BoardQuestion q) async {
    final answered = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => DoctorAnswerScreen(question: q)),
    );
    if (answered == true && mounted) {
      portalToast(context, 'Answer sent. The patient has been notified.'.tr);
      _load(quiet: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Questions'.tr,
      caption: 'Answer patients and keep your own answers'.tr,
      backTo: '/doctor/inbox',
      bottom: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: _tabs(),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: () => _load(quiet: true),
                  child: [_questionList, _answerList][_tab](),
                ),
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
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: active ? Colors.white : PortalColors.body)),
                ),
                if (badge > 0) ...[
                  const SizedBox(width: 5),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                    decoration:
                        BoxDecoration(color: PortalColors.red, borderRadius: BorderRadius.circular(99)),
                    child: Text('$badge',
                        style:
                            const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Colors.white)),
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
        tab(0, 'Questions'.tr, _questions.length),
        tab(1, 'My answers'.tr, 0),
      ]),
    );
  }

  Widget _empty(IconData icon, String title, String message) => ListView(children: [
        SizedBox(height: 380, child: PortalNotice(icon: icon, title: title, message: message)),
      ]);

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
                    style: TextStyle(
                        fontSize: 9.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1,
                        color: PortalColors.muted)),
                const Spacer(),
                if (a.isHelpful)
                  Row(children: [
                    const Icon(LucideIcons.thumbsUp, size: 12, color: PortalColors.emerald),
                    const SizedBox(width: 4),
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
                    style: TextStyle(
                        fontSize: 9.5,
                        fontWeight: FontWeight.w900,
                        color: PortalColors.red,
                        letterSpacing: 1)),
              ),
            Expanded(
              child: Text(
                [q.mask.label, if (q.category.isNotEmpty) q.category].join(' · '),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style:
                    const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: PortalColors.body),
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
              Text('ANSWER'.tr,
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: PortalColors.blue)),
              const Icon(LucideIcons.chevronRight, size: 14, color: PortalColors.blue),
            ]),
          ],
        ],
      ),
    );
  }
}

/// Writing an answer to one board question.
class DoctorAnswerScreen extends ConsumerStatefulWidget {
  const DoctorAnswerScreen({required this.question, super.key});

  final BoardQuestion question;

  @override
  ConsumerState<DoctorAnswerScreen> createState() => _DoctorAnswerScreenState();
}

class _DoctorAnswerScreenState extends ConsumerState<DoctorAnswerScreen> {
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
      backTo: '/doctor/questions',
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          PortalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(q.title,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: PortalColors.ink)),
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
                  ? const SizedBox(
                      width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(LucideIcons.send, size: 16),
              label: Text('Send answer'.tr, style: const TextStyle(fontWeight: FontWeight.w900)),
            ),
          ),
        ],
      ),
    );
  }
}
