import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:app/shared/icons/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../data/common_diseases.dart';
import '../data/patient_repository.dart';
import '../models/appointment_model.dart';
import '../models/doctor_model.dart';
import '../models/next_slots.dart';
import 'common_diseases_section.dart';
import 'doctor_list_card.dart';
import 'queue_status_card.dart';

/// Flutter 1:1 port of the web's `PatientHomeDashboard.jsx`.
///
/// Layout:
/// - Hero "Next appointment" (or Guest welcome) card + grouped stats stack
///   (`My reports` and `Shared with doctors`)
/// - 7-day "This week" agenda strip (signed-in only)
/// - Main grid: "What do you need?" quick-action tiles + "Emergency — call 1122",
///   "Best doctors" horizontal row, and (for signed-in) the right rail
///   (`QueueStatusCard`, "To do", "Recent updates")
/// - "CommonDiseasesSection" at the bottom.
class PatientHomeDashboard extends ConsumerStatefulWidget {
  const PatientHomeDashboard({
    super.key,
    required this.isLoggedIn,
    required this.appointments,
    required this.appointmentsLoading,
    required this.doctors,
    required this.doctorsLoading,
    required this.eliteDoctors,
    required this.nextSlots,
    required this.slotsLoading,
    required this.onBookAppointment,
    required this.onBookAt,
    required this.onUrgentBook,
    required this.onViewProfile,
    required this.onOpenAI,
    required this.onNavigate,
    required this.onDiseaseClick,
  });

  final bool isLoggedIn;
  final List<AppointmentModel> appointments;
  final bool appointmentsLoading;
  final List<DoctorModel> doctors;
  final bool doctorsLoading;
  final List<DoctorModel> eliteDoctors;
  final Map<String, NextSlots?> nextSlots;
  final bool slotsLoading;

  final void Function(DoctorModel doctor) onBookAppointment;
  final void Function(DoctorModel doctor, String date, NextSlot slot) onBookAt;
  final void Function(DoctorModel doctor) onUrgentBook;
  final void Function(DoctorModel doctor) onViewProfile;
  final VoidCallback onOpenAI;

  /// Targets: `'doctors'`, `'top-rated'`, `'appointments'`, `'chat'`, `'ask'`,
  /// `'passport'`, `'passport-records'`, `'passport-sharing'`, `'journey'`, `'signup'`.
  final void Function(String target) onNavigate;
  final void Function(CommonDisease disease) onDiseaseClick;

  @override
  ConsumerState<PatientHomeDashboard> createState() =>
      _PatientHomeDashboardState();
}

class _PatientHomeDashboardState extends ConsumerState<PatientHomeDashboard> {
  Map<String, dynamic>? _journey;
  Map<String, dynamic>? _recordStats;
  bool _healthLoading = false;

  @override
  void initState() {
    super.initState();
    _loadHealth();
  }

