import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';

/// Builds the DocLink text theme (system fonts — avoids native asset hooks on Windows paths with spaces).
TextTheme getTextTheme() {
  const fontFamily = 'Segoe UI';
  final base = ThemeData.light().textTheme.apply(fontFamily: fontFamily);

  return base.copyWith(
    displayLarge: base.displayLarge?.copyWith(
      fontSize: 32,
      height: 40 / 32,
      fontWeight: FontWeight.w600,
      color: AppColors.textDark,
    ),
    displayMedium: base.displayMedium?.copyWith(
      fontSize: 28,
      height: 34 / 28,
      fontWeight: FontWeight.w600,
      color: AppColors.textDark,
    ),
    displaySmall: base.displaySmall?.copyWith(
      fontSize: 20,
      height: 28 / 20,
      fontWeight: FontWeight.w500,
      color: AppColors.textDark,
    ),
    headlineMedium: base.headlineMedium?.copyWith(
      fontSize: 16,
      height: 24 / 16,
      fontWeight: FontWeight.w400,
      color: AppColors.textDark,
    ),
    bodyLarge: base.bodyLarge?.copyWith(
      fontSize: 15,
      height: 22 / 15,
      fontWeight: FontWeight.w400,
      color: AppColors.textGray,
    ),
    bodyMedium: base.bodyMedium?.copyWith(
      fontSize: 12,
      height: 18 / 12,
      fontWeight: FontWeight.w400,
      color: AppColors.textLight,
    ),
    labelLarge: base.labelLarge?.copyWith(
      fontSize: 14,
      height: 20 / 14,
      fontWeight: FontWeight.w600,
      color: AppColors.white,
    ),
    labelSmall: base.labelSmall?.copyWith(
      fontSize: 11,
      height: 18 / 11,
      fontWeight: FontWeight.w400,
      color: AppColors.textLight,
    ),
  );
}

/// Desktop-normalized typography sizes from the research report.
class AppTypography {
  AppTypography._();

  static const double heroMobile = 32;
  static const double sectionTitleMobile = 28;
  static const double buttonLabel = 14;
  static const double navLabel = 10;
}
