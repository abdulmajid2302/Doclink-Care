import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../../core/auth/session.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../../../shared/widgets/health_guardian.dart';
import '../data/patient_repository.dart';
import 'health_passport_card.dart';
import 'passport_audit_body.dart';
import 'passport_records_body.dart';
import 'passport_sharing_body.dart';

/// Medical Data Passport — the patient's personal medical data passport:
/// upload & structure records, control who can access them, audit every
/// access.
///
/// Flutter twin of the web's `MedicalPassportTab`: the blue header with
/// the record/shared stats and the four sub-tabs (My Health, My Records,
/// Sharing, Access Log). My Health keeps the classic passport document;
/// the other three live in their own bodies.
class HealthPassportView extends ConsumerStatefulWidget {
  const HealthPassportView({
    super.key,
    this.isDarkMode = false,
    this.initialTab = 'health',
    required this.onEditBasics,
  });

  final bool isDarkMode;

  /// Which sub-tab to open on — the healthcare journey jumps straight to
  /// `sharing`.
  final String initialTab;

  /// Opens the Health Passport basics questionnaire as its own page. The
  /// dashboard owns that navigation, exactly like the web's `#basics`.
  final VoidCallback onEditBasics;

  @override
  ConsumerState<HealthPassportView> createState() => _HealthPassportViewState();
}

class _HealthPassportViewState extends ConsumerState<HealthPassportView> {
  static const List<String> _tabs = ['health', 'records', 'sharing', 'audit'];

  late String _tab;
  int _recordsTotal = 0;
  int _shared = 0;
  int _pending = 0;

  final _recordsKey = GlobalKey<PassportRecordsBodyState>();

  @override
  void initState() {
    super.initState();
    _tab = _tabs.contains(widget.initialTab) ? widget.initialTab : 'health';
    _loadHeaderStats();
  }

  /// The header shows the record count and the number of active shares
  /// whichever tab is open — same two requests the web's parent makes.
  Future<void> _loadHeaderStats() async {
    final repo = ref.read(patientRepositoryProvider);
    try {
      final data = await repo.fetchRecords();
      final stats = data['stats'];
      if (!mounted) return;
      setState(() {
        _recordsTotal = stats is Map && stats['total'] is num
            ? (stats['total'] as num).toInt()
            : 0;
      });
    } on ApiException catch (_) {
      // The header simply keeps 0 until a tab body reports its own count.
    }
    try {
      final data = await repo.fetchAccessRequests();
      final counts = data['counts'];
      if (!mounted) return;
      setState(() {
        _pending = counts is Map && counts['pending'] is num
            ? (counts['pending'] as num).toInt()
            : 0;
        _shared = counts is Map && counts['approved'] is num
            ? (counts['approved'] as num).toInt()
            : 0;
      });
    } on ApiException catch (_) {
      // Same: the badge stays at 0.
    }
  }

  void _chooseTab(String key) {
    if (_tab == key) return;
    setState(() => _tab = key);
  }

