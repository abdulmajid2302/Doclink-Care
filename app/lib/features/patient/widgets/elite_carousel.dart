import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_responsive.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../models/doctor_model.dart';
import '../models/next_slots.dart';
import '../../../core/l10n/app_lang.dart';

/// "Top-rated doctors": a header and a horizontal row of photo cards with
/// rating, next free time, fee and Book. Matches `TopRatedDoctors.jsx`.
class EliteCarousel extends StatelessWidget {
  final List<DoctorModel> eliteDoctors;
  final Function(DoctorModel) onBookDoctor;
  final Function(DoctorModel) onViewProfile;

  /// Tapping the red "Urgent" badge; defaults to a normal booking.
  final Function(DoctorModel)? onUrgentBook;

  /// Opens booking already on this date and time.
  final void Function(DoctorModel doctor, String date, NextSlot slot)? onBookAt;

  /// Next free times by doctor id (missing = not loaded yet, null = none).
  final Map<String, NextSlots?> nextSlots;
  final bool slotsLoading;

  const EliteCarousel({
    super.key,
    required this.eliteDoctors,
    required this.onBookDoctor,
    required this.onViewProfile,
    this.onUrgentBook,
    this.onBookAt,
    this.nextSlots = const {},
    this.slotsLoading = false,
  });

  @override
  Widget build(BuildContext context) {
    if (eliteDoctors.isEmpty) return const SizedBox.shrink();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final doctors = eliteDoctors.take(12).toList();

    return Padding(
      key: const Key('top-rated-doctors'),
      padding: const EdgeInsets.only(bottom: 20),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
          child: Row(children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: isDark ? const Color(0x1AF59E0B) : const Color(0xFFFFFBEB),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(Icons.star_rounded, size: 22, color: Color(0xFFFBBF24)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(
                  'Top-rated doctors'.tr,
                  style: TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: isDark ? AppColors.slate100 : AppColors.slate900,
                  ),
                ),
                Text(
                  'Rated highest by patients on DocLink'.tr,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 13, color: isDark ? AppColors.slate400 : AppColors.slate500),
                ),
              ]),
            ),
          ]),
        ),
        SizedBox(
          // The web's row is content-driven; scaling the row the same way as
          // its rem text keeps the details from overflowing at tablet /
          // desktop text scales, and `+16` covers the taller `md` picture.
          height: AppResponsive.scaleOf(context, 330) +
              (MediaQuery.sizeOf(context).width >= 768 ? 16 : 0),
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 6),
            itemCount: doctors.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, i) {
              final d = doctors[i];
              return _TopRatedCard(
                doctor: d,
                next: nextSlots[d.id],
                loading: slotsLoading && !nextSlots.containsKey(d.id),
                onTap: () => onViewProfile(d),
                onBook: () => onBookDoctor(d),
                onBookAt: (date, slot) => onBookAt == null ? onBookDoctor(d) : onBookAt!(d, date, slot),
                onUrgent: () => (onUrgentBook ?? onBookDoctor)(d),
              );
            },
          ),
        ),
      ]),
    );
  }
}

class _TopRatedCard extends StatelessWidget {
  const _TopRatedCard({
    required this.doctor,
    required this.next,
    required this.loading,
    required this.onTap,
    required this.onBook,
    required this.onBookAt,
    required this.onUrgent,
  });

  final DoctorModel doctor;
  final NextSlots? next;
  final bool loading;
  final VoidCallback onTap;
  final VoidCallback onBook;
  final void Function(String date, NextSlot slot) onBookAt;
  final VoidCallback onUrgent;

  static const _navy = Color(0xFF0369A1);

