import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/web_type.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../models/doctor_model.dart';
import '../../../core/l10n/app_lang.dart';

/// Horizontal inset of the doctor directory on a phone, measured on the web:
/// page gutter `px-4` + section `px-4` + grid `p-2` = 34px.
const double kDirectoryGutter = 34;

/// A doctor in the "Medical Directory" list.
///
/// Mirrors the result card in `DoctorDiscovery.jsx` ("RESULTS LIST"): photo
/// with a verified badge, status chips, name, specialty, experience and review
/// count, then the fee with a map button and "Book Now". Tapping the card
/// opens the profile. Sizes are the web's Tailwind values at 1rem = 13.6px.
class WebDoctorCard extends StatelessWidget {
  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback onViewProfile;

  /// Tapping "On Emergency Duty"; defaults to a normal booking.
  final VoidCallback? onUrgentBook;

  const WebDoctorCard({
    super.key,
    required this.doctor,
    required this.onBook,
    required this.onViewProfile,
    this.onUrgentBook,
  });

  static const Color _blue = AppColors.primary;
  static const Color _green600 = Color(0xFF16A34A);

  Future<void> _openMap() async {
    // Same query the web builds for Google Maps.
    final clinic = doctor.clinicName.isNotEmpty ? doctor.clinicName : 'Clinic';
    final query = '$clinic, ${doctor.address} ${doctor.city} (Dr. ${doctor.baseName})';
    final uri = Uri.parse(
        'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(query)}');
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final radius = BorderRadius.circular(13.6); // rounded-2xl

    return Container(
      margin: const EdgeInsets.only(bottom: 13.6), // grid gap-4
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: radius,
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
      ),
      child: Material(
        type: MaterialType.transparency,
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onViewProfile,
          child: Padding(
            padding: const EdgeInsets.all(13.6), // p-4
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildAvatar(isDark),
                    const SizedBox(width: 13.6), // gap-4
                    Expanded(child: _buildInfo(isDark)),
                  ],
                ),
                // Footer — `mt-3 pt-3 border-t border-slate-100`
                Container(
                  margin: const EdgeInsets.only(top: 10.2),
                  padding: const EdgeInsets.only(top: 10.2),
                  decoration: BoxDecoration(
                    border: Border(
                      top: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate100),
                    ),
                  ),
                  child: Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 13.6,
                    runSpacing: 13.6,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'CONSULT FEE'.tr,
                            style: TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.9,
                              color: AppColors.slate400,
                            ),
                          ),
                          const SizedBox(height: 3.4),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.baseline,
                            textBaseline: TextBaseline.alphabetic,
                            children: [
                              Text(
                                '${doctor.fees}',
                                style: TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w900,
                                  color: isDark ? Colors.white : AppColors.slate900,
                                ),
                              ),
                              const SizedBox(width: 3.4),
                              Text(
                                'PKR'.tr,
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.slate400,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          // Map — `w-11 h-11 rounded-xl border border-slate-200`
                          Material(
                            color: isDark
                                ? AppColors.slate800
                                : Colors.white.withValues(alpha: 0.7),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10.2),
                              side: BorderSide(
                                color: isDark ? AppColors.slate700 : AppColors.slate200,
                              ),
                            ),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(10.2),
                              onTap: _openMap,
                              child: Tooltip(
                                message: 'Clinic Map'.tr,
                                child: SizedBox(
                                  width: 37.4,
                                  height: 37.4,
                                  child: Icon(LucideIcons.mapPin, size: 18, color: _blue),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 6.8), // gap-2
                          // Book Now — `px-6 h-11 rounded-xl tracking-widest`
                          DecoratedBox(
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(10.2),
                              boxShadow: [
                                BoxShadow(
                                  color: _blue.withValues(alpha: 0.2),
                                  blurRadius: 25,
                                  offset: const Offset(0, 20),
                                  spreadRadius: -5,
                                ),
                              ],
                            ),
                            child: Material(
                              color: _blue,
                              borderRadius: BorderRadius.circular(10.2),
                              child: InkWell(
                                borderRadius: BorderRadius.circular(10.2),
                                onTap: onBook,
                                child: SizedBox(
                                  height: 37.4,
                                  child: Padding(
                                    padding: EdgeInsets.symmetric(horizontal: 20.4),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          'BOOK NOW'.tr,
                                          style: TextStyle(
                                            fontSize: 10,
                                            fontWeight: FontWeight.w900,
                                            letterSpacing: 1.0,
                                            color: Colors.white,
                                          ),
                                        ),
                                        SizedBox(width: 6.8),
                                        Icon(LucideIcons.arrowRight, size: 14, color: Colors.white),
                                      ],
                                    ),
                                  ),
                                ),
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
        ),
      ),
    );
  }

  /// `w-20 h-20 rounded-2xl border-2 border-white/90 shadow-sm` + verified badge.
  Widget _buildAvatar(bool isDark) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Container(
          width: 68,
          height: 68,
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate800 : AppColors.slate50,
            borderRadius: BorderRadius.circular(13.6),
            border: Border.all(
              color: isDark ? AppColors.slate800 : Colors.white.withValues(alpha: 0.9),
              width: 2,
            ),
            boxShadow: AppColors.shadowSoft,
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(11.6),
            child: DoctorPhoto(doctor: doctor, width: 192, placeholderIconSize: 28),
          ),
        ),
        Positioned(
          right: -3.4,
          bottom: -3.4,
          child: Container(
            padding: const EdgeInsets.all(3.4),
            decoration: BoxDecoration(
              color: _blue,
              borderRadius: BorderRadius.circular(6.8),
              border: Border.all(color: isDark ? AppColors.slate900 : Colors.white, width: 2),
              boxShadow: AppColors.shadowMedium,
            ),
            child: const Icon(LucideIcons.shieldCheck, size: 12, color: Colors.white),
          ),
        ),
      ],
    );
  }

  Widget _buildInfo(bool isDark) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 6.8,
          runSpacing: 6.8,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            // AVAILABLE — `px-2.5 py-1 bg-[#dcfce7] text-[#16a34a] border-[#86efac]`
            _Chip(
              background: const Color(0xFFDCFCE7),
              border: const Color(0xFF86EFAC),
              foreground: _green600,
              padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 3.4),
              leading: Container(
                width: 5.1,
                height: 5.1,
                decoration: const BoxDecoration(color: Color(0xFF22C55E), shape: BoxShape.circle),
              ),
              label: 'Available'.tr,
            ),
            if (doctor.emergencyAvailableNow)
              GestureDetector(
                onTap: onUrgentBook ?? onBook,
                child: _Chip(
                  background: Color(0xFFFEF2F2),
                  border: Color(0xFFFECACA),
                  foreground: Color(0xFFDC2626),
                  leading: Icon(LucideIcons.alertCircle, size: 10, color: Color(0xFFDC2626)),
                  label: 'On Emergency Duty'.tr,
                ),
              ),
            if (doctor.distance != null)
              _Chip(
                background: const Color(0xFFE6F5FF),
                border: _blue.withValues(alpha: 0.2),
                foreground: _blue,
                leading: const Icon(LucideIcons.mapPin, size: 10, color: _blue),
                label: '${doctor.distance!.toStringAsFixed(1)} km',
              ),
            // The web hides the rating until a doctor has one.
            if (doctor.rating > 0)
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.star_rounded, size: 13, color: Color(0xFFF59E0B)),
                  const SizedBox(width: 3.4),
                  Text(
                    doctor.rating.toStringAsFixed(1),
                    style: const TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFFF59E0B),
                    ),
                  ),
                ],
              ),
          ],
        ),
        const SizedBox(height: 6.8), // mb-2

        // `text-xl font-bold tracking-tight leading-tight line-clamp-1 mb-1`
        Text(
          doctor.displayName.tr,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: WebType.heading(
            size: 17,
            letterSpacing: -0.425,
            height: 1.25,
            color: isDark ? Colors.white : AppColors.slate900,
          ).copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 3.4),
        // `text-xs font-semibold text-[#16a34a] uppercase tracking-wide mb-2`
        Text(
          doctor.specialty.tr.toUpperCase(),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 10.2,
            fontWeight: FontWeight.w600,
            letterSpacing: 0.255,
            color: isDark ? const Color(0xFF7ED957) : _green600,
          ),
        ),
        const SizedBox(height: 6.8),

        // `text-[10px] font-bold uppercase tracking-tight text-slate-400 gap-3`
        Wrap(
          spacing: 10.2,
          runSpacing: 3.4,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            _stat(LucideIcons.activity, '{n}+ Years'.trf({'n': doctor.experience})),
            Container(
              width: 3.4,
              height: 3.4,
              decoration: BoxDecoration(
                color: isDark ? AppColors.slate700 : AppColors.slate200,
                shape: BoxShape.circle,
              ),
            ),
            _stat(LucideIcons.messageSquare, '{n} Reviews'.trf({'n': doctor.numReviews})),
          ],
        ),
      ],
    );
  }

  static Widget _stat(IconData icon, String label) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 12, color: AppColors.slate300),
        const SizedBox(width: 3.4),
        Text(
          label.tr.toUpperCase(),
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.25,
            color: AppColors.slate400,
          ),
        ),
      ],
    );
  }
}