  void _openUpload() {
    setState(() => _tab = 'records');
    // The records body only exists after this frame's build.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _recordsKey.currentState?.openUpload();
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = widget.isDarkMode;
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(18, 22, 18, 40),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 940),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _header(context, isDark),
              const SizedBox(height: 20),
              _tabBar(isDark),
              const SizedBox(height: 20),
              _body(isDark),
            ],
          ),
        ),
      ),
    );
  }

  // ------------------------------------------------------------ guide strip

  /// Doc, the passport guide, with a speech bubble that explains the tab the
  /// patient is on and nudges them towards a finished passport.
  (GuardianMood, String) _guideFor() {
    final completed =
        ref.read(sessionProvider).user['basicsCompleted'] == true;

    // Milestone: everything filled in and at least one record filed.
    if (completed && _recordsTotal > 0) {
      return (GuardianMood.cheer, 'Your passport is complete — nice work!');
    }
    switch (_tab) {
      case 'records':
        return (
          _recordsTotal > 0 ? GuardianMood.wave : GuardianMood.heart,
          "Add a report and I'll keep it organized for you.",
        );
      case 'sharing':
        return (
          GuardianMood.wave,
          'You decide who sees your records — approve or revoke any time.',
        );
      case 'audit':
        return (
          GuardianMood.think,
          'Every time a doctor opens your passport, I write it down here.',
        );
      default:
        return completed
            ? (GuardianMood.wave,
                'Your health card — your doctor reads it at every visit.')
            : (GuardianMood.think,
                "Let's fill in your basics — it takes about a minute.");
    }
  }

  /// [hero] drops the light panel behind Doc and stands him straight on the
  /// blue page header at full size — that is where he lives on the web.
  Widget _guideStrip(bool isDark, {bool hero = false}) {
    final (mood, message) = _guideFor();
    final bubble = hero || !isDark ? Colors.white : const Color(0xFF16233A);
    // The tail always sits on the edge that faces Doc, whichever way the
    // row is laid out.
    final pointsLeft =
        Directionality.maybeOf(context) != TextDirection.rtl;
    final narrow = MediaQuery.sizeOf(context).width < 640;

    final row = Row(
      crossAxisAlignment:
          hero ? CrossAxisAlignment.center : CrossAxisAlignment.start,
      children: [
        HealthGuardian(mood: mood, size: hero ? (narrow ? 100.0 : 152.0) : 62),
        const SizedBox(width: 10),
        Expanded(
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              // `max-w-xl` on the web — the bubble never runs the full width.
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 576),
                child: Padding(
                  padding: const EdgeInsetsDirectional.only(start: 9),
                  child: Container(
                    padding: const EdgeInsets.fromLTRB(14, 10, 14, 11),
                    decoration: BoxDecoration(
                      color: bubble,
                      borderRadius: BorderRadius.circular(14),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF0B192C)
                              .withValues(alpha: 0.07),
                          blurRadius: 10,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Hi, I\'m Doc — your passport guide'.tr,
                          style: TextStyle(
                            fontSize: 8.6,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.3,
                            height: 1.2,
                            color: AppColors.primary,
                          ),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          message.tr,
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            height: 1.45,
                            color: isDark
                                ? const Color(0xFFCBD5E1)
                                : const Color(0xFF334155),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              PositionedDirectional(
                start: 0,
                top: 15,
                child: CustomPaint(
                  size: const Size(11, 16),
                  painter: _TailPainter(bubble, pointsLeft: pointsLeft),
                ),
              ),
            ],
          ),
        ),
      ],
    );

    if (hero) {
      // Doc on the blue page header — no panel behind him, just the bubble.
      return Padding(
        padding: const EdgeInsets.only(top: 18),
        child: row,
      );
    }

    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(14, 13, 16, 13),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: AlignmentDirectional.centerStart,
          end: AlignmentDirectional.centerEnd,
          colors: [Color(0xFFF1F8FF), Color(0xFFF1FFF2)],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
      ),
      child: row,
    );
  }

  // ---------------------------------------------------------------- header

  Widget _header(BuildContext context, bool isDark) {
    final narrow = MediaQuery.sizeOf(context).width < 640;
    final pad = narrow ? 20.4 : 27.2;

    Widget stat(String value, String label) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                value,
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w900,
                  height: 1,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                label.tr.toUpperCase(),
                style: TextStyle(
                  fontSize: 7.65,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1,
                  color: Colors.white.withValues(alpha: 0.7),
                ),
              ),
            ],
          ),
        );

    final titleBlock = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Medical Data Passport'.tr.toUpperCase(),
          style: TextStyle(
            fontSize: narrow ? 22 : 27.2,
            fontWeight: FontWeight.w900,
            letterSpacing: -0.5,
            height: 1,
            color: Colors.white,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          'Your health history — controlled by you'.tr.toUpperCase(),
          style: TextStyle(
            fontSize: 9.4,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.5,
            color: Colors.white.withValues(alpha: 0.7),
          ),
        ),
      ],
    );

    final iconBox = Container(
      width: 56,
      height: 56,
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
      ),
      child: const Icon(LucideIcons.heartPulse, size: 28, color: Colors.white),
    );

    final stats = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        stat('$_recordsTotal', 'Records'),
        const SizedBox(width: 8),
        stat('$_shared', 'Shared'),
        const SizedBox(width: 8),
        ElevatedButton.icon(
          onPressed: _openUpload,
          style: ElevatedButton.styleFrom(
            backgroundColor: AppColors.secondary,
            foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
            elevation: 0,
            shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12)),
          ),
          icon: const Icon(LucideIcons.plus, size: 16),
          label: Text(
            'Add Record'.tr.toUpperCase(),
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
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF38B6FF), Color(0xFF2EA9EF), Color(0xFF1A8FD4)],
          ),
          // Hairline inset ring — keeps the hero edge crisp on the white page.
          border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
        ),
        child: Stack(
          clipBehavior: Clip.antiAlias,
          children: [
            // Decorative blobs — web `blur-2xl` circles.
            Positioned(
              top: -64,
              right: -64,
              child: _blob(224, Colors.white.withValues(alpha: 0.1)),
            ),
            Positioned(
              bottom: -80,
              left: -40,
              child: _blob(224, AppColors.secondary.withValues(alpha: 0.25)),
            ),
            Padding(
              padding: EdgeInsets.all(pad),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  narrow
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
                            Wrap(spacing: 8, runSpacing: 8, children: [stats]),
                          ],
                        )
                      : Row(
                          children: [
                            iconBox,
                            const SizedBox(width: 16),
                            Expanded(child: titleBlock),
                            stats,
                          ],
                        ),
                  // Doc lives inside the hero, not in a strip beneath it.
                  _guideStrip(isDark, hero: true),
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

  // --------------------------------------------------------------- tab bar

  Widget _tabBar(bool isDark) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Container(
        padding: const EdgeInsets.all(6),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border:
              Border.all(color: isDark ? AppColors.borderDark : AppColors.slate200),
          boxShadow: const [BoxShadow(color: Color(0x0A000000), blurRadius: 10)],
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _tabBtn('health', 'My Health', null, isDark),
            _tabBtn('records', 'My Records', null, isDark),
            _tabBtn('sharing', 'Sharing', _pending, isDark),
            _tabBtn('audit', 'Access Log', null, isDark),
          ],
        ),
      ),
    );
  }

  Widget _tabBtn(String key, String label, int? badge, bool isDark) {
    final active = _tab == key;
    final btn = Padding(
      padding: const EdgeInsets.only(right: 6),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: () => _chooseTab(key),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 9),
          decoration: BoxDecoration(
            color: active
                ? AppColors.primary
                : (isDark ? Colors.transparent : Colors.transparent),
            borderRadius: BorderRadius.circular(12),
            boxShadow: active
                ? [
                    BoxShadow(
                      color: AppColors.primary.withValues(alpha: 0.25),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    )
                  ]
                : null,
          ),
          child: Text(
            label.tr.toUpperCase(),
            style: TextStyle(
              fontSize: 8.5,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.1,
              color: active
                  ? Colors.white
                  : (isDark ? AppColors.slate400 : AppColors.slate500),
            ),
          ),
        ),
      ),
    );

    if (badge == null || badge <= 0) return btn;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: () => _chooseTab(key),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 9),
              decoration: BoxDecoration(
                color: active ? AppColors.primary : Colors.transparent,
                borderRadius: BorderRadius.circular(12),
                boxShadow: active
                    ? [
                        BoxShadow(
                          color: AppColors.primary.withValues(alpha: 0.25),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        )
                      ]
                    : null,
              ),
              child: Text(
                label.tr.toUpperCase(),
                style: TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                  color: active
                      ? Colors.white
                      : (isDark ? AppColors.slate400 : AppColors.slate500),
                ),
              ),
            ),
          ),
          Positioned(
            top: -6,
            right: -6,
            child: Container(
              constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
              padding: const EdgeInsets.symmetric(horizontal: 4),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: AppColors.secondary,
                borderRadius: BorderRadius.circular(99),
                border: Border.all(
                    color: isDark ? AppColors.cardDark : Colors.white,
                    width: 2),
              ),
              child: Text(
                '$badge',
                style: const TextStyle(
                  fontSize: 7.65,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                  height: 1.2,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------------ body

  Widget _body(bool isDark) {
    switch (_tab) {
      case 'health':
        return _healthBody(isDark);
      case 'sharing':
        return PassportSharingBody(
          isDarkMode: isDark,
          onCountsChanged: (pending, approved) {
            if (!mounted) return;
            setState(() {
              _pending = pending;
              _shared = approved;
            });
          },
        );
      case 'audit':
        return PassportAuditBody(isDarkMode: isDark);
      default:
        return PassportRecordsBody(
          key: _recordsKey,
          isDarkMode: isDark,
          onStats: (total) {
            if (!mounted) return;
            setState(() => _recordsTotal = total);
          },
        );
    }
  }

  // ------------------------------------------------------- MY HEALTH tab

  /// The Edit / Complete action on My Health: the questionnaire is a page
  /// of its own, so the dashboard does the navigating.
  void _edit() => widget.onEditBasics();

  Widget _healthBody(bool isDark) {
    final session = ref.watch(sessionProvider);
    final user = session.user;
    final completed = user['basicsCompleted'] == true;

    final name = user['name']?.toString();
    final id = user['_id']?.toString() ?? user['id']?.toString();

    final rows = healthPassportRows(user);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _certificateHeader(isDark),
        const SizedBox(height: 20),
        if (!completed) _incompleteBanner(isDark),
        const SizedBox(height: 20),
        // The document itself — full width, laid out like a real data page.
        HealthPassportCard(
          name: name,
          patientId: id,
          rows: rows,
          sealed: completed,
          wide: true,
        ),
        const SizedBox(height: 20),
        // Record panel — a row of cards beneath the document.
        LayoutBuilder(
          builder: (context, constraints) {
            final status = _statusCard(isDark, completed);
            final edit = _editCard(isDark);
            if (constraints.maxWidth < 720) {
              return Column(children: [
                status,
                const SizedBox(height: 16),
                edit,
              ]);
            }
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(child: status),
                const SizedBox(width: 16),
                Expanded(child: edit),
              ],
            );
          },
        ),
      ],
    );
  }

  // ------------------------------------------------------------------ header

  Widget _certificateHeader(bool isDark) {
    final hairline = kPassportGold.withValues(alpha: 0.6);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 4),
        // "— DocLink Health —", with rules that actually reach the edges.
        Row(
          children: [
            Expanded(child: Container(height: 1, color: hairline)),
            const SizedBox(width: 12),
            Text(
              'DOCLINK HEALTH',
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w900,
                letterSpacing: 3,
                color: isDark ? kPassportGold : const Color(0xFF8A6D3B),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(child: Container(height: 1, color: hairline)),
          ],
        ),
        const SizedBox(height: 8),
        Text(
          'HEALTH RECORD'.tr,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: 'serif',
            fontSize: 28,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.5,
            color: isDark ? Colors.white : const Color(0xFF0F172A),
          ),
        ),
        const SizedBox(height: 10),
        Center(
          child: Container(
            width: 96,
            height: 3,
            decoration: const BoxDecoration(
              borderRadius: BorderRadius.all(Radius.circular(2)),
              gradient: LinearGradient(
                colors: [Color(0xFF7ED957), Color(0xFF38B6FF)],
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        Text(
          'The basic facts your doctor sees at every visit'.tr,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            height: 1.4,
            color: Color(0xFF64748B),
          ),
        ),
        const SizedBox(height: 16),
        Container(height: 1, color: kPassportGold.withValues(alpha: 0.3)),
      ],
    );
  }

  // ----------------------------------------------------------------- banner

  Widget _incompleteBanner(bool isDark) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.primary.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AppColors.primary.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(LucideIcons.alertCircle,
                size: 20, color: AppColors.primary),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              'Your health details are not complete yet — answer a few quick questions so your doctor gets the full picture.'
                  .tr,
              style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                height: 1.45,
                color: Color(0xFF334155),
              ),
            ),
          ),
          const SizedBox(width: 12),
          ElevatedButton(
            onPressed: _edit,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.secondary,
              foregroundColor: const Color(0xFF123008),
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12)),
              elevation: 0,
            ),
            child: Text(
              'Complete now'.tr,
              style: const TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w900,
                letterSpacing: 1,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------------ panel

  /// Left card of the row under the document: what is on file and who sees it.
  Widget _statusCard(bool isDark, bool completed) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(color: Color(0x14000000), blurRadius: 24),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                'Record status'.tr.toUpperCase(),
                style: const TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.8,
                  color: Color(0xFF94A3B8),
                ),
              ),
              const Spacer(),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                decoration: BoxDecoration(
                  color: (completed ? AppColors.success : const Color(0xFFF59E0B))
                      .withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(
                    color: (completed
                            ? AppColors.success
                            : const Color(0xFFF59E0B))
                        .withValues(alpha: 0.4),
                  ),
                ),
                child: Text(
                  (completed ? 'Complete' : 'Incomplete').tr.toUpperCase(),
                  style: TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.2,
                    color: completed ? AppColors.success : const Color(0xFFF59E0B),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          for (final line in [
            'Your answers are saved inside your medical record',
            'Your doctor sees them before every appointment',
            'Only doctors you approve can read them',
            'You can change anything anytime',
          ])
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    completed ? LucideIcons.checkCircle2 : LucideIcons.circle,
                    size: 15,
                    color: completed
                        ? AppColors.success
                        : const Color(0xFFCBD5E1),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      line.tr,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        height: 1.4,
                        color: isDark
                            ? const Color(0xFF94A3B8)
                            : const Color(0xFF475569),
                      ),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  /// Right card of the row under the document: the edit action and the
  /// reassurance line that goes with it.
  Widget _editCard(bool isDark) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: isDark
              ? [const Color(0xFF0F172A), const Color(0xFF0B1220)]
              : [const Color(0xFFF7FFF3), Colors.white],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.secondary.withValues(alpha: 0.3)),
        boxShadow: const [
          BoxShadow(color: Color(0x14000000), blurRadius: 24),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: _edit,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.secondary,
                foregroundColor: const Color(0xFF123008),
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14)),
                elevation: 0,
              ),
              icon: const Icon(LucideIcons.pencil, size: 15),
              label: Text(
                'Edit details'.tr,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1,
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Center(
            child: Text(
              'Seen by your doctor at every visit — tap Edit details to change anything'
                  .tr,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 9.5,
                fontWeight: FontWeight.w900,
                letterSpacing: 1,
                height: 1.5,
                color: Color(0xFF94A3B8),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// The little pointer that joins Doc's speech bubble to the character.
class _TailPainter extends CustomPainter {
  const _TailPainter(this.color, {required this.pointsLeft});

  final Color color;

  /// Which way the point aims — it always aims back at Doc.
  final bool pointsLeft;

  @override
  void paint(Canvas canvas, Size size) {
    final path = pointsLeft
        ? (Path()
          ..moveTo(size.width, 0)
          ..lineTo(0, size.height / 2)
          ..lineTo(size.width, size.height)
          ..close())
        : (Path()
          ..moveTo(0, 0)
          ..lineTo(size.width, size.height / 2)
          ..lineTo(0, size.height)
          ..close());
    canvas.drawPath(path, Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _TailPainter old) =>
      old.color != color || old.pointsLeft != pointsLeft;
}
