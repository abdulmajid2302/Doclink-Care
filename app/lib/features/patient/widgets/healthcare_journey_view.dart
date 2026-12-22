import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/app_dates.dart';
import '../data/patient_repository.dart';

/// Healthcare Journey — one chronological story of the patient's care:
/// appointments, records and doctor chats in a single timeline, plus the
/// open items that still need the patient's attention.
///
/// Flutter twin of the web's `HealthcareJourneyTab`. [onAction] receives
/// `appointments` | `chat` | `passport-sharing` | `doctors` so the shell
/// can jump to the right view.
class HealthcareJourneyView extends ConsumerStatefulWidget {
  const HealthcareJourneyView({
    super.key,
    required this.isDarkMode,
    required this.onAction,
  });

  final bool isDarkMode;
  final void Function(String action) onAction;

  @override
  ConsumerState<HealthcareJourneyView> createState() =>
      _HealthcareJourneyViewState();
}

class _HealthcareJourneyViewState extends ConsumerState<HealthcareJourneyView> {
  List<Map<String, dynamic>> _timeline = const [];
  List<Map<String, dynamic>> _openItems = const [];
  Map<String, dynamic> _stats = const {};
  bool _loading = true;
  bool _refreshing = false;
  final Set<String> _doneIds = <String>{};

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch({bool quiet = false}) async {
    if (quiet) {
      setState(() => _refreshing = true);
    } else {
      setState(() => _loading = true);
    }
    try {
      final data = await ref.read(patientRepositoryProvider).fetchJourney();
      if (!mounted) return;
      setState(() {
        _timeline = _mapList(data['timeline']);
        _openItems = _mapList(data['openItems']);
        _stats = data['stats'] is Map
            ? Map<String, dynamic>.from(data['stats'] as Map)
            : const {};
        _loading = false;
        _refreshing = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _refreshing = false;
      });
      Fluttertoast.showToast(
        msg: e.message.isEmpty
            ? 'Could not load your healthcare journey.'.tr
            : e.message,
      );
    }
  }

