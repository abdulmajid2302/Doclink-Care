import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  // Brand colors matching webapp
  static const Color primary = Color(0xFF38B6FF);
  static const Color secondary = Color(0xFF7ED957);
  static const Color emergency = Color(0xFFEF4444);
  static const Color elite = Color(0xFFF59E0B);

  // Background
  static const Color backgroundLight = Color(0xFFF8FAFC);
  static const Color backgroundDark = Color(0xFF020617);

  // Card
  static const Color cardLight = Colors.white;
  static const Color cardDark = Color(0xFF0F172A);

  // Text
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textSecondary = Color(0xFF64748B);
  static const Color textMuted = Color(0xFF94A3B8);

  // Dark text
  static const Color textDarkPrimary = Color(0xFFF1F5F9);
  static const Color textDarkSecondary = Color(0xFF94A3B8);

  // Borders
  static const Color borderLight = Color(0xFFE2E8F0);
  static const Color borderDark = Color(0xFF1E293B);

  // Status
  static const Color success = Color(0xFF22C55E);
  static const Color warning = Color(0xFFF59E0B);
  static const Color error = Color(0xFFEF4444);
  static const Color info = Color(0xFF3B82F6);

  // ---------------------------------------------------------------------------
  // Extended palette — mirrors the web frontend (Tailwind tokens)
  // ---------------------------------------------------------------------------

  // Brand interaction states
  static const Color primaryHover = Color(0xFF2A9DE6);
  static const Color primaryLight = Color(0xFFE6F5FF);
  static const Color secondaryHover = Color(0xFF6BC24A);
  static const Color secondaryLight = Color(0xFFF2FCE8);

  // Deep neutrals
  static const Color dark900 = Color(0xFF0F172A);
  static const Color dark800 = Color(0xFF1E293B);
  static const Color dark950 = Color(0xFF020617);

  // Tailwind slate scale
  static const Color slate50 = Color(0xFFF8FAFC);
  static const Color slate100 = Color(0xFFF1F5F9);
  static const Color slate200 = Color(0xFFE2E8F0);
  static const Color slate300 = Color(0xFFCBD5E1);
  static const Color slate400 = Color(0xFF94A3B8);
  static const Color slate500 = Color(0xFF64748B);
  static const Color slate600 = Color(0xFF475569);
  static const Color slate700 = Color(0xFF334155);
  static const Color slate800 = Color(0xFF1E293B);
  static const Color slate900 = Color(0xFF0F172A);
  static const Color slate950 = Color(0xFF020617);

  // Accents
  static const Color amber = Color(0xFFF59E0B);
  static const Color emerald = Color(0xFF10B981);
  static const Color red600 = Color(0xFFDC2626);
  static const Color violet = Color(0xFF8B5CF6);

  // Status surfaces (soft pill backgrounds + readable text)
  static const Color successSurface = Color(0xFFDCFCE7);
  static const Color successText = Color(0xFF16A34A);
  static const Color dangerSurface = Color(0xFFFEE2E2);
  static const Color dangerText = Color(0xFFDC2626);
  static const Color warningSurface = Color(0xFFFEF3C7);
  static const Color warningText = Color(0xFFB45309);
  static const Color infoSurface = Color(0xFFDBEAFE);
  static const Color infoText = Color(0xFF2563EB);

  // Card borders (web: border-slate-100 / dark:border-slate-800)
  static const Color cardBorderLight = Color(0xFFF1F5F9);
  static const Color cardBorderDark = Color(0xFF1E293B);

  // ---------------------------------------------------------------------------
  // Elevation / shadow tokens — exact Tailwind shadow values used on the web
  // (`shadow-sm`, `shadow` (default), `shadow-md`, `shadow-lg`, `shadow-2xl`)
  // ---------------------------------------------------------------------------
  /// Tailwind `shadow-sm`
  static const List<BoxShadow> shadowSoft = [
    BoxShadow(color: Color(0x0D000000), blurRadius: 2, offset: Offset(0, 1)),
  ];

  /// Tailwind `shadow` (default) — the web's most-used elevation (859 uses)
  static const List<BoxShadow> shadowCard = [
    BoxShadow(
        color: Color(0x1A000000),
        blurRadius: 3,
        spreadRadius: -1,
        offset: Offset(0, 1)),
    BoxShadow(
        color: Color(0x1A000000), blurRadius: 2, spreadRadius: -1, offset: Offset(0, 1)),
  ];

  /// Tailwind `shadow-md`
  static const List<BoxShadow> shadowMedium = [
    BoxShadow(
        color: Color(0x1A000000),
        blurRadius: 6,
        spreadRadius: -1,
        offset: Offset(0, 4)),
    BoxShadow(
        color: Color(0x1A000000),
        blurRadius: 4,
        spreadRadius: -2,
        offset: Offset(0, 2)),
  ];

  /// Tailwind `shadow-lg`
  static const List<BoxShadow> shadowElevated = [
    BoxShadow(
        color: Color(0x1A000000),
        blurRadius: 15,
        spreadRadius: -3,
        offset: Offset(0, 10)),
    BoxShadow(
        color: Color(0x1A000000),
        blurRadius: 6,
        spreadRadius: -4,
        offset: Offset(0, 4)),
  ];

  /// Tailwind `shadow-xl`
  static const List<BoxShadow> shadowDeep = [
    BoxShadow(
        color: Color(0x1A000000),
        blurRadius: 25,
        spreadRadius: -5,
        offset: Offset(0, 20)),
    BoxShadow(
        color: Color(0x1A000000),
        blurRadius: 10,
        spreadRadius: -6,
        offset: Offset(0, 8)),
  ];

  /// Tailwind `shadow-2xl` (used by every modal on the web)
  static const List<BoxShadow> shadowModal = [
    BoxShadow(
        color: Color(0x40000000),
        blurRadius: 50,
        spreadRadius: -12,
        offset: Offset(0, 25)),
  ];
  static const List<BoxShadow> glowPrimary = [
    BoxShadow(color: Color(0x5938B6FF), blurRadius: 24, offset: Offset(0, 10)),
  ];
  static const List<BoxShadow> glowSecondary = [
    BoxShadow(color: Color(0x4D7ED957), blurRadius: 24, offset: Offset(0, 10)),
  ];

  // Gradient
  static const LinearGradient primaryGradient = LinearGradient(
    colors: [Color(0xFF38B6FF), Color(0xFF0090FF)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient secondaryGradient = LinearGradient(
    colors: [Color(0xFF7ED957), Color(0xFF4CAF50)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient eliteGradient = LinearGradient(
    colors: [Color(0xFFF59E0B), Color(0xFFD97706)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient emergencyGradient = LinearGradient(
    colors: [Color(0xFFEF4444), Color(0xFFDC2626)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient doctorCardGradient = LinearGradient(
    colors: [Color(0xFF38B6FF), Color(0xFF0066CC)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient patientCardGradient = LinearGradient(
    colors: [Color(0xFF7ED957), Color(0xFF2E7D32)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  static const LinearGradient darkCardGradient = LinearGradient(
    colors: [Color(0xFF1E293B), Color(0xFF0F172A)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}
