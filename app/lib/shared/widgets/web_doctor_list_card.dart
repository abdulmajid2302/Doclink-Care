import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';
import '../../features/doctors/data/models/doctor_model.dart';

/// Full-width doctor card matching doclink.life mobile web directory.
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
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.borderLight),
            boxShadow: [
              BoxShadow(
                color: AppColors.navy.withValues(alpha: 0.05),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  _StatusChip(
                    label: AppStrings.available,
                    color: AppColors.secondaryGreen,
                    background: AppColors.greenLight,
                  ),
                  if (doctor.isEmergencyAvailable) ...[
                    const SizedBox(width: 8),
                    _StatusChip(
                      label: 'ON EMERGENCY DUTY',
                      color: AppColors.errorRed,
                      background: AppColors.redLight,
                      icon: Icons.error_outline,
                    ),
                  ],
                  const Spacer(),
                  if (doctor.rating > 0)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.lightBackground,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.star, color: AppColors.eliteGold, size: 14),
                          const SizedBox(width: 4),
                          Text(
                            doctor.rating.toStringAsFixed(1),
                            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _DoctorPhoto(doctor: doctor),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          doctor.name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                fontWeight: FontWeight.w800,
                                color: AppColors.navy,
                              ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          doctor.specialization.toUpperCase(),
                          style: const TextStyle(
                            color: AppColors.docLinkBlue,
                            fontWeight: FontWeight.w700,
                            fontSize: 11,
                            letterSpacing: 0.5,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            const Icon(Icons.monitor_heart_outlined, size: 14, color: AppColors.textGray),
                            const SizedBox(width: 4),
                            Text(
                              '${doctor.experienceYears ?? 0}+ ${AppStrings.yearsExperienceSuffix.toUpperCase()}',
                              style: const TextStyle(fontSize: 11, color: AppColors.textGray),
                            ),
                            const SizedBox(width: 12),
                            const Icon(Icons.chat_bubble_outline, size: 14, color: AppColors.textGray),
                            const SizedBox(width: 4),
                            Text(
                              '${doctor.reviewCount} ${AppStrings.reviewsCount.split(' ').last.toUpperCase()}',
                              style: const TextStyle(fontSize: 11, color: AppColors.textGray),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppStrings.consultFeeLabel,
                          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                color: AppColors.textGray,
                                fontWeight: FontWeight.w600,
                              ),
                        ),
                        Text(
                          '${doctor.consultationFee.toStringAsFixed(0)} PKR',
                          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                fontWeight: FontWeight.w800,
                                color: AppColors.navy,
                              ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: onLocation,
                    style: IconButton.styleFrom(
                      backgroundColor: AppColors.lightBackground,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: const Icon(Icons.location_on_outlined, color: AppColors.textGray),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    flex: 2,
                    child: ElevatedButton(
                      onPressed: onBook,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.navy,
                        foregroundColor: AppColors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            AppStrings.bookNowUpper,
                            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                          ),
                          const SizedBox(width: 6),
                          const Icon(Icons.arrow_forward, size: 16),
                        ],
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

class _StatusChip extends StatelessWidget {
  const _StatusChip({
    required this.label,
    required this.color,
    required this.background,
    this.icon,
  });

  final String label;
  final Color color;
  final Color background;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: color),
            const SizedBox(width: 4),
          ] else
            Text('● ', style: TextStyle(color: color, fontSize: 10)),
          Text(
            label.toUpperCase(),
            style: TextStyle(color: color, fontWeight: FontWeight.w700, fontSize: 9),
          ),
        ],
      ),
    );
  }
}

class _DoctorPhoto extends StatelessWidget {
  const _DoctorPhoto({required this.doctor});

  final DoctorModel doctor;

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Container(
          width: 88,
          height: 88,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.borderLight),
            color: AppColors.lightBlueHighlight,
          ),
          clipBehavior: Clip.antiAlias,
          child: doctor.profileImage?.isNotEmpty == true
              ? CachedNetworkImage(imageUrl: doctor.profileImage!, fit: BoxFit.cover)
              : Center(
                  child: Image.asset(
                    AppConstants.docLinkLogoAsset,
                    width: 40,
                    height: 40,
                    errorBuilder: (_, __, ___) =>
                        const Icon(Icons.person, color: AppColors.docLinkBlue, size: 36),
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
              shape: BoxShape.circle,
              border: Border.all(color: AppColors.white, width: 2),
            ),
            child: const Icon(Icons.verified, color: AppColors.white, size: 12),
          ),
        ),
      ],
    );
  }
}