  List<Map<String, dynamic>> _mapList(Object? value) {
    if (value is! List) return const [];
    return value
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  // -------------------------------------------------------- open actions

  ({IconData icon, String tone, String action}) _openMeta(String type) =>
      switch (type) {
        'upcoming_appointment' => (
            icon: LucideIcons.calendar,
            tone: 'blue',
            action: 'appointments'
          ),
        'feedback_due' => (
            icon: LucideIcons.star,
            tone: 'green',
            action: 'appointments'
          ),
        'unread_reply' => (
            icon: LucideIcons.messageCircle,
            tone: 'blue',
            action: 'chat'
          ),
        'access_request' => (
            icon: LucideIcons.shieldCheck,
            tone: 'green',
            action: 'passport-sharing'
          ),
        _ => (
            icon: LucideIcons.clock,
            tone: 'amber',
            action: 'appointments'
          ),
      };

  void _actOn(Map<String, dynamic> item) {
    final refId = item['refId']?.toString() ?? '';
    final meta = _openMeta(item['type']?.toString() ?? '');
    setState(() => _doneIds.add(refId));
    widget.onAction(meta.action);
  }

  // ---------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final isDark = widget.isDarkMode;
    final openItems =
        _openItems.where((i) => !_doneIds.contains(i['refId']?.toString())).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _header(context, isDark),
        const SizedBox(height: 20),
        _statsGrid(context, isDark, openItems.length),
        const SizedBox(height: 20),
        _attention(isDark, openItems),
        const SizedBox(height: 20),
        _timelineSection(isDark),
      ],
    );
  }

  // ---------------------------------------------------------------- header

  Widget _header(BuildContext context, bool isDark) {
    final narrow = MediaQuery.sizeOf(context).width < 640;
    final pad = narrow ? 20.4 : 27.2;

    final iconBox = Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
      ),
      child: const Icon(LucideIcons.route, size: 24, color: Colors.white),
    );

    final titleBlock = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Healthcare Journey'.tr.toUpperCase(),
          style: TextStyle(
            fontSize: narrow ? 17 : 20.4,
            fontWeight: FontWeight.w900,
            letterSpacing: -0.4,
            height: 1,
            color: Colors.white,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          'Every visit, record and reply — one story'.tr.toUpperCase(),
          style: TextStyle(
            fontSize: 8.5,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.5,
            color: Colors.white.withValues(alpha: 0.7),
          ),
        ),
      ],
    );

    final right = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${_timeline.length}',
                style: const TextStyle(
                  fontSize: 15.3,
                  fontWeight: FontWeight.w900,
                  height: 1,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                'Events'.tr.toUpperCase(),
                style: TextStyle(
                  fontSize: 6.8,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1,
                  color: Colors.white.withValues(alpha: 0.7),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 8),
        OutlinedButton.icon(
          onPressed: _refreshing ? null : () => _fetch(quiet: true),
          style: OutlinedButton.styleFrom(
            foregroundColor: Colors.white,
            disabledForegroundColor: Colors.white.withValues(alpha: 0.6),
            side: BorderSide(color: Colors.white.withValues(alpha: 0.25)),
            backgroundColor: Colors.white.withValues(alpha: 0.15),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
            shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12)),
          ),
          icon: const Icon(LucideIcons.refreshCw, size: 14),
          label: Text(
            'Refresh'.tr.toUpperCase(),
            style: const TextStyle(
              fontSize: 8.5,
              fontWeight: FontWeight.w900,
              letterSpacing: 1,
            ),
          ),
        ),
      ],
    );

    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: Container(
        width: double.infinity,
        decoration: const BoxDecoration(color: Color(0xFF4E9E2F)),
        child: Stack(
          clipBehavior: Clip.antiAlias,
          children: [
            Positioned(
              top: -64,
              right: -64,
              child: _blob(224, Colors.white.withValues(alpha: 0.1)),
            ),
            Positioned(
              bottom: -80,
              left: -40,
              child: _blob(224, AppColors.secondary.withValues(alpha: 0.3)),
            ),
            Padding(
              padding: EdgeInsets.all(pad),
              child: narrow
                  ? Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            iconBox,
                            const SizedBox(width: 16),
                            Expanded(child: titleBlock),
                          ],
                        ),
                        const SizedBox(height: 16),
                        right,
                      ],
                    )
                  : Row(
                      children: [
                        iconBox,
                        const SizedBox(width: 16),
                        Expanded(child: titleBlock),
                        right,
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _blob(double size, Color color) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(color: color, shape: BoxShape.circle),
      );

  // ---------------------------------------------------------------- stats

  ({Color bg, Color fg, Color border}) _tone(String tone) => switch (tone) {
        'blue' => (
            bg: AppColors.primary.withValues(alpha: 0.1),
            fg: const Color(0xFF1A8FD4),
            border: AppColors.primary.withValues(alpha: 0.2),
          ),
        'green' => (
            bg: AppColors.secondary.withValues(alpha: 0.15),
            fg: const Color(0xFF4E9E2F),
            border: AppColors.secondary.withValues(alpha: 0.3),
          ),
        _ => (
            bg: const Color(0xFFFFFBEB),
            fg: AppColors.elite,
            border: const Color(0xFFFDE68A),
          ),
      };

  Widget _statsGrid(BuildContext context, bool isDark, int openCount) {
    final appointments = _stats['appointments'];
    final apptTotal = appointments is Map && appointments['total'] is num
        ? (appointments['total'] as num).toInt()
        : 0;
    final apptDone = appointments is Map && appointments['completed'] is num
        ? (appointments['completed'] as num).toInt()
        : 0;

    final cards = <_StatCard>[
      _StatCard('Records', _num(_stats['records']), null,
          LucideIcons.fileText, 'blue'),
      _StatCard(
        'Appointments',
        apptTotal,
        apptDone > 0 ? '$apptDone ${'completed'.tr}' : null,
        LucideIcons.calendar,
        'green',
      ),
      _StatCard('Active shares', _num(_stats['activeShares']), null,
          LucideIcons.shieldCheck, 'green'),
      _StatCard(
          'Open actions', openCount, null, LucideIcons.alertCircle, 'amber'),
    ];

    final fourCols = MediaQuery.sizeOf(context).width >= 1024;
    final cols = fourCols ? 4 : 2;

    return LayoutBuilder(
      builder: (context, c) {
        final w = (c.maxWidth - (cols - 1) * 12) / cols;
        return Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            for (final card in cards)
              SizedBox(width: w, child: _statCardView(card, isDark)),
          ],
        );
      },
    );
  }

  int _num(Object? v) => v is num ? v.toInt() : 0;

  Widget _statCardView(_StatCard card, bool isDark) {
    final tone = _tone(card.tone);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border:
            Border.all(color: isDark ? AppColors.borderDark : AppColors.slate200),
        boxShadow: const [BoxShadow(color: Color(0x0A000000), blurRadius: 10)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: tone.bg,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: tone.border),
                ),
                child: Icon(card.icon, size: 18, color: tone.fg),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${card.value}',
                      style: TextStyle(
                        fontSize: 15.3,
                        fontWeight: FontWeight.w900,
                        height: 1,
                        color: isDark ? Colors.white : AppColors.slate800,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      card.label.tr.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 6.8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1,
                        color: AppColors.slate400,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (card.sub != null) ...[
            const SizedBox(height: 8),
            Text(
              card.sub!,
              style: const TextStyle(
                fontSize: 8.5,
                fontWeight: FontWeight.w700,
                color: Color(0xFF4E9E2F),
              ),
            ),
          ],
        ],
      ),
    );
  }

  // ------------------------------------------------------- needs attention

  Widget _attention(bool isDark, List<Map<String, dynamic>> openItems) {
    final border = isDark ? AppColors.borderDark : AppColors.slate200;

    if (_loading) {
      return Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: border),
        ),
        child: Column(
          children: [
            for (var i = 0; i < 2; i++)
              Container(
                height: 64,
                margin: i > 0 ? const EdgeInsets.only(top: 12) : null,
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800 : AppColors.slate50,
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
          ],
        ),
      );
    }

    if (openItems.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.secondary.withValues(alpha: 0.5)),
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: AppColors.secondary.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(LucideIcons.checkCircle2,
                  size: 20, color: Color(0xFF4E9E2F)),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'All caught up'.tr.toUpperCase(),
                    style: TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.2,
                      color: isDark ? Colors.white : AppColors.slate700,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'No pending appointments, access requests or unread replies.'
                        .tr,
                    style: const TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w700,
                      color: AppColors.slate400,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: border),
        boxShadow: const [BoxShadow(color: Color(0x0A000000), blurRadius: 12)],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 14),
            decoration: BoxDecoration(
              color: const Color(0xFFFEF3C7).withValues(alpha: 0.6),
              border: Border(
                bottom: BorderSide(
                    color: isDark ? AppColors.borderDark : AppColors.slate100),
              ),
            ),
            child: Row(
              children: [
                const Icon(LucideIcons.inbox,
                    size: 16, color: AppColors.elite),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Needs your attention'.tr.toUpperCase(),
                    style: TextStyle(
                      fontSize: 8.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.3,
                      color: isDark
                          ? AppColors.slate300
                          : AppColors.slate600,
                    ),
                  ),
                ),
                Container(
                  constraints:
                      const BoxConstraints(minWidth: 20, minHeight: 20),
                  padding: const EdgeInsets.symmetric(horizontal: 6),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: const Color(0xFFFBBF24),
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    '${openItems.length}',
                    style: const TextStyle(
                      fontSize: 7.65,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ),
          for (var i = 0; i < openItems.length; i++)
            _attentionRow(openItems[i], isDark, divider: i > 0),
        ],
      ),
    );
  }

  Widget _attentionRow(Map<String, dynamic> item, bool isDark,
      {required bool divider}) {
    final meta = _openMeta(item['type']?.toString() ?? '');
    final tone = _tone(meta.tone);
    final amber = meta.tone == 'amber';

    return Column(
      children: [
        if (divider)
          Container(
            height: 1,
            color: isDark ? AppColors.borderDark : AppColors.slate100,
          ),
        Padding(
          padding: const EdgeInsets.all(17),
          child: LayoutBuilder(
            builder: (context, c) {
              final head = Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: tone.bg,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: tone.border),
                    ),
                    child: Icon(meta.icon, size: 18, color: tone.fg),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item['title']?.toString() ?? '',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w900,
                            color:
                                isDark ? Colors.white : AppColors.slate800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          item['detail']?.toString() ?? '',
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            height: 1.35,
                            color: AppColors.slate500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              );

              final openBtn = InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () => _actOn(item),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  decoration: BoxDecoration(
                    color: amber ? const Color(0xFFFBBF24) : AppColors.primary,
                    borderRadius: BorderRadius.circular(12),
                    boxShadow: [
                      BoxShadow(
                        color: (amber
                                ? const Color(0xFFFBBF24)
                                : AppColors.primary)
                            .withValues(alpha: 0.25),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'Open'.tr.toUpperCase(),
                        style: const TextStyle(
                          fontSize: 7.65,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Icon(LucideIcons.chevronRight,
                          size: 14, color: Colors.white),
                    ],
                  ),
                ),
              );

              if (c.maxWidth >= 640) {
                return Row(
                  children: [
                    head,
                    const SizedBox(width: 16),
                    openBtn,
                  ],
                );
              }
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  head,
                  const SizedBox(height: 12),
                  Align(alignment: Alignment.centerLeft, child: openBtn),
                ],
              );
            },
          ),
        ),
      ],
    );
  }

  // -------------------------------------------------------------- timeline

  Widget _timelineSection(bool isDark) {
    final border = isDark ? AppColors.borderDark : AppColors.slate200;

    // Group the timeline by day so it reads like a journal.
    final groups = <_DayGroup>[];
    for (final item in _timeline) {
      final d = tryParseDate(item['date']);
      final DateTime? key =
          d == null ? null : DateTime(d.year, d.month, d.day);
      if (groups.isEmpty || groups.last.key != key) {
        groups.add(_DayGroup(key, item['date'], []));
      }
      groups.last.items.add(item);
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: border),
        boxShadow: const [BoxShadow(color: Color(0x0A000000), blurRadius: 12)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(LucideIcons.sparkles,
                  size: 16, color: Color(0xFF4E9E2F)),
              const SizedBox(width: 8),
              Text(
                'Your story so far'.tr.toUpperCase(),
                style: TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.3,
                  color: isDark ? AppColors.slate300 : AppColors.slate600,
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          if (_loading)
            Column(
              children: [
                for (var i = 0; i < 4; i++)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 20),
                    child: Row(
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: isDark
                                ? AppColors.slate800
                                : AppColors.slate100,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Container(
                            height: 64,
                            decoration: BoxDecoration(
                              color: isDark
                                  ? AppColors.slate800
                                  : AppColors.slate50,
                              borderRadius: BorderRadius.circular(16),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            )
          else if (groups.isEmpty)
            _emptyTimeline(isDark)
          else
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (var g = 0; g < groups.length; g++) ...[
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Row(
                      children: [
                        Text(
                          fmtDayLabel(groups[g].date).toUpperCase(),
                          style: const TextStyle(
                            fontSize: 7.65,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.4,
                            color: AppColors.slate400,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Container(
                            height: 1,
                            color: isDark
                                ? AppColors.borderDark
                                : AppColors.slate100,
                          ),
                        ),
                      ],
                    ),
                  ),
                  for (var i = 0; i < groups[g].items.length; i++)
                    _timelineItem(
                      groups[g].items[i],
                      isDark,
                      isLast: i == groups[g].items.length - 1,
                    ),
                  if (g != groups.length - 1)
                    const SizedBox(height: 24),
                ],
              ],
            ),
        ],
      ),
    );
  }

  Widget _emptyTimeline(bool isDark) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 24),
      child: Center(
        child: Column(
          children: [
            const Icon(LucideIcons.route, size: 32, color: AppColors.slate300),
            const SizedBox(height: 12),
            Text(
              'Your journey starts here'.tr.toUpperCase(),
              style: TextStyle(
                fontSize: 10.2,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.2,
                color: isDark ? AppColors.slate300 : AppColors.slate500,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Book a consultation or add a record to your passport — it will appear on this timeline.'
                  .tr,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 10.2,
                fontWeight: FontWeight.w700,
                color: AppColors.slate400,
              ),
            ),
            const SizedBox(height: 20),
            ElevatedButton.icon(
              onPressed: () => widget.onAction('doctors'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                padding:
                    const EdgeInsets.symmetric(horizontal: 24, vertical: 13),
                elevation: 0,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12)),
              ),
              icon: const Icon(LucideIcons.chevronRight, size: 16),
              label: Text(
                'Find a doctor'.tr.toUpperCase(),
                style: const TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _timelineItem(Map<String, dynamic> item, bool isDark,
      {required bool isLast}) {
    final kind = item['kind']?.toString() ?? 'chat';
    final IconData icon;
    final Color iconColor;
    final Color dotColor;
    Color? chipBg;
    Color? chipBorder;
    Color? chipText;
    String? chipLabel;

    if (kind == 'appointment') {
      icon = LucideIcons.calendar;
      iconColor = const Color(0xFF1A8FD4);
      final status = item['status']?.toString() ?? '';
      switch (status) {
        case 'pending':
          dotColor = const Color(0xFFFBBF24);
          chipBg = const Color(0xFFFFFBEB);
          chipBorder = const Color(0xFFFDE68A);
          chipText = const Color(0xFFD97706);
          chipLabel = 'Pending';
        case 'confirmed':
          dotColor = AppColors.primary;
          chipBg = AppColors.primary.withValues(alpha: 0.1);
          chipBorder = AppColors.primary.withValues(alpha: 0.3);
          chipText = const Color(0xFF1A8FD4);
          chipLabel = 'Confirmed';
        case 'completed':
          dotColor = AppColors.secondary;
          chipBg = AppColors.secondary.withValues(alpha: 0.15);
          chipBorder = AppColors.secondary.withValues(alpha: 0.4);
          chipText = const Color(0xFF4E9E2F);
          chipLabel = 'Completed';
        case 'cancelled':
          dotColor = const Color(0xFFF87171);
          chipBg = const Color(0xFFFEF2F2);
          chipBorder = const Color(0xFFFECACA);
          chipText = AppColors.error;
          chipLabel = 'Cancelled';
        default:
          dotColor = AppColors.slate400;
      }
    } else if (kind == 'record') {
      icon = LucideIcons.fileText;
      iconColor = const Color(0xFF4E9E2F);
      dotColor = AppColors.secondary;
    } else {
      icon = LucideIcons.messageCircle;
      iconColor = AppColors.slate500;
      dotColor = AppColors.slate400;
    }

    final meta = item['meta'] is Map
        ? Map<String, dynamic>.from(item['meta'] as Map)
        : <String, dynamic>{};

    final kindLabel =
        kind == 'appointment' ? 'Visit' : (kind == 'record' ? 'Record' : 'Chat');

    final card = Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border:
            Border.all(color: isDark ? AppColors.borderDark : AppColors.slate200),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      kindLabel.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 6.8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1,
                        color: AppColors.slate400,
                      ),
                    ),
                    if (chipLabel != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: chipBg,
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(color: chipBorder!),
                        ),
                        child: Text(
                          chipLabel.tr.toUpperCase(),
                          style: TextStyle(
                            fontSize: 6.8,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.8,
                            color: chipText,
                          ),
                        ),
                      ),
                    if (kind == 'record' &&
                        meta['type'] != null &&
                        meta['type'].toString().isNotEmpty)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.secondary.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(
                              color:
                                  AppColors.secondary.withValues(alpha: 0.3)),
                        ),
                        child: Text(
                          meta['type'].toString().toUpperCase(),
                          style: const TextStyle(
                            fontSize: 6.8,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.8,
                            color: Color(0xFF4E9E2F),
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  item['title']?.toString() ?? '',
                  style: TextStyle(
                    fontSize: 11.9,
                    fontWeight: FontWeight.w900,
                    height: 1.3,
                    color: isDark ? Colors.white : AppColors.slate800,
                  ),
                ),
                if (meta['preview'] != null &&
                    meta['preview'].toString().isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    meta['preview'].toString(),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w700,
                      color: AppColors.slate400,
                    ),
                  ),
                ] else if ((meta['source'] != null &&
                        meta['source'].toString().isNotEmpty) ||
                    (meta['clinicName'] != null &&
                        meta['clinicName'].toString().isNotEmpty)) ...[
                  const SizedBox(height: 4),
                  Text(
                    (meta['source'] ?? meta['clinicName']).toString(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 9.35,
                      fontWeight: FontWeight.w700,
                      color: AppColors.slate400,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 12),
          Text(
            fmtDate(item['date']).toUpperCase(),
            style: const TextStyle(
              fontSize: 8.5,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.9,
              color: AppColors.slate400,
            ),
          ),
        ],
      ),
    );

    return Stack(
      children: [
        if (!isLast)
          Positioned(
            left: 19,
            top: 44,
            bottom: 0,
            child: Container(
              width: 1,
              color: isDark ? AppColors.borderDark : AppColors.slate200,
            ),
          ),
        Padding(
          padding: const EdgeInsets.only(bottom: 24),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 40,
                height: 40,
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: chipBg ??
                            (isDark ? AppColors.slate800 : Colors.white),
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: chipBorder ??
                              (isDark
                                  ? AppColors.borderDark
                                  : AppColors.slate200),
                          width: 2,
                        ),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x14000000),
                            blurRadius: 4,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Icon(icon, size: 16, color: iconColor),
                    ),
                    Positioned(
                      top: -2,
                      right: -2,
                      child: Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                          color: dotColor,
                          shape: BoxShape.circle,
                          border:
                              Border.all(color: Colors.white, width: 2),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 16),
              Expanded(child: card),
            ],
          ),
        ),
      ],
    );
  }
}

class _StatCard {
  const _StatCard(this.label, this.value, this.sub, this.icon, this.tone);

  final String label;
  final int value;
  final String? sub;
  final IconData icon;
  final String tone;
}

class _DayGroup {
  _DayGroup(this.key, this.date, this.items);

  final DateTime? key;
  final Object? date;
  final List<Map<String, dynamic>> items;
}
