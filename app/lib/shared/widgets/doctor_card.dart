import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';
import '../../core/constants/dimensions.dart';
import '../../core/constants/strings.dart';
import '../../features/doctors/data/models/doctor_model.dart';

/// Reusable doctor list/card widget used across discovery screens.
class DoctorCard extends StatelessWidget {
  const DoctorCard({
    super.key,
    required this.doctor,
    required this.onBook,
    this.onViewProfile,
    this.distanceLabel,
    this.compact = false,
    this.showEliteBadge = false,
  });

  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback? onViewProfile;
  final String? distanceLabel;
  final bool compact;
  final bool showEliteBadge;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(AppDimensions.lg),
        child: compact ? _buildCompact(context) : _buildFull(context),
      ),
    );
  }

  Widget _buildCompact(BuildContext context) {
    return SizedBox(
      width: 220,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _Avatar(doctor: doctor, size: 64),
          const SizedBox(height: AppDimensions.sm),
          Text(
            doctor.name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.displaySmall?.copyWith(fontSize: 16),
          ),
          Text(doctor.specialization, style: Theme.of(context).textTheme.bodyMedium),
          Row(
            children: [
              const Icon(Icons.star, color: AppColors.eliteGold, size: 16),
              const SizedBox(width: 4),
              Text(doctor.rating.toStringAsFixed(1)),
            ],
          ),
          Text('Rs ${doctor.consultationFee.toStringAsFixed(0)}'),
          const SizedBox(height: AppDimensions.sm),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(onPressed: onBook, child: Text(AppStrings.book)),
          ),
        ],
      ),
    );
  }

  Widget _buildFull(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _Avatar(doctor: doctor, size: 80),
        const SizedBox(width: AppDimensions.lg),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      doctor.name,
                      style: Theme.of(context).textTheme.displaySmall?.copyWith(fontSize: 18),
                    ),
                  ),
                  if (showEliteBadge || doctor.isElite) _EliteBadge(),
                ],
              ),
              Text(doctor.specialization, style: Theme.of(context).textTheme.bodyLarge),
              const SizedBox(height: AppDimensions.xs),
              Row(
                children: [
                  const Icon(Icons.star, color: AppColors.eliteGold, size: 16),
                  const SizedBox(width: 4),
                  Text('${doctor.rating.toStringAsFixed(1)} (${doctor.reviewCount})'),
                ],
              ),
              if (distanceLabel != null) ...[
                const SizedBox(height: AppDimensions.xs),
                Text(distanceLabel!, style: Theme.of(context).textTheme.bodyMedium),
              ],
              Text(
                doctor.displayLocation,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              if (doctor.experienceYears != null)
                Text(
                  '${doctor.experienceYears}${AppStrings.yearsExperienceSuffix} ${AppStrings.experienceYears.toLowerCase()}',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              Text(
                '${AppStrings.consultationFee}: Rs ${doctor.consultationFee.toStringAsFixed(0)}',
                style: Theme.of(context).textTheme.labelLarge?.copyWith(color: AppColors.primaryBlue),
              ),
              const SizedBox(height: AppDimensions.md),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      onPressed: onBook,
                      child: Text(AppStrings.bookAppointment),
                    ),
                  ),
                  if (onViewProfile != null) ...[
                    const SizedBox(width: AppDimensions.sm),
                    TextButton(
                      onPressed: onViewProfile,
                      child: Text(AppStrings.viewProfile),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Avatar extends StatelessWidget {
  const _Avatar({required this.doctor, required this.size});

  final DoctorModel doctor;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: AppColors.primaryBlue, width: 2),
      ),
      child: ClipOval(
        child: doctor.profileImage?.isNotEmpty == true
            ? CachedNetworkImage(
                imageUrl: doctor.profileImage!,
                fit: BoxFit.cover,
                placeholder: (_, __) => const ColoredBox(color: AppColors.lightBlueHighlight),
                errorWidget: (_, __, ___) => _fallback(),
              )
            : _fallback(),
      ),
    );
  }

  Widget _fallback() {
    return ColoredBox(
      color: AppColors.lightBlueHighlight,
      child: Center(
        child: Text(
          doctor.name.isNotEmpty ? doctor.name[0].toUpperCase() : 'D',
          style: const TextStyle(
            color: AppColors.primaryBlue,
            fontWeight: FontWeight.bold,
            fontSize: 24,
          ),
        ),
      ),
    );
  }
}

class _EliteBadge extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.eliteGold.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        AppStrings.eliteBadge,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: AppColors.navy,
              fontWeight: FontWeight.w700,
            ),
      ),
    );
  }
}
