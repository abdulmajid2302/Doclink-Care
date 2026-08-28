import 'package:flutter/material.dart';
import 'package:shimmer/shimmer.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';

/// Skeleton placeholder shown while home dashboard data is loading.
class HomeSkeletonLoader extends StatelessWidget {
  /// Creates a [HomeSkeletonLoader].
  const HomeSkeletonLoader({super.key});

  @override
  Widget build(BuildContext context) {
    return Shimmer.fromColors(
      baseColor: AppColors.borderLight,
      highlightColor: AppColors.white,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            height: AppConstants.statCardHeight,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: 3,
              separatorBuilder: (context, index) => const SizedBox(width: AppDimensions.md),
              itemBuilder: (context, index) => Container(
                width: AppConstants.statCardWidth * 1.4,
                decoration: BoxDecoration(
                  color: AppColors.white,
                  borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
                ),
              ),
            ),
          ),
          const SizedBox(height: AppDimensions.xl),
          Container(
            height: 18,
            width: 180,
            color: AppColors.white,
          ),
          const SizedBox(height: AppDimensions.md),
          Container(
            height: AppConstants.appointmentCardHeight,
            width: double.infinity,
            decoration: BoxDecoration(
              color: AppColors.white,
              borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
            ),
          ),
          const SizedBox(height: AppDimensions.xl),
          Row(
            children: [
              Expanded(
                child: Container(
                  height: AppConstants.buttonHeight,
                  color: AppColors.white,
                ),
              ),
              const SizedBox(width: AppDimensions.md),
              Expanded(
                child: Container(
                  height: AppConstants.buttonHeight,
                  color: AppColors.white,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