  static String _money(int n) {
    final s = n.toString();
    final b = StringBuffer();
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
      b.write(s[i]);
    }
    return b.toString();
  }

  static String _initials(String name) => name
      .replaceFirst(RegExp(r'^Dr\.?\s*', caseSensitive: false), '')
      .split(RegExp(r'\s+'))
      .where((p) => p.isNotEmpty)
      .take(2)
      .map((p) => p[0].toUpperCase())
      .join();

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final ink = isDark ? AppColors.slate100 : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;
    final meta = [
      if (doctor.specialty.isNotEmpty) doctor.specialty.tr,
      if (doctor.experience > 0) '{n} yrs'.trf({'n': doctor.experience}),
    ].join(' · ');
    final place = doctor.distance != null ? '{km} km away'.trf({'km': doctor.distance!.toStringAsFixed(1)}) : doctor.city.tr;
    final first = next?.slots.isNotEmpty == true ? next!.slots.first : null;
    final hasPhoto = (doctor.profileImage ?? '').isNotEmpty;

    return SizedBox(
      // web `w-[236px] md:w-[264px]`
      width: MediaQuery.sizeOf(context).width >= 768 ? 264 : 236,
      child: Material(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(18),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          key: Key('top-doctor-${doctor.id}'),
          onTap: onTap,
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              // Photo with rating and urgent badges.
              SizedBox(
                // web `h-[148px] md:h-[164px]`
                height: MediaQuery.sizeOf(context).width >= 768 ? 164 : 148,
                width: double.infinity,
                child: Stack(fit: StackFit.expand, children: [
                  DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: isDark
                            ? const [AppColors.slate800, AppColors.slate800]
                            : const [Color(0xFFE0F2FE), Color(0xFFE0E7FF)],
                      ),
                    ),
                    child: hasPhoto
                        ? DoctorPhoto(doctor: doctor, width: 480)
                        : Center(
                            child: Text(
                              _initials(doctor.displayName),
                              style: TextStyle(
                                fontSize: 36,
                                fontWeight: FontWeight.w900,
                                color: _navy.withValues(alpha: 0.4),
                              ),
                            ),
                          ),
                  ),
                  const Positioned(
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 50,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.bottomCenter,
                          end: Alignment.topCenter,
                          colors: [Color(0x40000000), Color(0x00000000)],
                        ),
                      ),
                    ),
                  ),
                  if (doctor.rating > 0)
                    Positioned(
                      top: 10,
                      left: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: (isDark ? AppColors.slate900 : Colors.white).withValues(alpha: 0.95),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          const Icon(Icons.star_rounded, size: 14, color: Color(0xFFFBBF24)),
                          const SizedBox(width: 3),
                          Text(doctor.rating.toStringAsFixed(1),
                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: ink)),
                          if (doctor.numReviews > 0)
                            Text(' (${doctor.numReviews})', style: TextStyle(fontSize: 12, color: muted)),
                        ]),
                      ),
                    ),
                  if (doctor.emergencyAvailableNow)
                    Positioned(
                      top: 10,
                      right: 10,
                      child: Material(
                        color: const Color(0xFFDC2626),
                        borderRadius: BorderRadius.circular(8),
                        child: InkWell(
                          key: Key('top-urgent-${doctor.id}'),
                          borderRadius: BorderRadius.circular(8),
                          onTap: onUrgent,
                          child: Padding(
                            padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            child: Row(mainAxisSize: MainAxisSize.min, children: [
                              Icon(LucideIcons.alertCircle, size: 11, color: Colors.white),
                              SizedBox(width: 4),
                              Text('Urgent'.tr,
                                  style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: Colors.white)),
                            ]),
                          ),
                        ),
                      ),
                    ),
                ]),
              ),

              // Details.
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Flexible(
                        child: Text(
                          doctor.displayName.tr,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, letterSpacing: -0.2, color: ink),
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Icon(LucideIcons.badgeCheck, size: 15, color: Color(0xFF38B6FF)),
                    ]),
                    if (meta.isNotEmpty)
                      Text(meta.tr,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 12.5, color: muted)),
                    if (place.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Row(children: [
                          const Icon(LucideIcons.mapPin, size: 12, color: AppColors.slate400),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Text(place.tr,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 12, color: AppColors.slate400)),
                          ),
                        ]),
                      ),
                    const SizedBox(height: 10),
                    _availability(isDark, first),
                    const Spacer(),
                    Divider(height: 1, color: isDark ? AppColors.slate800 : AppColors.slate100),
                    const SizedBox(height: 10),
                    Row(children: [
                      Expanded(
                        child: Text(
                          doctor.fees > 0 ? 'Rs {amount}'.trf({'amount': _money(doctor.fees)}) : '',
                          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: ink),
                        ),
                      ),
                      Material(
                        color: _navy,
                        borderRadius: BorderRadius.circular(12),
                        child: InkWell(
                          key: Key('top-book-${doctor.id}'),
                          borderRadius: BorderRadius.circular(12),
                          onTap: onBook,
                          child: Padding(
                            padding: EdgeInsets.symmetric(horizontal: 20, vertical: 9),
                            child: Text('Book'.tr,
                                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: Colors.white)),
                          ),
                        ),
                      ),
                    ]),
                  ]),
                ),
              ),
            ]),
          ),
        ),
      ),
    );
  }

  Widget _availability(bool isDark, NextSlot? first) {
    if (loading) {
      return Container(
        height: 30,
        width: 160,
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : AppColors.slate100,
          borderRadius: BorderRadius.circular(8),
        ),
      );
    }
    final hasTime = first != null && next != null;
    final fg = hasTime ? const Color(0xFF047857) : (isDark ? AppColors.slate400 : AppColors.slate500);
    final bg = hasTime
        ? (isDark ? const Color(0x1A10B981) : const Color(0xFFECFDF5))
        : (isDark ? AppColors.slate800 : AppColors.slate50);
    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        key: Key('top-slot-${doctor.id}'),
        borderRadius: BorderRadius.circular(8),
        onTap: hasTime ? () => onBookAt(next!.date, first) : onBook,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(LucideIcons.clock, size: 12, color: fg),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                hasTime ? 'Next: {day}, {time}'.trf({'day': next!.dayLabel, 'time': first.displayTime}) : 'See available days'.tr,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: fg),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
