import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/utils/app_dates.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';

/// Clinical Memory — natural-language search over the doctor's own past
/// cases: consultation diagnoses & prescriptions, chat medical replies and
/// question-board answers.
class DoctorMemoryScreen extends ConsumerStatefulWidget {
  const DoctorMemoryScreen({super.key});

  @override
  ConsumerState<DoctorMemoryScreen> createState() => _DoctorMemoryScreenState();
}

class _DoctorMemoryScreenState extends ConsumerState<DoctorMemoryScreen> {
  static const _blue = Color(0xFF38B6FF);

  static const _examples = ['chest pain', 'diabetes hypertension', 'dengue platelet', 'appendicitis'];

  final _query = TextEditingController();
  CaseSearchResponse? _response;
  String _submitted = '';
  bool _loading = true;
  bool _searching = false;

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    runSearch('');
  }

  @override
  void dispose() {
    _query.dispose();
    super.dispose();
  }

  Future<void> runSearch(String q) async {
    setState(() => _searching = true);
    try {
      final response = await _repo.searchCases(q);
      if (!mounted) return;
      setState(() {
        _response = response;
        _submitted = q;
        _loading = false;
        _searching = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _searching = false;
      });
      portalToast(context, e.toString(), error: true);
    }
  }

  void openResult(CaseSearchResult r) {
    switch (r.kind) {
      case 'chat':
        context.go('/doctor/chats');
      case 'answer':
        context.go('/doctor/questions');
      default:
        context.go('/doctor/appointments');
    }
  }

  /// Wraps every matched term in a soft green mark, like the web's <mark>.
  List<TextSpan> _highlight(String text, List<String> terms) {
    if (terms.isEmpty) return [TextSpan(text: text)];
    final pattern = terms.map(RegExp.escape).join('|');
    final parts = text.split(RegExp('($pattern)', caseSensitive: false));
    final lowered = terms.map((t) => t.toLowerCase()).toSet();
    return [
      for (final part in parts)
        if (part.isNotEmpty)
          lowered.contains(part.toLowerCase())
              ? TextSpan(
                  text: part,
                  style: TextStyle(
                    backgroundColor: const Color(0x4D7ED957),
                    color: const Color(0xFF0F172A),
                  ),
                )
              : TextSpan(text: part),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final response = _response;
    final mode = response?.mode ?? 'recent';
    final total = response?.total ?? 0;

    return DoctorPage(
      title: 'Clinical Memory'.tr,
      caption: 'Search your past cases in plain language'.tr,
      backTo: '/doctor/more',
      body: RefreshIndicator(
        onRefresh: () => runSearch(_submitted),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            _hero(total, mode),
            const SizedBox(height: 14),
            _searchCard(),
            const SizedBox(height: 14),
            if (!_loading && response != null) ...[
              _resultsHeader(response),
              const SizedBox(height: 10),
            ],
            _results(response),
          ],
        ),
      ),
    );
  }

  // ------------------------------------------------------------- header

  Widget _hero(int total, String mode) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: _blue, borderRadius: BorderRadius.circular(20)),
      clipBehavior: Clip.antiAlias,
      child: Stack(children: [
        Positioned(
          top: -60,
          right: -50,
          child: Container(
            width: 150,
            height: 150,
            decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.1)),
          ),
        ),
        Positioned(
          bottom: -70,
          left: -30,
          child: Container(
            width: 150,
            height: 150,
            decoration: BoxDecoration(shape: BoxShape.circle, color: const Color(0xFF7ED957).withValues(alpha: 0.25)),
          ),
        ),
        Row(children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
            ),
            child: const Icon(LucideIcons.brain, size: 22, color: Colors.white),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Wrap(
              alignment: WrapAlignment.end,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 8,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                  ),
                  child: Column(children: [
                    Text('$total',
                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Colors.white, height: 1)),
                    const SizedBox(height: 2),
                    Text(
                      (mode == 'recent' ? 'Recent cases' : 'Matches').tr.toUpperCase(),
                      style: TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8,
                        color: Colors.white.withValues(alpha: 0.75),
                      ),
                    ),
                  ]),
                ),
                GestureDetector(
                  onTap: _searching ? null : () => runSearch(_submitted),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(LucideIcons.refreshCw, size: 15, color: Colors.white),
                      const SizedBox(width: 6),
                      Text('Refresh'.tr,
                          style: const TextStyle(
                              fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white)),
                    ]),
                  ),
                ),
              ],
            ),
          ),
        ]),
      ]),
    );
  }

  // ------------------------------------------------------------- search

  Widget _searchCard() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Stack(children: [
          TextField(
            key: const Key('memory-query'),
            controller: _query,
            maxLength: 300,
            textInputAction: TextInputAction.search,
            onSubmitted: (v) => runSearch(v.trim()),
            decoration: portalInput(
              'Describe the case — e.g. "young patient with chest pain and troponin rise"'.tr,
            ).copyWith(
              counterText: '',
              prefixIcon: const Padding(
                padding: EdgeInsets.only(left: 12, right: 8, top: 13),
                child: Icon(LucideIcons.search, size: 17, color: Color(0xFF94A3B8)),
              ),
              contentPadding: const EdgeInsets.only(left: 40, right: 118, top: 15, bottom: 15),
            ),
          ),
          Positioned(
            right: 8,
            top: 8,
            bottom: 8,
            child: GestureDetector(
              key: const Key('memory-search'),
              onTap: _searching ? null : () => runSearch(_query.text.trim()),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: _searching ? _blue.withValues(alpha: 0.6) : _blue,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [BoxShadow(color: _blue.withValues(alpha: 0.25), blurRadius: 8)],
                ),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  if (_searching)
                    const SizedBox(
                        width: 13, height: 13, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  else
                    const Icon(LucideIcons.sparkles, size: 13, color: Colors.white),
                  const SizedBox(width: 6),
                  Text('Search'.tr,
                      style: const TextStyle(
                          fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white)),
                ]),
              ),
            ),
          ),
        ]),
        const SizedBox(height: 10),
        SizedBox(
          height: 30,
          child: ListView(scrollDirection: Axis.horizontal, children: [
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Center(
                child: Text('TRY'.tr.toUpperCase(),
                    style: const TextStyle(
                        fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF94A3B8))),
              ),
            ),
            for (final ex in _examples)
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: GestureDetector(
                  onTap: () {
                    setState(() => _query.text = ex);
                    runSearch(ex);
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                    decoration: BoxDecoration(
                      color: const Color(0x1A7ED957),
                      borderRadius: BorderRadius.circular(99),
                      border: Border.all(color: const Color(0x4D7ED957)),
                    ),
                    child: Text(ex,
                        style: const TextStyle(
                            fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.5, color: Color(0xFF4E9E2F))),
                  ),
                ),
              ),
          ]),
        ),
      ]),
    );
  }

  // ------------------------------------------------------------ results

  Widget _resultsHeader(CaseSearchResponse response) {
    final title = response.mode == 'recent'
        ? 'Your recent case history'.tr
        : '{n} matches for “{q}”'.trf({'n': '${response.results.length}', 'q': _submitted});

    return Row(children: [
      Flexible(
        child: Text(title,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
                fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF64748B))),
      ),
      const SizedBox(width: 10),
      const Expanded(child: SizedBox(height: 1, child: ColoredBox(color: Color(0xFFF1F5F9)))),
      if (response.terms.isNotEmpty) ...[
        const SizedBox(width: 10),
        Flexible(
          child: Text(
            '${'Terms'.tr}: ${response.terms.join(', ')}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
          ),
        ),
      ],
    ]);
  }

  Widget _results(CaseSearchResponse? response) {
    if (_loading || _searching || response == null) {
      return Column(children: [
        for (var i = 0; i < 3; i++) ...[
          Container(
            height: 118,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: PortalColors.line),
            ),
          ),
          const SizedBox(height: 12),
        ],
      ]);
    }
    if (response.results.isEmpty) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(color: _blue.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(16)),
            child: const Icon(LucideIcons.brain, size: 26, color: Color(0xFF1A8FD4)),
          ),
          const SizedBox(height: 14),
          Text('Nothing matched'.tr.toUpperCase(),
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF334155))),
          const SizedBox(height: 7),
          Text(
            'Try fewer words, a diagnosis name, a medicine, or a symptom — e.g. "dengue", "metformin", "chest pain".'.tr,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8), height: 1.45),
          ),
        ]),
      );
    }
    return Column(children: [
      for (final r in response.results) ...[_resultCard(r), const SizedBox(height: 12)],
    ]);
  }

  (IconData icon, String label, Color fg, Color bg, Color border) _kindMeta(String kind) => switch (kind) {
        'chat' => (
            LucideIcons.messageSquare,
            'Chat',
            const Color(0xFF1A8FD4),
            const Color(0x1A38B6FF),
            const Color(0x3338B6FF),
          ),
        'answer' => (
            LucideIcons.circleHelp,
            'Answer',
            const Color(0xFFD97706),
            const Color(0xFFFFFBEB),
            const Color(0xFFFDE68A),
          ),
        _ => (
            LucideIcons.stethoscope,
            'Encounter',
            const Color(0xFF4E9E2F),
            const Color(0x267ED957),
            const Color(0x4D7ED957),
          ),
      };

  Widget _resultCard(CaseSearchResult r) {
    final (icon, label, fg, bg, border) = _kindMeta(r.kind);
    return GestureDetector(
      onTap: () => openResult(r),
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE2E8F0)),
          boxShadow: const [BoxShadow(color: Color(0xFFF1F5F9), blurRadius: 6, offset: Offset(0, 2))],
        ),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: bg,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: border),
            ),
            child: Icon(icon, size: 18, color: fg),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Wrap(spacing: 6, runSpacing: 6, crossAxisAlignment: WrapCrossAlignment.center, children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                  decoration: BoxDecoration(
                    color: bg,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(color: border),
                  ),
                  child: Text(label.tr.toUpperCase(),
                      style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: fg)),
                ),
                if (r.patientName.isNotEmpty)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(LucideIcons.user, size: 9, color: Color(0xFF64748B)),
                      const SizedBox(width: 3),
                      Text(r.patientName,
                          style: const TextStyle(
                              fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 0.5, color: Color(0xFF64748B))),
                    ]),
                  ),
                if (r.date != null)
                  Padding(
                    padding: const EdgeInsets.only(left: 4),
                    child: Text(fmtDate(r.date),
                        style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
                  ),
              ]),
              const SizedBox(height: 7),
              Text.rich(
                TextSpan(children: _highlight(r.title, r.matchedTerms)),
                style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, height: 1.3, color: Color(0xFF1E293B)),
              ),
              if (r.snippet.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text.rich(
                  TextSpan(children: _highlight(r.snippet, r.matchedTerms)),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, height: 1.4, color: Color(0xFF64748B)),
                ),
              ],
            ]),
          ),
          const SizedBox(width: 6),
          const Icon(LucideIcons.chevronRight, size: 16, color: Color(0xFFCBD5E1)),
        ]),
      ),
    );
  }
}
