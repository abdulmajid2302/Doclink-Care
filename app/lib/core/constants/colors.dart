import 'package:flutter/material.dart';

/// DocLink brand colors aligned with doclink.life reconstruction research.
class AppColors {
  AppColors._();

  // Report primary palette
  static const Color brandBlue = Color(0xFF0F73E0);
  static const Color deepBlue = Color(0xFF016ED7);
  static const Color accentCyan = Color(0xFF32D0F6);
  static const Color surfaceCyan = Color(0xFF4BC9F2);

  // Legacy aliases used across existing modules
  static const Color primaryBlue = brandBlue;
  static const Color primaryBlueDark = deepBlue;
  static const Color primaryDarkNavy = Color(0xFF23272B);
  static const Color secondaryGreen = Color(0xFF10b981);
  static const Color accentTeal = accentCyan;

  // Background Colors
  static const Color lightBackground = Color(0xFFF4F7FA);
  static const Color white = Color(0xFFFFFFFF);
  static const Color cardBackground = Color(0xFFFFFFFF);

  // Text Colors
  static const Color textDark = Color(0xFF1F2933);
  static const Color textGray = Color(0xFF6b7280);
  static const Color textLight = Color(0xFF9ca3af);

  // Border Colors
  static const Color borderGray = Color(0xFFe5e7eb);
  static const Color borderLight = Color(0xFFF3F4F6);

  // Status Colors
  static const Color errorRed = Color(0xFFef4444);
  static const Color successGreen = Color(0xFF059669);
  static const Color warningAmber = Color(0xFFf59e0b);

  // Accent surfaces
  static const Color lightBlueHighlight = Color(0xFFeff6ff);
  static const Color primaryBlueLightLight = Color(0xFFdbeafe);
  static const Color greenLight = Color(0xFFd1fae5);
  static const Color redLight = Color(0xFFfee2e2);
  static const Color purpleLight = Color(0xFFf5f3ff);
  static const Color footerCharcoal = Color(0xFF23272B);

  // UI States
  static const Color disabledGray = Color(0xFFd1d5db);

  // Role split panels (download section)
  static const Color doctorPanelLight = Color(0xFFF4F7FA);
  static const Color patientPanelDark = deepBlue;
}
