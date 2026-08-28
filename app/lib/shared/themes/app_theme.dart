import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';
import '../../core/constants/dimensions.dart';
import 'text_themes.dart';

/// Builds the global DocLink Material theme matching frontend design system.
/// Aligned with doclink.life frontend (index.css, Tailwind config).
ThemeData getAppTheme() {
  final textTheme = getTextTheme();

  return ThemeData(
    useMaterial3: true,
    fontFamily: 'Inter',
    primaryColor: AppColors.docLinkBlue,
    scaffoldBackgroundColor: AppColors.bgSecondary,
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppColors.docLinkBlue,
      primary: AppColors.docLinkBlue,
      secondary: AppColors.docLinkGreen,
      surface: AppColors.bgPrimary,
      error: AppColors.errorRed,
      brightness: Brightness.light,
    ),
    textTheme: textTheme,
    appBarTheme: AppBarTheme(
      backgroundColor: AppColors.bgPrimary,
      foregroundColor: AppColors.textPrimary,
      elevation: 0,
      centerTitle: false,
      titleTextStyle: textTheme.titleLarge?.copyWith(
        color: AppColors.textPrimary,
        fontWeight: FontWeight.w900,
        letterSpacing: -0.5,
      ),
      iconTheme: const IconThemeData(
        color: AppColors.textPrimary,
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.bgPrimary,
      contentPadding: const EdgeInsets.symmetric(
        horizontal: AppDimensions.md,
        vertical: AppDimensions.sm,
      ),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
        borderSide: const BorderSide(color: AppColors.borderColor),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
        borderSide: const BorderSide(color: AppColors.borderColor),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
        borderSide: const BorderSide(color: AppColors.docLinkBlue, width: 2),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
        borderSide: const BorderSide(color: AppColors.errorRed),
      ),
      hintStyle: textTheme.bodyMedium?.copyWith(
        color: AppColors.textTertiary,
      ),
      labelStyle: textTheme.bodyMedium,
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: AppColors.docLinkBlue,
        foregroundColor: AppColors.white,
        minimumSize: const Size.fromHeight(48),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
        ),
        textStyle: textTheme.labelLarge?.copyWith(
          fontWeight: FontWeight.w900,
          letterSpacing: 0.5,
        ),
        elevation: 0,
        shadowColor: AppColors.shadowMd,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: AppColors.docLinkGreen,
        side: const BorderSide(
          color: AppColors.docLinkGreen,
          width: 2,
        ),
        minimumSize: const Size.fromHeight(48),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
        ),
        textStyle: textTheme.labelLarge?.copyWith(
          fontWeight: FontWeight.w900,
          letterSpacing: 0.5,
        ),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: AppColors.docLinkBlue,
        textStyle: textTheme.labelMedium?.copyWith(
          fontWeight: FontWeight.w900,
          letterSpacing: 0.5,
        ),
      ),
    ),
    cardTheme: CardThemeData(
      color: AppColors.cardBackground,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
        side: const BorderSide(color: AppColors.borderColor),
      ),
      margin: EdgeInsets.zero,
    ),
    dividerTheme: const DividerThemeData(
      color: AppColors.borderColor,
      thickness: 1,
      space: 1,
    ),
    floatingActionButtonTheme: FloatingActionButtonThemeData(
      backgroundColor: AppColors.docLinkBlue,
      foregroundColor: AppColors.white,
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
      ),
    ),
    bottomNavigationBarTheme: BottomNavigationBarThemeData(
      backgroundColor: AppColors.bgPrimary.withOpacity(0.96),
      selectedItemColor: AppColors.docLinkBlue,
      unselectedItemColor: AppColors.textSecondary,
      type: BottomNavigationBarType.fixed,
      elevation: 8,
      selectedLabelStyle: textTheme.labelSmall?.copyWith(
        fontWeight: FontWeight.w900,
        fontSize: 10,
        letterSpacing: 0.1,
      ),
      unselectedLabelStyle: textTheme.labelSmall?.copyWith(
        fontWeight: FontWeight.w900,
        fontSize: 10,
        letterSpacing: 0.1,
      ),
    ),
    iconTheme: const IconThemeData(
      color: AppColors.textSecondary,
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: AppColors.bgPrimary,
      contentTextStyle: textTheme.bodyMedium?.copyWith(
        color: AppColors.textPrimary,
        fontWeight: FontWeight.w900,
        fontSize: 11,
        letterSpacing: 0.08,
      ),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
      ),
      behavior: SnackBarBehavior.floating,
      elevation: 10,
    ),
  );
}
