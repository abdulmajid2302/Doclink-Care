import 'package:flutter/material.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../models/doctor_model.dart';
import '../models/next_slots.dart';
import '../../../core/l10n/app_lang.dart';

/// Compact doctor card (Zocdoc-style): photo, name, specialty, rating and fee,
/// plus the doctor's next free times. Tapping a time books that time in one
/// step; tapping the card opens the profile.
class DoctorListCard extends StatelessWidget {
  const DoctorListCard({
    super.key,
    required this.doctor,
    required this.onViewProfile,
    required this.onBook,
    required this.onBookAt,
    this.onUrgentBook,
    this.nextSlots,
    this.slotsLoading = false,
  });

  final DoctorModel doctor;
  final VoidCallback onViewProfile;

  /// Opens booking without a preselected time ("More times").
  final VoidCallback onBook;

  /// Opens booking already on this date and time.
  final void Function(String date, NextSlot slot) onBookAt;
  final VoidCallback? onUrgentBook;
  final NextSlots? nextSlots;
  final bool slotsLoading;

  static const _blue = Color(0xFF38B6FF);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final ink = isDark ? AppColors.slate100 : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;
    final meta = [
      if (doctor.specialty.isNotEmpty) doctor.specialty.tr,
      if (doctor.experience > 0) '{n} yrs'.trf({'n': doctor.experience}),
      if (doctor.city.isNotEmpty) doctor.city.tr,
    ].join(' · ');

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          key: Key('doctor-card-${doctor.id}'),
          borderRadius: BorderRadius.circular(20),
          onTap: onViewProfile,
          child: Container(
            padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate100),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: SizedBox(
                    width: 60,
                    height: 60,
                    child: (doctor.profileImage ?? '').isEmpty
                        ? DecoratedBox(
                            decoration: const BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                                colors: [Color(0xFFE0F2FE), Color(0xFFE0E7FF)],
                              ),
                            ),
                            child: Center(
                              child: Text(
                                _initials(doctor.displayName),
                                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF0369A1)),
                              ),
                            ),
                          )
                        : DoctorPhoto(
                            doctor: doctor,
                            width: 180,
                            placeholderIconSize: 26,
                            placeholderBackground: isDark ? AppColors.slate800 : AppColors.slate100,
                          ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Flexible(
                        child: Text(doctor.displayName.trDocName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800, color: ink, letterSpacing: -0.2)),
                      ),
                      const SizedBox(width: 4),
                      Icon(LucideIcons.badgeCheck, size: 15, color: _blue, semanticLabel: 'Verified'.tr),
                    ]),
                    if (meta.isNotEmpty)
                      Text(meta, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12.5, color: muted)),
                    const SizedBox(height: 4),
                    Row(children: [
                      if (doctor.numReviews > 0) ...[
                        const Icon(LucideIcons.star, size: 13, color: Color(0xFFF59E0B)),
                        const SizedBox(width: 3),
                        Text(doctor.rating.toStringAsFixed(1),
                            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: ink)),
                        Text(' (${doctor.numReviews})', style: TextStyle(fontSize: 12, color: muted)),
                        Text('  ·  ', style: TextStyle(fontSize: 12, color: muted)),
                      ],
                      if (doctor.fees > 0)
                        Flexible(
                          // Shrinks (never overflows) when the row is tight:
                          // the fee scales down instead of pushing past the card.
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: AlignmentDirectional.centerStart,
                            child: Text('Rs {amount}'.trf({'amount': _money(doctor.fees)}), style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: ink)),
                          ),
                        ),
                    ]),
                  ]),
                ),
                if (doctor.emergencyAvailableNow)
                  Tooltip(
                    message: 'On emergency duty'.tr,
                    child: InkWell(
                      onTap: onUrgentBook,
                      borderRadius: BorderRadius.circular(8),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
                        decoration: BoxDecoration(color: const Color(0xFFFEF2F2), borderRadius: BorderRadius.circular(8)),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          Icon(LucideIcons.siren, size: 12, color: Color(0xFFDC2626)),
                          SizedBox(width: 3),
                          Text('Urgent'.tr, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: Color(0xFFB91C1C))),
                        ]),
                      ),
                    ),
                  ),
              ]),
              const SizedBox(height: 12),
              _times(isDark, muted),
            ]),
          ),
        ),
      ),
    );
  }

  Widget _times(bool isDark, Color muted) {
    if (slotsLoading && nextSlots == null) {
      return Row(children: [
        for (var i = 0; i < 3; i++)
          Container(
            width: 72,
            height: 34,
            margin: const EdgeInsets.only(right: 8),
            decoration: BoxDecoration(color: isDark ? AppColors.slate800 : AppColors.slate100, borderRadius: BorderRadius.circular(10)),
          ),
      ]);
    }
    final next = nextSlots;
    if (next == null) {
      return Row(children: [
        Icon(LucideIcons.calendarX, size: 14, color: muted),
        const SizedBox(width: 6),
        Expanded(child: Text('No free times this week'.tr, style: TextStyle(fontSize: 12.5, color: muted))),
        _chip('See days', outlined: true, onTap: onBook, isDark: isDark),
      ]);
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Next available · {day}'.trf({'day': next.dayLabel}),
          style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: muted)),
      const SizedBox(height: 6),
      // Four even columns: up to three times, then "More".
      Row(children: [
        for (var i = 0; i < 3; i++) ...[
          Expanded(
            child: i < next.slots.length
                ? _chip(next.slots[i].displayTime,
                    onTap: () => onBookAt(next.date, next.slots[i]),
                    isDark: isDark,
                    key: Key('slot-${doctor.id}-${next.slots[i].time}'))
                : const SizedBox.shrink(),
          ),
          const SizedBox(width: 6),
        ],
        Expanded(child: _chip('More'.tr, outlined: true, onTap: onBook, isDark: isDark, key: Key('slot-more-${doctor.id}'))),
      ]),
    ]);
  }

  Widget _chip(String label, {required VoidCallback onTap, required bool isDark, bool outlined = false, Key? key}) {
    return Material(
      key: key,
      color: outlined ? Colors.transparent : _blue.withValues(alpha: isDark ? 0.18 : 0.1),
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 9),
          alignment: Alignment.center,
          decoration: outlined
              ? BoxDecoration(
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate200),
                )
              : null,
          child: Text(label.tr,
              maxLines: 1,
              softWrap: false,
              overflow: TextOverflow.fade,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: outlined ? (isDark ? AppColors.slate300 : AppColors.slate600) : const Color(0xFF0369A1),
              )),
        ),
      ),
    );
  }

  static String _initials(String name) => name
      .replaceFirst(RegExp(r'^Dr\.?\s*', caseSensitive: false), '')
      .split(RegExp(r'\s+'))
      .where((p) => p.isNotEmpty)
      .take(2)
      .map((p) => p[0].toUpperCase())
      .join();

  static String _money(int n) {
    final s = n.toString();
    final b = StringBuffer();
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
      b.write(s[i]);
    }
    return b.toString();
  }
}
