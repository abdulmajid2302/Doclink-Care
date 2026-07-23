import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/dimensions.dart';
import '../../core/constants/strings.dart';
import '../../features/doctors/data/models/doctor_model.dart';

/// Doctor card styled like doclink.life web directory grid.
class WebDoctorGridCard extends StatelessWidget {
  const WebDoctorGridCard({
    super.key,
    required this.doctor,
    required this.onBook,
    this.onTap,
  });

  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.white,
      borderRadius: BorderRadius.circular(20),
      elevation: 0,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.borderLight),
            boxShadow: [
              BoxShadow(
                color: AppColors.navy.withValues(alpha: 0.06),
                blurRadius: 20,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          padding: const EdgeInsets.all(AppDimensions.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.greenLight,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '● ${AppStrings.available}',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                            color: AppColors.secondaryGreen,
                            fontWeight: FontWeight.w700,
                            fontSize: 10,
                          ),
                    ),
                  ),
                  const Spacer(),
                  if (doctor.rating > 0)
                    Row(
                      children: [
                        const Icon(Icons.star, color: AppColors.eliteGold, size: 14),
                        Text(doctor.rating.toStringAsFixed(1)),
                      ],
                    ),
                ],
              ),
              const SizedBox(height: AppDimensions.md),
              Row(
                children: [
                  _Avatar(doctor: doctor),
                  const SizedBox(width: AppDimensions.md),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          doctor.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.displaySmall?.copyWith(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: AppColors.navy,
                              ),
                        ),
                        Text(
                          doctor.specialization.toUpperCase(),
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                color: AppColors.docLinkBlue,
                                fontWeight: FontWeight.w600,
                                fontSize: 11,
                              ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppDimensions.sm),
              Text(
                '${doctor.experienceYears ?? 0}+ ${AppStrings.yearsExperienceSuffix.toUpperCase()} • ${doctor.reviewCount} ${AppStrings.reviewsCount.split(' ').last.toUpperCase()}',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontSize: 11),
              ),
              const Spacer(),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppStrings.consultFeeLabel,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontSize: 10),
                        ),
                        Text(
                          '${doctor.consultationFee.toStringAsFixed(0)} PKR',
                          style: Theme.of(context).textTheme.displaySmall?.copyWith(
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                              ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () {},
                    icon: const Icon(Icons.location_on_outlined, color: AppColors.textSecondary),
                  ),
                  Expanded(
                    flex: 2,
                    child: ElevatedButton(
                      onPressed: onBook,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.navy,
                        foregroundColor: AppColors.white,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            AppStrings.bookNowUpper,
                            style: Theme.of(context).textTheme.labelSmall?.copyWith(
                                  color: AppColors.white,
                                  fontWeight: FontWeight.w800,
                                ),
                          ),
                          const SizedBox(width: 4),
                          const Icon(Icons.arrow_forward, size: 14),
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

class _Avatar extends StatelessWidget {
  const _Avatar({required this.doctor});

  final DoctorModel doctor;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 56,
      height: 56,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.borderLight),
      ),
      clipBehavior: Clip.antiAlias,
      child: doctor.profileImage?.isNotEmpty == true
          ? CachedNetworkImage(imageUrl: doctor.profileImage!, fit: BoxFit.cover)
          : ColoredBox(
              color: AppColors.lightBlueHighlight,
              child: Center(
                child: Image.asset(
                  AppConstants.docLinkLogoAsset,
                  width: 32,
                  height: 32,
                  errorBuilder: (_, __, ___) => const Icon(Icons.person, color: AppColors.docLinkBlue),
                ),
              ),
            ),
    );
  }
}

/// Compact elite specialist card for horizontal lists.
class WebEliteDoctorCard extends StatelessWidget {
  const WebEliteDoctorCard({
    super.key,
    required this.doctor,
    required this.onBook,
  });

  final DoctorModel doctor;
  final VoidCallback onBook;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 200,
      padding: const EdgeInsets.all(AppDimensions.lg),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: 28,
            backgroundImage: doctor.profileImage?.isNotEmpty == true
                ? CachedNetworkImageProvider(doctor.profileImage!)
                : null,
            child: doctor.profileImage?.isEmpty != false
                ? Text(doctor.name.isNotEmpty ? doctor.name[0] : 'D')
                : null,
          ),
          const SizedBox(height: AppDimensions.sm),
          Text(
            doctor.name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          Text(
            doctor.specialization.toUpperCase(),
            style: const TextStyle(color: AppColors.docLinkBlue, fontSize: 11),
          ),
          Row(
            children: [
              const Icon(Icons.star, color: AppColors.eliteGold, size: 14),
              Text(doctor.rating.toStringAsFixed(1)),
            ],
          ),
          const Spacer(),
          Text(
            '${AppStrings.consultFeeLabel}: ${doctor.consultationFee.toStringAsFixed(0)} PKR',
            style: const TextStyle(fontSize: 11),
          ),
          const SizedBox(height: AppDimensions.sm),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: onBook,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.navy,
                foregroundColor: AppColors.white,
              ),
              child: Text(AppStrings.bookNowUpper),
            ),
          ),
        ],
      ),
    );
  }
}