/// `px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider border`.
class _Chip extends StatelessWidget {
  const _Chip({
    required this.background,
    required this.border,
    required this.foreground,
    required this.leading,
    required this.label,
    this.padding = const EdgeInsets.symmetric(horizontal: 6.8, vertical: 1.7),
  });

  final Color background;
  final Color border;
  final Color foreground;
  final Widget leading;
  final String label;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(6.8),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          leading,
          const SizedBox(width: 5.1),
          Text(
            label.tr.toUpperCase(),
            style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.45,
              color: foreground,
            ),
          ),
        ],
      ),
    );
  }
}

/// The "Medical Directory" section header with the "Emergency Now" filter.
///
/// Mirrors the header of "RESULTS LIST" in `DoctorDiscovery.jsx`.
class MedicalDirectoryHeader extends StatelessWidget {
  const MedicalDirectoryHeader({
    super.key,
    required this.count,
    required this.showEmergencyOnly,
    required this.onToggleEmergency,
  });

  final int count;
  final bool showEmergencyOnly;
  final VoidCallback onToggleEmergency;

  static const Color _blue = AppColors.primary;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Padding(
      // page gutter + section `px-4` + header `px-2`; `pt-4`, `mb-8`
      padding: const EdgeInsets.fromLTRB(kDirectoryGutter, 13.6, kDirectoryGutter, 27.2),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  // `w-12 h-12 rounded-[1.5rem] bg-[#38b6ff] -rotate-3`
                  Transform.rotate(
                    angle: -0.05236, // -3deg
                    child: Container(
                      width: 40.8,
                      height: 40.8,
                      decoration: BoxDecoration(
                        color: _blue,
                        borderRadius: BorderRadius.circular(20.4),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x661A73E8), // rgba(26,115,232,0.4)
                            blurRadius: 40,
                            offset: Offset(0, 20),
                            spreadRadius: -10,
                          ),
                        ],
                      ),
                      child: const Icon(LucideIcons.stethoscope, size: 24, color: Colors.white),
                    ),
                  ),
                  Positioned(
                    top: -3.4,
                    right: -3.4,
                    child: Container(
                      width: 17,
                      height: 17,
                      decoration: BoxDecoration(
                        color: isDark ? AppColors.slate800 : Colors.white,
                        shape: BoxShape.circle,
                        boxShadow: AppColors.shadowSoft,
                      ),
                      child: const Icon(LucideIcons.sparkles, size: 10, color: _blue),
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 13.6), // gap-4
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // `text-2xl font-black uppercase tracking-tighter leading-none`
                    Text(
                      'MEDICAL DIRECTORY'.tr,
                      style: WebType.heading(
                        size: 20.4,
                        letterSpacing: -1.02,
                        height: 1,
                        color: isDark ? Colors.white : AppColors.slate900,
                      ),
                    ),
                    const SizedBox(height: 5.1), // mt-1.5
                    Row(
                      children: [
                        Container(
                          width: 20.4,
                          height: 2,
                          color: isDark ? AppColors.slate700 : AppColors.slate200,
                        ),
                        const SizedBox(width: 5.1),
                        Expanded(
                          child: Text(
                            showEmergencyOnly
                                ? 'SHOWING EMERGENCY-AVAILABLE DOCTORS'
                                : 'SHOWING {n} VERIFIED EXPERTS'.trf({'n': count}),
                            style: const TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2.7, // tracking-[0.3em]
                              height: 1.5,
                              color: AppColors.slate400,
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
          const SizedBox(height: 13.6), // gap-4

          // EMERGENCY NOW — `px-4 py-2.5 rounded-full border text-[10px] tracking-widest`
          Material(
            color: showEmergencyOnly
                ? const Color(0xFFEF4444)
                : (isDark ? AppColors.slate900 : Colors.white),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(999),
              side: BorderSide(
                color: showEmergencyOnly ? const Color(0xFFEF4444) : const Color(0xFFFECACA),
              ),
            ),
            elevation: showEmergencyOnly ? 6 : 1,
            shadowColor: showEmergencyOnly
                ? const Color(0xFFEF4444).withValues(alpha: 0.25)
                : Colors.black.withValues(alpha: 0.2),
            child: InkWell(
              customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
              onTap: onToggleEmergency,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 8.5),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      LucideIcons.alertCircle,
                      size: 11.9,
                      color: showEmergencyOnly ? Colors.white : const Color(0xFFDC2626),
                    ),
                    const SizedBox(width: 6.8),
                    Text(
                      'EMERGENCY NOW'.tr,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.0,
                        color: showEmergencyOnly ? Colors.white : const Color(0xFFDC2626),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