  @override
  void didUpdateWidget(covariant PatientHomeDashboard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isLoggedIn && !oldWidget.isLoggedIn) {
      _loadHealth();
    } else if (!widget.isLoggedIn && oldWidget.isLoggedIn) {
      setState(() {
        _journey = null;
        _recordStats = null;
      });
    }
  }

  Future<void> _loadHealth() async {
    if (!widget.isLoggedIn) return;
    if (mounted) setState(() => _healthLoading = true);
    try {
      final repo = ref.read(patientRepositoryProvider);
      final results = await Future.wait([
        repo.fetchJourney().catchError((_) => <String, dynamic>{}),
        repo.fetchRecords().catchError((_) => <String, dynamic>{}),
      ]);
      if (!mounted) return;
      final j = results[0];
      final r = results[1];
      setState(() {
        if (j.isNotEmpty) _journey = j;
        if (r['stats'] is Map) {
          _recordStats = Map<String, dynamic>.from(r['stats'] as Map);
        }
      });
    } catch (_) {
      // Dashboard still works without the health widgets.
    } finally {
      if (mounted) setState(() => _healthLoading = false);
    }
  }

  List<AppointmentModel> get _upcoming {
    final cutoff = DateTime.now().subtract(const Duration(hours: 12));
    final list = <(AppointmentModel, DateTime)>[];
    for (final a in widget.appointments) {
      final s = a.status.toLowerCase();
      if (s != 'pending' && s != 'confirmed') continue;
      final dt = DateTime.tryParse(a.date);
      if (dt == null || !dt.isAfter(cutoff)) continue;
      list.add((a, dt));
    }
    list.sort((a, b) => a.$2.compareTo(b.$2));
    return list.map((e) => e.$1).toList();
  }

  String _dayKey(DateTime d) =>
      '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  List<DoctorModel> get _ratedRow {
    final rated = widget.doctors.where((d) => d.rating > 0).toList()
      ..sort((a, b) {
        final r = b.rating.compareTo(a.rating);
        return r != 0 ? r : b.numReviews.compareTo(a.numReviews);
      });
    final source = rated.isNotEmpty ? rated : widget.doctors;
    return source.take(3).toList();
  }

  Future<void> _call1122() async {
    final uri = Uri(scheme: 'tel', path: '1122');
    try {
      await launchUrl(uri);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final upcoming = _upcoming;
    final nextAppt = upcoming.isNotEmpty ? upcoming.first : null;
    final todayKey = _dayKey(DateTime.now());
    AppointmentModel? todayConfirmed;
    for (final a in upcoming) {
      if (a.status.toLowerCase() == 'confirmed' && a.date.startsWith(todayKey)) {
        todayConfirmed = a;
        break;
      }
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final wide = constraints.maxWidth >= 900;
        final hPad = wide ? 24.0 : 14.0;
        return Padding(
          padding: EdgeInsets.fromLTRB(hPad, 14, hPad, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // 1. Hero + Grouped Stats
              if (wide && widget.isLoggedIn)
                IntrinsicHeight(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(flex: 2, child: _buildHeroCard(nextAppt, isDark)),
                      const SizedBox(width: 16),
                      Expanded(flex: 1, child: _buildStatsStack(isDark)),
                    ],
                  ),
                )
              else ...[
                _buildHeroCard(nextAppt, isDark),
                if (widget.isLoggedIn) ...[
                  const SizedBox(height: 12),
                  _buildStatsStack(isDark),
                ],
              ],

              // 2. Week agenda strip (signed-in only)
              if (widget.isLoggedIn) ...[
                const SizedBox(height: 14),
                _buildWeekStrip(isDark),
              ],

              // 3. Main Grid
              const SizedBox(height: 14),
              if (wide && widget.isLoggedIn)
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      flex: 2,
                      child: Column(
                        children: [
                          _buildQuickActionsPanel(isDark),
                          const SizedBox(height: 16),
                          _buildBestDoctorsPanel(isDark),
                        ],
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      flex: 1,
                      child: _buildRightRail(todayConfirmed, isDark),
                    ),
                  ],
                )
              else ...[
                _buildQuickActionsPanel(isDark),
                if (widget.isLoggedIn) ...[
                  const SizedBox(height: 14),
                  _buildRightRail(todayConfirmed, isDark),
                ],
                const SizedBox(height: 14),
                _buildBestDoctorsPanel(isDark),
              ],

              // 4. Common Diseases Finder
              const SizedBox(height: 14),
              CommonDiseasesSection(onFindDoctors: widget.onDiseaseClick),
            ],
          ),
        );
      },
    );
  }

  Widget _buildHeroCard(AppointmentModel? nextAppt, bool isDark) {
    final isLoggedIn = widget.isLoggedIn;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0F172A), Color(0xFF12233C), Color(0xFF16345A)],
        ),
        boxShadow: AppColors.shadowElevated,
      ),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(LucideIcons.calendar, size: 14, color: Color(0xFF7ED957)),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  (isLoggedIn ? 'NEXT APPOINTMENT' : 'WELCOME TO DOCLINK').tr,
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.6,
                    color: Color(0xFF7ED957),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (nextAppt != null) ...[
            Text(
              'Dr. ${nextAppt.doctorName.replaceFirst(RegExp(r'^(?:Dr\.?|Dr)\s*', caseSensitive: false), '')}'.trDocName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: Colors.white,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              [
                if (nextAppt.doctorSpecialty.isNotEmpty) nextAppt.doctorSpecialty.tr,
                if (nextAppt.clinicName.isNotEmpty) nextAppt.clinicName,
              ].join(' · '),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w500,
                color: Color(0xFFCBD5E1),
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 10,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Text(
                  _formatPrettyDate(nextAppt.date),
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                  ),
                ),
                if (nextAppt.timeSlot.isNotEmpty)
                  Text(
                    nextAppt.timeSlot,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFFCBD5E1),
                    ),
                  ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: nextAppt.status.toLowerCase() == 'confirmed'
                        ? const Color(0xFF10B981).withValues(alpha: 0.18)
                        : const Color(0xFFF59E0B).withValues(alpha: 0.18),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: nextAppt.status.toLowerCase() == 'confirmed'
                          ? const Color(0xFF34D399).withValues(alpha: 0.4)
                          : const Color(0xFFFBBF24).withValues(alpha: 0.4),
                    ),
                  ),
                  child: Text(
                    (nextAppt.status.toLowerCase() == 'confirmed' ? 'Confirmed' : 'Requested').tr.toUpperCase(),
                    style: TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.0,
                      color: nextAppt.status.toLowerCase() == 'confirmed'
                          ? const Color(0xFF6EE7B7)
                          : const Color(0xFFFCD34D),
                    ),
                  ),
                ),
              ],
            ),
          ] else if (widget.appointmentsLoading) ...[
            const SizedBox(height: 6),
            Container(
              height: 22,
              width: 180,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(6),
              ),
            ),
            const SizedBox(height: 8),
            Container(
              height: 14,
              width: 130,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(6),
              ),
            ),
          ] else ...[
            Text(
              (isLoggedIn ? 'No visit booked' : 'See a doctor today').tr,
              style: const TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.w900,
                color: Colors.white,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              (isLoggedIn
                      ? 'Find a doctor and book a time you like.'
                      : 'Find a doctor, ask questions and keep your reports in one place.')
                  .tr,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w500,
                color: Color(0xFFCBD5E1),
              ),
            ),
          ],
          const SizedBox(height: 16),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              if (nextAppt != null)
                ElevatedButton(
                  onPressed: () => widget.onNavigate('appointments'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: AppColors.slate900,
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Text(
                    'VIEW BOOKING'.tr,
                    style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1.0),
                  ),
                )
              else if (!isLoggedIn)
                ElevatedButton(
                  onPressed: () => widget.onNavigate('doctors'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: AppColors.slate900,
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Text(
                    'FIND A DOCTOR'.tr,
                    style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1.0),
                  ),
                ),
              ElevatedButton(
                onPressed: () => widget.onNavigate(isLoggedIn ? 'doctors' : 'signup'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF7ED957),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                child: Text(
                  (isLoggedIn ? 'BOOK A VISIT' : 'GET STARTED').tr,
                  style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1.0),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStatsStack(bool isDark) {
    final stats = _journey?['stats'] is Map ? _journey!['stats'] as Map : const {};
    final recordsCount = stats['records'] ?? 0;
    final activeShares = stats['activeShares'] ?? 0;
    final byType = _recordStats?['byType'] is Map
        ? (_recordStats!['byType'] as Map).entries.map((e) => e.key.toString()).take(3).toList()
        : <String>[];

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          _StatRow(
            icon: LucideIcons.heartPulse,
            iconColor: const Color(0xFF4E9E2F),
            iconBg: const Color(0xFF7ED957).withValues(alpha: 0.16),
            label: 'MY REPORTS'.tr,
            sub: byType.isNotEmpty ? byType.join(' · ') : 'Add your first report'.tr,
            value: '$recordsCount',
            loading: _healthLoading && _journey == null,
            isDark: isDark,
            onTap: () => widget.onNavigate('passport'),
          ),
          Divider(height: 1, color: isDark ? AppColors.slate800 : AppColors.slate100),
          _StatRow(
            icon: LucideIcons.shieldCheck,
            iconColor: const Color(0xFF1A8FD4),
            iconBg: const Color(0xFF38B6FF).withValues(alpha: 0.12),
            label: 'SHARED WITH DOCTORS'.tr,
            sub: (activeShares is num && activeShares > 0)
                ? 'Doctors you chose can see them'.tr
                : 'You choose who sees them'.tr,
            value: '$activeShares',
            loading: _healthLoading && _journey == null,
            isDark: isDark,
            onTap: () => widget.onNavigate('passport'),
          ),
        ],
      ),
    );
  }

  Widget _buildWeekStrip(bool isDark) {
    final now = DateTime.now();
    final base = DateTime(now.year, now.month, now.day);
    final apptsByDay = <String, List<AppointmentModel>>{};
    for (final a in widget.appointments) {
      final s = a.status.toLowerCase();
      if (s != 'pending' && s != 'confirmed') continue;
      if (a.date.length >= 10) {
        final key = a.date.substring(0, 10);
        apptsByDay.putIfAbsent(key, () => []).add(a);
      }
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(LucideIcons.calendarDays, size: 15, color: Color(0xFF1A8FD4)),
                  const SizedBox(width: 8),
                  Text(
                    'THIS WEEK'.tr,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.0,
                      color: isDark ? AppColors.slate300 : AppColors.slate600,
                    ),
                  ),
                ],
              ),
              InkWell(
                onTap: () => widget.onNavigate('appointments'),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'CALENDAR'.tr,
                      style: const TextStyle(
                        fontSize: 9.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8,
                        color: Color(0xFF1A8FD4),
                      ),
                    ),
                    const SizedBox(width: 2),
                    const Icon(LucideIcons.chevronRight, size: 13, color: Color(0xFF1A8FD4)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: List.generate(7, (i) {
              final d = base.add(Duration(days: i));
              final key = _dayKey(d);
              final list = apptsByDay[key] ?? const [];
              final has = list.isNotEmpty;
              final isToday = i == 0;
              return Expanded(
                child: Padding(
                  padding: EdgeInsets.only(right: i == 6 ? 0 : 6),
                  child: InkWell(
                    onTap: has ? () => widget.onNavigate('appointments') : null,
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 2),
                      decoration: BoxDecoration(
                        color: has
                            ? AppColors.primary.withValues(alpha: 0.08)
                            : (isDark ? AppColors.slate800.withValues(alpha: 0.5) : AppColors.slate50),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          width: isToday ? 1.8 : 1.0,
                          color: isToday
                              ? const Color(0xFF7ED957)
                              : (has ? AppColors.primary.withValues(alpha: 0.4) : (isDark ? AppColors.slate800 : AppColors.slate200)),
                        ),
                      ),
                      child: Column(
                        children: [
                          Text(
                            isToday ? 'TODAY'.tr : DateFormat('E').format(d).toUpperCase(),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 8.5,
                              fontWeight: FontWeight.w900,
                              color: has ? const Color(0xFF1A8FD4) : AppColors.slate400,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            '${d.day}',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w900,
                              color: has ? (isDark ? Colors.white : AppColors.slate800) : AppColors.slate400,
                            ),
                          ),
                          const SizedBox(height: 4),
                          SizedBox(
                            height: 6,
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: list.take(3).map((_) {
                                return Container(
                                  width: 5,
                                  height: 5,
                                  margin: const EdgeInsets.symmetric(horizontal: 1),
                                  decoration: const BoxDecoration(
                                    color: Color(0xFF7ED957),
                                    shape: BoxShape.circle,
                                  ),
                                );
                              }).toList(),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickActionsPanel(bool isDark) {
    final tiles = widget.isLoggedIn
        ? [
            (LucideIcons.stethoscope, true, 'Find a doctor'.tr, () => widget.onNavigate('doctors')),
            (LucideIcons.messageCircle, true, 'Doctor chat'.tr, () => widget.onNavigate('chat')),
            (LucideIcons.calendar, true, 'My appointments'.tr, () => widget.onNavigate('appointments')),
            (LucideIcons.heartPulse, false, 'My reports'.tr, () => widget.onNavigate('passport')),
            (LucideIcons.upload, false, 'Add report'.tr, () => widget.onNavigate('passport-records')),
            (LucideIcons.share2, false, 'Share reports'.tr, () => widget.onNavigate('passport-sharing')),
            (LucideIcons.messagesSquare, true, 'Ask doctors'.tr, () => widget.onNavigate('ask')),
            (LucideIcons.star, true, 'Best doctors'.tr, () => widget.onNavigate('top-rated')),
          ]
        : [
            (LucideIcons.stethoscope, true, 'Find a doctor'.tr, () => widget.onNavigate('doctors')),
            (LucideIcons.messagesSquare, true, 'Ask doctors'.tr, () => widget.onNavigate('ask')),
            (LucideIcons.star, true, 'Best doctors'.tr, () => widget.onNavigate('top-rated')),
          ];

    return _Panel(
      icon: LucideIcons.sparkles,
      iconColor: const Color(0xFF4E9E2F),
      iconBg: const Color(0xFF7ED957).withValues(alpha: 0.16),
      title: 'WHAT DO YOU NEED?'.tr,
      hint: 'Tap once to start'.tr,
      isDark: isDark,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          children: [
            // Primary AI Symptom Check button — classy balanced soft green
            Material(
              color: const Color(0xFFE5F6EA),
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
                side: const BorderSide(color: Color(0xFFB5E3C4)),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: widget.onOpenAI,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                  child: Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.92),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFFB8E4C7)),
                        ),
                        child: const Icon(LucideIcons.bot, size: 22, color: Color(0xFF15803D)),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Flexible(
                                  child: Text(
                                    'Ask about sickness'.tr,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w800,
                                      color: Color(0xFF0F3D23),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF16A34A),
                                    borderRadius: BorderRadius.circular(5),
                                  ),
                                  child: const Text(
                                    'AI',
                                    style: TextStyle(
                                      fontSize: 9,
                                      fontWeight: FontWeight.w800,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Answer a few questions about how you feel'.tr,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                                color: Color(0xFF1E5635),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const Icon(LucideIcons.chevronRight, size: 18, color: Color(0xFF15803D)),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),

            // Quick Tiles Grid
            LayoutBuilder(
              builder: (context, c) {
                final cols = widget.isLoggedIn ? (c.maxWidth >= 560 ? 4 : 2) : 3;
                final spacing = 10.0;
                final tileW = (c.maxWidth - spacing * (cols - 1)) / cols;
                return Wrap(
                  spacing: spacing,
                  runSpacing: spacing,
                  children: tiles.map((t) {
                    final isBlue = t.$2;
                    return SizedBox(
                      width: tileW,
                      child: Material(
                        color: isDark ? AppColors.slate800.withValues(alpha: 0.6) : Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: t.$4,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: isDark ? AppColors.slate700 : AppColors.slate200,
                              ),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 40,
                                  height: 40,
                                  decoration: BoxDecoration(
                                    color: isBlue
                                        ? AppColors.primary.withValues(alpha: 0.12)
                                        : const Color(0xFF7ED957).withValues(alpha: 0.16),
                                    borderRadius: BorderRadius.circular(11),
                                  ),
                                  child: Icon(
                                    t.$1,
                                    size: 20,
                                    color: isBlue ? const Color(0xFF1A8FD4) : const Color(0xFF4E9E2F),
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  t.$3,
                                  maxLines: 2,
                                  textAlign: TextAlign.center,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w800,
                                    color: isDark ? Colors.white : AppColors.slate800,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                );
              },
            ),
            const SizedBox(height: 12),

            // Emergency 1122 row
            Material(
              color: isDark ? const Color(0xFF78350F).withValues(alpha: 0.25) : const Color(0xFFFFFBEB),
              borderRadius: BorderRadius.circular(12),
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: _call1122,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: isDark ? const Color(0xFF92400E) : const Color(0xFFFDE68A),
                    ),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 34,
                        height: 34,
                        decoration: BoxDecoration(
                          color: isDark ? const Color(0xFF92400E).withValues(alpha: 0.5) : const Color(0xFFFEF3C7),
                          borderRadius: BorderRadius.circular(9),
                        ),
                        child: Icon(
                          LucideIcons.phoneCall,
                          size: 16,
                          color: isDark ? const Color(0xFFFCD34D) : const Color(0xFFD97706),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Emergency — call 1122'.tr,
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w900,
                                color: isDark ? const Color(0xFFFCD34D) : const Color(0xFF92400E),
                              ),
                            ),
                            Text(
                              'Call for ambulance, any time'.tr,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: isDark ? const Color(0xFFFDE68A) : const Color(0xFFB45309),
                              ),
                            ),
                          ],
                        ),
                      ),
                      Icon(
                        LucideIcons.chevronRight,
                        size: 16,
                        color: isDark ? const Color(0xFFFCD34D) : const Color(0xFFF59E0B),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBestDoctorsPanel(bool isDark) {
    final row = _ratedRow;
    return _Panel(
      icon: LucideIcons.star,
      iconColor: const Color(0xFF1A8FD4),
      iconBg: AppColors.primary.withValues(alpha: 0.12),
      title: 'BEST DOCTORS'.tr,
      action: 'SEE ALL'.tr,
      onAction: () => widget.onNavigate('top-rated'),
      isDark: isDark,
      child: SizedBox(
        height: 220,
        child: widget.doctorsLoading && row.isEmpty
            ? ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.all(14),
                itemCount: 3,
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (_, _) => Container(
                  width: 260,
                  decoration: BoxDecoration(
                    color: isDark ? AppColors.slate800 : AppColors.slate100,
                    borderRadius: BorderRadius.circular(18),
                  ),
                ),
              )
            : row.isEmpty
                ? Center(
                    child: Text(
                      'No doctors loaded yet'.tr,
                      style: TextStyle(fontSize: 12, color: AppColors.slate400),
                    ),
                  )
                : ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 4),
                    itemCount: row.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (_, i) {
                      final doc = row[i];
                      return SizedBox(
                        width: 270,
                        child: DoctorListCard(
                          doctor: doc,
                          nextSlots: widget.nextSlots[doc.id],
                          slotsLoading: widget.slotsLoading,
                          onViewProfile: () => widget.onViewProfile(doc),
                          onBook: () => widget.onBookAppointment(doc),
                          onBookAt: (date, slot) => widget.onBookAt(doc, date, slot),
                          onUrgentBook: () => widget.onUrgentBook(doc),
                        ),
                      );
                    },
                  ),
      ),
    );
  }

  Widget _buildRightRail(AppointmentModel? todayConfirmed, bool isDark) {
    final openItems = (_journey?['openItems'] as List?)?.cast<Map>() ?? const [];
    final timeline = (_journey?['timeline'] as List?)?.cast<Map>() ?? const [];

    return Column(
      children: [
        if (todayConfirmed != null) ...[
          QueueStatusCard(appointmentId: todayConfirmed.id),
          const SizedBox(height: 14),
        ],
        _Panel(
          icon: LucideIcons.alertCircle,
          iconColor: const Color(0xFFD97706),
          iconBg: const Color(0xFFF59E0B).withValues(alpha: 0.14),
          title: 'TO DO'.tr,
          action: 'OPEN'.tr,
          onAction: () => widget.onNavigate('journey'),
          isDark: isDark,
          child: openItems.isEmpty
              ? Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
                  child: Column(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: const Color(0xFF7ED957).withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(LucideIcons.circleCheck, size: 20, color: Color(0xFF4E9E2F)),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'All clear'.tr,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w900,
                          color: isDark ? Colors.white : AppColors.slate700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Nothing to do right now.'.tr,
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.slate400),
                      ),
                    ],
                  ),
                )
              : Column(
                  children: openItems.take(4).map((item) {
                    final type = item['type']?.toString() ?? '';
                    final target = switch (type) {
                      'unread_reply' => 'chat',
                      'access_request' => 'passport-sharing',
                      _ => 'appointments',
                    };
                    return ListTile(
                      dense: true,
                      onTap: () => widget.onNavigate(target),
                      leading: const Icon(LucideIcons.clock, size: 18, color: Color(0xFFD97706)),
                      title: Text(
                        item['title']?.toString() ?? '',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: isDark ? Colors.white : AppColors.slate800,
                        ),
                      ),
                      subtitle: Text(
                        item['detail']?.toString() ?? '',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 10.5, color: AppColors.slate400),
                      ),
                      trailing: const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.slate300),
                    );
                  }).toList(),
                ),
        ),
        const SizedBox(height: 14),
        _Panel(
          icon: LucideIcons.activity,
          iconColor: const Color(0xFF1A8FD4),
          iconBg: AppColors.primary.withValues(alpha: 0.12),
          title: 'RECENT UPDATES'.tr,
          action: 'SEE ALL'.tr,
          onAction: () => widget.onNavigate('journey'),
          isDark: isDark,
          child: timeline.isEmpty
              ? Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
                  child: Text(
                    'Your visits, reports and chats will appear here.'.tr,
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: AppColors.slate400),
                  ),
                )
              : Column(
                  children: timeline.take(4).map((item) {
                    return ListTile(
                      dense: true,
                      leading: const Icon(LucideIcons.fileText, size: 17, color: Color(0xFF1A8FD4)),
                      title: Text(
                        item['title']?.toString() ?? '',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                          color: isDark ? Colors.white : AppColors.slate800,
                        ),
                      ),
                      subtitle: Text(
                        _formatPrettyDate(item['date']?.toString() ?? ''),
                        style: const TextStyle(fontSize: 10, color: AppColors.slate400),
                      ),
                    );
                  }).toList(),
                ),
        ),
      ],
    );
  }

  String _formatPrettyDate(String raw) {
    final dt = DateTime.tryParse(raw);
    if (dt == null) return raw;
    return DateFormat('EEE, d MMM').format(dt);
  }
}

