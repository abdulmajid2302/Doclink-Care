import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';

/// Builds the DocLink text theme matching frontend typography exactly.
/// Aligned with doclink.life frontend (Inter font, Tailwind typography scale).
TextTheme getTextTheme() {
  const fontFamily = 'Inter';
  final base = ThemeData.light().textTheme.apply(fontFamily: fontFamily);

  return base.copyWith(
    // Display styles - hero headings
    displayLarge: base.displayLarge?.copyWith(
      fontSize: 32,
      height: 1.2,
      fontWeight: FontWeight.w900,
      color: AppColors.textPrimary,
      letterSpacing: -0.5,
    ),
    displayMedium: base.displayMedium?.copyWith(
      fontSize: 28,
      height: 1.2,
      fontWeight: FontWeight.w900,
      color: AppColors.textPrimary,
      letterSpacing: -0.5,
    ),
    displaySmall: base.displaySmall?.copyWith(
      fontSize: 24,
      height: 1.3,
      fontWeight: FontWeight.w800,
      color: AppColors.textPrimary,
      letterSpacing: -0.3,
    ),
    // Headline styles - section titles
    headlineLarge: base.headlineLarge?.copyWith(
      fontSize: 22,
      height: 1.3,
      fontWeight: FontWeight.w800,
      color: AppColors.textPrimary,
      letterSpacing: -0.3,
    ),
    headlineMedium: base.headlineMedium?.copyWith(
      fontSize: 18,
      height: 1.4,
      fontWeight: FontWeight.w700,
      color: AppColors.textPrimary,
    ),
    headlineSmall: base.headlineSmall?.copyWith(
      fontSize: 16,
      height: 1.4,
      fontWeight: FontWeight.w600,
      color: AppColors.textPrimary,
    ),
    // Title styles - card titles, subtitles
    titleLarge: base.titleLarge?.copyWith(
      fontSize: 18,
      height: 1.3,
      fontWeight: FontWeight.w700,
      color: AppColors.textPrimary,
    ),
    titleMedium: base.titleMedium?.copyWith(
      fontSize: 16,
      height: 1.4,
      fontWeight: FontWeight.w600,
      color: AppColors.textPrimary,
    ),
    titleSmall: base.titleSmall?.copyWith(
      fontSize: 14,
      height: 1.4,
      fontWeight: FontWeight.w600,
      color: AppColors.textPrimary,
    ),
    // Body styles - main content
    bodyLarge: base.bodyLarge?.copyWith(
      fontSize: 16,
      height: 1.5,
      fontWeight: FontWeight.w400,
      color: AppColors.textPrimary,
    ),
    bodyMedium: base.bodyMedium?.copyWith(
      fontSize: 14,
      height: 1.5,
      fontWeight: FontWeight.w400,
      color: AppColors.textSecondary,
    ),
    bodySmall: base.bodySmall?.copyWith(
      fontSize: 12,
      height: 1.5,
      fontWeight: FontWeight.w400,
      color: AppColors.textTertiary,
    ),
    // Label styles - buttons, badges, nav
    labelLarge: base.labelLarge?.copyWith(
      fontSize: 14,
      height: 1.2,
      fontWeight: FontWeight.w900,
      color: AppColors.white,
      letterSpacing: 0.5,
    ),
    labelMedium: base.labelMedium?.copyWith(
      fontSize: 12,
      height: 1.3,
      fontWeight: FontWeight.w700,
      color: AppColors.textSecondary,
      letterSpacing: 0.3,
    ),
    labelSmall: base.labelSmall?.copyWith(
      fontSize: 10,
      height: 1.2,
      fontWeight: FontWeight.w900,
      color: AppColors.textTertiary,
      letterSpacing: 0.1,
      textBaseline: TextBaseline.alphabetic,
    ),
  );
}

/// Typography constants matching frontend design system.
class AppTypography {
  AppTypography._();

  // Mobile typography sizes
  static const double heroMobile = 32;
  static const double sectionTitleMobile = 28;
  static const double cardTitleMobile = 18;
  static const double bodyMobile = 16;
  static const double captionMobile = 12;
  static const double buttonLabel = 14;
  static const double navLabel = 10;

  // Font weights matching frontend
  static const FontWeight black = FontWeight.w900;
  static const FontWeight extraBold = FontWeight.w800;
  static const FontWeight bold = FontWeight.w700;
  static const FontWeight semiBold = FontWeight.w600;
  static const FontWeight medium = FontWeight.w500;
  static const FontWeight regular = FontWeight.w400;

  // Letter spacing for uppercase labels
  static const double labelSpacing = 0.5;
  static const double navSpacing = 0.1;
  static const double tightSpacing = -0.5;
}
