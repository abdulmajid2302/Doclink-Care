import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';
import '../../features/doctors/data/models/doctor_model.dart';
import '../theme/doclink_web_styles.dart';

/// Elite carousel card — 260px width, centered layout from web.
class PatientEliteCarouselCard extends StatelessWidget {
  const PatientEliteCarouselCard({
    super.key,
    required this.doctor,
    required this.onBook,
    required this.onTap,
  });

  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 260,
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(DocLinkWebStyles.radiusXl),
          border: Border.all(color: DocLinkWebStyles.slate100),
          boxShadow: DocLinkWebStyles.cardShadow,
        ),
        child: Column(
          children: [
            Container(
              width: 96,
              height: 96,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: DocLinkWebStyles.slate50, width: 4),
                color: DocLinkWebStyles.slate50,
              ),
              clipBehavior: Clip.antiAlias,
              child: _avatar(),
            ),
            const SizedBox(height: 16),
            Wrap(
              alignment: WrapAlignment.center,
              spacing: 6,
              runSpacing: 6,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFFBEB),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.star, color: AppColors.warningAmber, size: 12),
                      const SizedBox(width: 4),
                      Text(
                        doctor.rating.toStringAsFixed(1),
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                          color: Color(0xFFB45309),
                        ),
                      ),
                    ],
                  ),
                ),
                if (doctor.isEmergencyAvailable)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.redLight,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: const Color(0xFFFECACA)),
                    ),
                    child: Text(
                      AppStrings.urgentBook.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: AppColors.errorRed,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              '${AppStrings.drPrefix} ${doctor.name.replaceAll(RegExp(r'^(Dr\.|Dr)\s*', caseSensitive: false), '')}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: DocLinkWebStyles.slate900,
                letterSpacing: -0.3,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              doctor.specialization.toUpperCase(),
              textAlign: TextAlign.center,
              style: DocLinkWebStyles.labelCaps(context, size: 10),
            ),
            const Spacer(),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.only(top: 20),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: DocLinkWebStyles.slate50)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppStrings.consultFeeLabel.toUpperCase(),
                          style: DocLinkWebStyles.labelCaps(context, size: 9),
                        ),
                        Text(
                          '${doctor.consultationFee.toStringAsFixed(0)} ${AppStrings.pkr}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w900,
                            color: DocLinkWebStyles.slate900,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Material(
                    color: DocLinkWebStyles.slate900,
                    borderRadius: BorderRadius.circular(16),
                    child: InkWell(
                      onTap: onBook,
                      borderRadius: BorderRadius.circular(16),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
                        child: Text(
                          AppStrings.bookNowUpper,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 10,
                            letterSpacing: 1.2,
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
    );
  }

  Widget _avatar() {
    if (doctor.profileImage?.isNotEmpty == true) {
      return CachedNetworkImage(imageUrl: doctor.profileImage!, fit: BoxFit.cover);
    }
    return Center(
      child: Text(
        doctor.name.isNotEmpty ? doctor.name[0].toUpperCase() : 'D',
        style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w800, color: DocLinkWebStyles.slate400),
      ),
    );
  }
}

