import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/web_type.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../models/doctor_model.dart';

/// "Elite Specialists" — the horizontally scrolling top-rated doctors.
///
/// Mirrors "TOP CHOICE CAROUSEL" in `DoctorDiscovery.jsx`: an amber star tile
/// and uppercase title, then 260px amber cards with the doctor's photo, rating,
/// name, specialty, fee and a "Book Now" button. Tapping a card opens the
/// profile. Sizes are the web's Tailwind values at 1rem = 13.6px.
class EliteCarousel extends StatelessWidget {
  final List<DoctorModel> eliteDoctors;
  final Function(DoctorModel) onBookDoctor;
  final Function(DoctorModel) onViewProfile;

  /// Tapping the red "Urgent" chip; defaults to a normal booking.
  final Function(DoctorModel)? onUrgentBook;

  const EliteCarousel({
    super.key,
    required this.eliteDoctors,
    required this.onBookDoctor,
    required this.onViewProfile,
    this.onUrgentBook,
  });

  static const Color _amber500 = Color(0xFFF59E0B);
  static const Color _amber50 = Color(0xFFFFFBEB);
  static const Color _amber100 = Color(0xFFFEF3C7);
  static const Color _amber700 = Color(0xFFB45309);

  @override
  Widget build(BuildContext context) {
    // The web renders nothing when there are no elite doctors.
    if (eliteDoctors.isEmpty) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.only(bottom: 68), // mb-20
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header — `mb-12 px-4`, `gap-6`
          Padding(
            padding: const EdgeInsets.fromLTRB(13.6, 0, 13.6, 40.8),
            child: Row(
              children: [
                Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      width: 54.4,
                      height: 54.4,
                      decoration: BoxDecoration(
                        color: _amber500,
                        borderRadius: BorderRadius.circular(20.4),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x66F59E0B), // rgba(245,158,11,0.4)
                            blurRadius: 40,
                            offset: Offset(0, 20),
                            spreadRadius: -10,
                          ),
                        ],
                      ),
                      child: const Icon(
                        Icons.star_rounded,
                        size: 32,
                        color: Colors.white,
                      ),
                    ),
                    Positioned(
                      top: -3.4,
                      right: -3.4,
                      child: Container(
                        width: 20.4,
                        height: 20.4,
                        decoration: BoxDecoration(
                          color: Colors.white,
                          shape: BoxShape.circle,
                          boxShadow: AppColors.shadowSoft,
                        ),
                        child: const Icon(
                          LucideIcons.sparkles,
                          size: 12,
                          color: _amber500,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(width: 20.4),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // `text-3xl font-black uppercase tracking-tighter leading-none`
                      Text(
                        'ELITE SPECIALISTS',
                        style: WebType.heading(
                          size: 25.5,
                          letterSpacing: -1.275,
                          height: 1,
                          color: AppColors.slate900,
                        ),
                      ),
                      const SizedBox(height: 6.8),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          Container(
                            width: 27.2,
                            height: 2,
                            color: _amber500.withValues(alpha: 0.4),
                          ),
                          const SizedBox(width: 6.8),
                          const Expanded(
                            child: Text(
                              'HIGHLY RECOMMENDED BY PATIENTS BASED ON CLINICAL OUTCOMES.',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 3.0, // tracking-[0.3em]
                                height: 1.5,
                                color: _amber500,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Cards — `flex gap-6 overflow-x-auto pb-10 px-4`
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(13.6, 0, 13.6, 34),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (var i = 0; i < eliteDoctors.length; i++) ...[
                    if (i > 0) const SizedBox(width: 20.4),
                    _EliteCard(
                      doctor: eliteDoctors[i],
                      onTap: () => onViewProfile(eliteDoctors[i]),
                      onBook: () => onBookDoctor(eliteDoctors[i]),
                      onUrgent: () =>
                          (onUrgentBook ?? onBookDoctor)(eliteDoctors[i]),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _EliteCard extends StatelessWidget {
  const _EliteCard({
    required this.doctor,
    required this.onTap,
    required this.onBook,
    required this.onUrgent,
  });

  final DoctorModel doctor;
  final VoidCallback onTap;
  final VoidCallback onBook;
  final VoidCallback onUrgent;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(20.4); // rounded-3xl

    return Container(
      width: 260, // w-[260px]
      decoration: BoxDecoration(
        color: EliteCarousel._amber50,
        borderRadius: radius,
        border: Border.all(
          color: EliteCarousel._amber100.withValues(alpha: 0.8),
        ),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Material(
        type: MaterialType.transparency,
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(20.4), // p-6
            child: Column(
              children: [
                // `w-24 h-24 rounded-full border-4 border-white/90 shadow-md bg-white`
                Container(
                  width: 81.6,
                  height: 81.6,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.9),
                      width: 4,
                    ),
                    boxShadow: AppColors.shadowMedium,
                  ),
                  child: ClipOval(
                    child: DoctorPhoto(doctor: doctor, width: 224),
                  ),
                ),
                const SizedBox(height: 17), // gap-5

                Wrap(
                  alignment: WrapAlignment.center,
                  spacing: 6.8,
                  runSpacing: 6.8,
                  children: [
                    _chip(
                      background: EliteCarousel._amber100,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.star_rounded,
                            size: 13,
                            color: EliteCarousel._amber500,
                          ),
                          const SizedBox(width: 5.1),
                          Text(
                            doctor.rating.toStringAsFixed(1),
                            style: const TextStyle(
                              fontSize: 10.2,
                              fontWeight: FontWeight.w700,
                              color: EliteCarousel._amber700,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (doctor.emergencyAvailableNow)
                      GestureDetector(
                        onTap: onUrgent,
                        child: _chip(
                          background: const Color(0xFFFEF2F2), // red-50
                          border: const Color(0xFFFECACA), // red-200
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                LucideIcons.alertCircle,
                                size: 10,
                                color: Color(0xFFDC2626),
                              ),
                              SizedBox(width: 5.1),
                              Text(
                                'URGENT',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFFDC2626),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    if (doctor.distance != null)
                      _chip(
                        background: EliteCarousel._amber50,
                        border: const Color(0xFFFDE68A), // amber-200
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              LucideIcons.mapPin,
                              size: 10,
                              color: EliteCarousel._amber500,
                            ),
                            const SizedBox(width: 5.1),
                            Text(
                              '${doctor.distance!.toStringAsFixed(1)} km',
                              style: const TextStyle(
                                fontSize: 10.2,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFFD97706), // amber-600
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 6.8), // mb-1 + space-y-1
                // `text-lg font-bold tracking-tight leading-tight line-clamp-1`
                Text(
                  doctor.displayName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: WebType.heading(
                    size: 15.3,
                    letterSpacing: -0.3825,
                    height: 1.25,
                    color: AppColors.slate900,
                  ).copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 3.4),
                Text(
                  doctor.specialty.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.0,
                    color: EliteCarousel._amber500,
                  ),
                ),
                const SizedBox(height: 17),
                const Spacer(),

                // Footer — `pt-5 border-t border-amber-100/70`
                Container(
                  padding: const EdgeInsets.only(top: 17),
                  decoration: BoxDecoration(
                    border: Border(
                      top: BorderSide(
                        color: EliteCarousel._amber100.withValues(alpha: 0.7),
                      ),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Flexible(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'CONSULT FEE',
                                style: TextStyle(
                                  fontSize: 9,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.9,
                                  color: AppColors.slate400,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${doctor.fees} PKR',
                                style: const TextStyle(
                                  fontSize: 13.6,
                                  fontWeight: FontWeight.w900,
                                  height: 1,
                                  color: AppColors.slate900,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 6.8),
                      // `bg-amber-500 px-5 py-2.5 rounded-2xl tracking-widest`
                      Material(
                        color: EliteCarousel._amber500,
                        borderRadius: BorderRadius.circular(13.6),
                        elevation: 4,
                        shadowColor: EliteCarousel._amber500.withValues(
                          alpha: 0.35,
                        ),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(13.6),
                          onTap: onBook,
                          child: const Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: 17,
                              vertical: 8.5,
                            ),
                            child: Text(
                              'BOOK NOW',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 1.0,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// `px-3 py-1 rounded-full`.
  static Widget _chip({
    required Color background,
    Color? border,
    required Widget child,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 3.4),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
        border: border == null ? null : Border.all(color: border),
      ),
      child: child,
    );
  }
}
