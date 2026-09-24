import 'package:flutter/material.dart';

class AppDimensions {
  AppDimensions._();

  // Border radius matching webapp
  static const double radiusSm = 8.0;
  static const double radiusMd = 12.0;
  static const double radiusLg = 16.0;
  static const double radiusXl = 20.0;
  static const double radiusXxl = 24.0;
  static const double radiusCard = 28.0;
  static const double radiusFull = 999.0;

  // Spacing
  static const double spacingXs = 4.0;
  static const double spacingSm = 8.0;
  static const double spacingMd = 12.0;
  static const double spacingLg = 16.0;
  static const double spacingXl = 20.0;
  static const double spacingXxl = 24.0;
  static const double spacingXxxl = 32.0;

  // Padding
  static const double paddingSm = 8.0;
  static const double paddingMd = 12.0;
  static const double paddingLg = 16.0;
  static const double paddingXl = 20.0;
  static const double paddingXxl = 24.0;

  // Icon sizes
  static const double iconSm = 16.0;
  static const double iconMd = 20.0;
  static const double iconLg = 24.0;
  static const double iconXl = 32.0;
  static const double iconXxl = 48.0;

  // Font sizes (matching webapp)
  static const double fontXs = 10.0;
  static const double fontSm = 12.0;
  static const double fontMd = 14.0;
  static const double fontLg = 16.0;
  static const double fontXl = 18.0;
  static const double fontXxl = 20.0;
  static const double fontXxxl = 24.0;
  static const double fontDisplay = 32.0;
  static const double fontHero = 40.0;

  // Label style (matching webapp uppercase tracking-widest)
  static const double labelSize = 10.0;
  static const double letterSpacing = 1.5;

  // Button heights
  static const double buttonHeight = 48.0;
  static const double buttonHeightLg = 56.0;

  // Card widths
  static const double maxCardWidth = 450.0;
  static const double maxAuthCardWidth = 450.0;
  static const double maxSignupCardWidth = 550.0;

  // Mobile breakpoint
  static const double mobileBreakpoint = 640.0;
  static const double tabletBreakpoint = 1024.0;
  static const double desktopBreakpoint = 1280.0;

  // Duration
  static const Duration animationDuration = Duration(milliseconds: 300);
  static const Duration splashDuration = Duration(seconds: 4);
  static const Duration pageTransition = Duration(milliseconds: 400);
}
