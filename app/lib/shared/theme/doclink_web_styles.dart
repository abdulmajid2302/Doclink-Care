import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';

/// Design tokens mirrored from doclink.life frontend (Tailwind / index.css).
abstract final class DocLinkWebStyles {
  static const double radius2Rem = 32;
  static const double radius3Rem = 48;
  static const double radiusXl = 24;
  static const double radiusLg = 16;

  static const Color slate50 = Color(0xFFF8FAFC);
  static const Color slate100 = Color(0xFFF1F5F9);
  static const Color slate200 = Color(0xFFE2E8F0);
  static const Color slate400 = Color(0xFF94A3B8);
  static const Color slate500 = Color(0xFF64748B);
  static const Color slate900 = Color(0xFF0F172A);

  static List<BoxShadow> get blueGlow => [
        BoxShadow(
          color: AppColors.docLinkBlue.withValues(alpha: 0.35),
          blurRadius: 50,
          offset: const Offset(0, 20),
          spreadRadius: -10,
        ),
      ];

  static List<BoxShadow> get cardShadow => [
        BoxShadow(
          color: AppColors.navy.withValues(alpha: 0.05),
          blurRadius: 24,
          offset: const Offset(0, 8),
        ),
      ];

  static List<BoxShadow> get tabBarShadow => [
        BoxShadow(
          color: AppColors.navy.withValues(alpha: 0.06),
          blurRadius: 40,
          offset: const Offset(0, -10),
        ),
      ];

  static TextStyle labelCaps(BuildContext context, {Color? color, double size = 8}) {
    return TextStyle(
      fontSize: size,
      fontWeight: FontWeight.w900,
      letterSpacing: 1.6,
      height: 1,
      color: color ?? slate400,
    );
  }

  static TextStyle sectionTitle(BuildContext context) {
    return Theme.of(context).textTheme.headlineSmall?.copyWith(
          fontWeight: FontWeight.w900,
          color: slate900,
          letterSpacing: -0.5,
          height: 1,
        ) ??
        const TextStyle(
          fontSize: 28,
          fontWeight: FontWeight.w900,
          color: slate900,
          height: 1,
        );
  }
}