/// Directory doctor card — `DoctorDiscovery.jsx` results list item.
class WebDoctorListCard extends StatelessWidget {
  const WebDoctorListCard({
    super.key,
    required this.doctor,
    required this.onBook,
    this.onTap,
    this.onLocation,
  });

  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback? onTap;
  final VoidCallback? onLocation;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.white,
      borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
            border: Border.all(color: DocLinkWebStyles.slate100),
          ),
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _DoctorAvatar(doctor: doctor),
                  const SizedBox(width: 20),
                  Expanded(child: _DoctorHeader(doctor: doctor)),
                ],
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppStrings.consultFeeLabel.toUpperCase(),
                          style: DocLinkWebStyles.labelCaps(context, size: 9),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.baseline,
                          textBaseline: TextBaseline.alphabetic,
                          children: [
                            Text(
                              doctor.consultationFee.toStringAsFixed(0),
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w900,
                                color: DocLinkWebStyles.slate900,
                              ),
                            ),
                            const SizedBox(width: 4),
                            Text(
                              AppStrings.pkr.toUpperCase(),
                              style: DocLinkWebStyles.labelCaps(context, size: 10),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: onLocation,
                    style: IconButton.styleFrom(
                      fixedSize: const Size(44, 44),
                      backgroundColor: DocLinkWebStyles.slate50,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: BorderSide(color: DocLinkWebStyles.slate100),
                      ),
                    ),
                    icon: const Icon(Icons.location_on_outlined, color: DocLinkWebStyles.slate400),
                  ),
                  const SizedBox(width: 8),
                  Material(
                    color: DocLinkWebStyles.slate900,
                    borderRadius: BorderRadius.circular(12),
                    child: InkWell(
                      onTap: onBook,
                      borderRadius: BorderRadius.circular(12),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              AppStrings.bookNowUpper,
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w900,
                                fontSize: 10,
                                letterSpacing: 1.5,
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Icon(Icons.arrow_forward, color: Colors.white, size: 14),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DoctorHeader extends StatelessWidget {
  const _DoctorHeader({required this.doctor});
  final DoctorModel doctor;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            _Chip(
              label: AppStrings.available.toUpperCase(),
              color: AppColors.secondaryGreen,
              background: const Color(0xFFECFDF5),
              border: const Color(0xFFD1FAE5),
              pulse: true,
            ),
            if (doctor.isEmergencyAvailable)
              _Chip(
                label: AppStrings.emergencyOnDuty.toUpperCase(),
                color: AppColors.errorRed,
                background: AppColors.redLight,
                border: const Color(0xFFFECACA),
                icon: Icons.error_outline,
              ),
            if (doctor.rating > 0)
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.star, color: AppColors.warningAmber, size: 12),
                  const SizedBox(width: 2),
                  Text(
                    doctor.rating.toStringAsFixed(1),
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                      color: AppColors.warningAmber,
                    ),
                  ),
                ],
              ),
          ],
        ),
        const SizedBox(height: 8),
        Text(
          '${AppStrings.drPrefix} ${doctor.name.replaceAll(RegExp(r'^(Dr\.|Dr)\s*', caseSensitive: false), '')}',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.w700,
            color: DocLinkWebStyles.slate900,
            letterSpacing: -0.3,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          doctor.specialization.toUpperCase(),
          style: const TextStyle(
            color: AppColors.docLinkBlue,
            fontWeight: FontWeight.w600,
            fontSize: 12,
            letterSpacing: 0.8,
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            const Icon(Icons.monitor_heart_outlined, size: 12, color: DocLinkWebStyles.slate400),
            const SizedBox(width: 4),
            Text(
              '${doctor.experienceYears ?? 0}+ ${AppStrings.yearsExperienceSuffix.toUpperCase()}',
              style: DocLinkWebStyles.labelCaps(context, size: 10, color: DocLinkWebStyles.slate400),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Container(
                width: 4,
                height: 4,
                decoration: const BoxDecoration(
                  color: DocLinkWebStyles.slate200,
                  shape: BoxShape.circle,
                ),
              ),
            ),
            const Icon(Icons.chat_bubble_outline, size: 12, color: DocLinkWebStyles.slate400),
            const SizedBox(width: 4),
            Text(
              '${doctor.reviewCount} ${AppStrings.reviewsCount.split(' ').last.toUpperCase()}',
              style: DocLinkWebStyles.labelCaps(context, size: 10, color: DocLinkWebStyles.slate400),
            ),
          ],
        ),
      ],
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({
    required this.label,
    required this.color,
    required this.background,
    required this.border,
    this.icon,
    this.pulse = false,
  });

  final String label;
  final Color color;
  final Color background;
  final Color border;
  final IconData? icon;
  final bool pulse;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null)
            Icon(icon, size: 10, color: color)
          else if (pulse)
            Container(
              width: 4,
              height: 4,
              decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            ),
          if (icon != null || pulse) const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(color: color, fontWeight: FontWeight.w900, fontSize: 9, letterSpacing: 0.8),
          ),
        ],
      ),
    );
  }
}

class _DoctorAvatar extends StatelessWidget {
  const _DoctorAvatar({required this.doctor});
  final DoctorModel doctor;

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Container(
          width: 80,
          height: 80,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.white, width: 2),
            color: DocLinkWebStyles.slate50,
          ),
          clipBehavior: Clip.antiAlias,
          child: doctor.profileImage?.isNotEmpty == true
              ? CachedNetworkImage(imageUrl: doctor.profileImage!, fit: BoxFit.cover)
              : Center(
                  child: Image.asset(
                    AppConstants.docLinkLogoAsset,
                    width: 36,
                    height: 36,
                    errorBuilder: (_, __, ___) =>
                        const Icon(Icons.person, color: DocLinkWebStyles.slate400, size: 32),
                  ),
                ),
        ),
        Positioned(
          right: -4,
          bottom: -4,
          child: Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: AppColors.docLinkBlue,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.white, width: 2),
            ),
            child: const Icon(Icons.verified, color: Colors.white, size: 12),
          ),
        ),
      ],
    );
  }
}