class _Panel extends StatelessWidget {
  const _Panel({
    required this.icon,
    required this.iconColor,
    required this.iconBg,
    required this.title,
    this.hint,
    this.action,
    this.onAction,
    required this.isDark,
    required this.child,
  });

  final IconData icon;
  final Color iconColor;
  final Color iconBg;
  final String title;
  final String? hint;
  final String? action;
  final VoidCallback? onAction;
  final bool isDark;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
        boxShadow: AppColors.shadowSoft,
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            decoration: BoxDecoration(
              border: Border(
                bottom: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate100),
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(8)),
                  child: Icon(icon, size: 15, color: iconColor),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                          color: isDark ? AppColors.slate300 : AppColors.slate600,
                        ),
                      ),
                      if (hint != null)
                        Text(
                          hint!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 10, color: AppColors.slate400),
                        ),
                    ],
                  ),
                ),
                if (action != null && onAction != null)
                  InkWell(
                    onTap: onAction,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          action!,
                          style: const TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.8,
                            color: Color(0xFF1A8FD4),
                          ),
                        ),
                        const SizedBox(width: 2),
                        const Icon(LucideIcons.chevronRight, size: 13, color: Color(0xFF1A8FD4)),
                      ],
                    ),
                  ),
              ],
            ),
          ),
          child,
        ],
      ),
    );
  }
}

class _StatRow extends StatelessWidget {
  const _StatRow({
    required this.icon,
    required this.iconColor,
    required this.iconBg,
    required this.label,
    required this.sub,
    required this.value,
    required this.loading,
    required this.isDark,
    required this.onTap,
  });

  final IconData icon;
  final Color iconColor;
  final Color iconBg;
  final String label;
  final String sub;
  final String value;
  final bool loading;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(11)),
              child: Icon(icon, size: 19, color: iconColor),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.9,
                      color: AppColors.slate400,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    sub,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: isDark ? AppColors.slate300 : AppColors.slate500,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Text(
              loading ? '—' : value,
              style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w900,
                color: isDark ? Colors.white : AppColors.slate800,
              ),
            ),
            const SizedBox(width: 6),
            const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.slate300),
          ],
        ),
      ),
    );
  }
}
