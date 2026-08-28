import 'package:flutter/material.dart';

/// DocLink brand colors exactly matching frontend design system.
/// Aligned with doclink.life frontend (index.css, Tailwind config).
class AppColors {
  AppColors._();

  // Primary brand colors from frontend
  static const Color docLinkBlue = Color(0xFF38B6FF);
  static const Color docLinkGreen = Color(0xFF7ED957);
  static const Color docLinkBlueDark = Color(0xFF2A9BDB);
  static const Color docLinkBlueHover = Color(0xFF2196F3);

  // Legacy / web-app aliases (used across the codebase)
  static const Color navy = Color(0xFF0F172A);
  static const Color primaryBlue = Color(0xFF1E40AF);
  static const Color secondaryGreen = Color(0xFF10B981);
  static const Color lightBackground = Color(0xFFF8FAFC);
  static const Color brandBlue = Color(0xFF0F73E0);
  static const Color deepBlue = Color(0xFF016ED7);
  static const Color accentCyan = Color(0xFF32D0F6);
  static const Color surfaceCyan = Color(0xFF4BC9F2);
  static const Color primaryBlueDark = deepBlue;
  static const Color primaryDarkNavy = navy;
  static const Color accentTeal = accentCyan;

  // Background colors (forced light theme from frontend)
  static const Color bgPrimary = Color(0xFFFFFFFF);
  static const Color bgSecondary = Color(0xFFF9FAFB);
  static const Color bgTertiary = Color(0xFFF3F4F6);

  // Text colors
  static const Color textPrimary = Color(0xFF111827);
  static const Color textSecondary = Color(0xFF6B7280);
  static const Color textTertiary = Color(0xFF9CA3AF);
  static const Color textDark = textPrimary;
  static const Color textGray = textSecondary;
  static const Color textLight = textTertiary;

  // Border colors
  static const Color borderColor = Color(0xFFE5E7EB);
  static const Color borderLight = Color(0xFFF3F4F6);
  static const Color borderGray = borderColor;

  // Shadow colors
  static const Color shadowSm = Color(0x0D000000);
  static const Color shadowMd = Color(0x1A000000);
  static const Color shadowLg = Color(0x26000000);

  // Accent colors
  static const Color accentLight = Color(0xFFE3F2FD);
  static const Color accentPrimary = Color(0xFF38B6FF);
  static const Color accentHover = Color(0xFF2196F3);
  static const Color lightBlueHighlight = Color(0xFFEFF6FF);
  static const Color primaryBlueLightLight = Color(0xFFDBEAFE);
  static const Color greenLight = Color(0xFFD1FAE5);
  static const Color redLight = Color(0xFFFEE2E2);
  static const Color purpleLight = Color(0xFFF5F3FF);
  static const Color mildGreen = greenLight;
  static const Color moderateAmber = Color(0xFFFEF3C7);
  static const Color severeRed = redLight;

  // Status colors
  static const Color errorRed = Color(0xFFEF4444);
  static const Color successGreen = Color(0xFF10B981);
  static const Color warningAmber = Color(0xFFF59E0B);
  static const Color infoBlue = Color(0xFF38B6FF);

  // Additional UI colors
  static const Color white = Color(0xFFFFFFFF);
  static const Color cardBackground = Color(0xFFFFFFFF);
  static const Color slate50 = Color(0xFFF8FAFC);
  static const Color slate100 = Color(0xFFF1F5F9);
  static const Color slate200 = Color(0xFFE2E8F0);
  static const Color slate400 = Color(0xFF94A3B8);
  static const Color slate500 = Color(0xFF64748B);
  static const Color slate900 = Color(0xFF0F172A);

  // Special purpose colors
  static const Color eliteGold = Color(0xFFFBBF24);
  static const Color verifiedGreen = secondaryGreen;
  static const Color disabledGray = Color(0xFFD1D5DB);
  static const Color footerCharcoal = Color(0xFF23272B);
  static const Color doctorPanelLight = Color(0xFFF4F7FA);
  static const Color patientPanelDark = deepBlue;
}
