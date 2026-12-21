import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/l10n/app_lang.dart';

/// Bottom navigation for the patient portal.
///
/// Mirrors `PatientMobileTabBar.jsx` and `.patient-bottom-tab-bar` in
/// `index.css`: a frosted bar holding a rounded "track"; the active tab is a
/// white raised pill. The tabs depend on the session, exactly as on the web:
///
/// - guest:     Home · Find Doctors · Elite
/// - signed in: Home · Find Doctors · Appointments · Health Passport · Profile
///
/// [currentIndex] and [onTabTap] use the dashboard's view indices
/// (0 home, 1 doctors, 2 elite, 3 appointments, 4 profile, 5 health passport).
class PatientMobileTabBar extends StatelessWidget {
  final int currentIndex;
  final Function(int) onTabTap;
  final bool isLoggedIn;

  const PatientMobileTabBar({
    super.key,
    required this.currentIndex,
    required this.onTabTap,
    this.isLoggedIn = false,
  });

  static const Color _blue = Color(0xFF38B6FF);
  static const Color _amber = Color(0xFFF59E0B);
  static const Color _slate400 = Color(0xFF94A3B8);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final tabs = <_Tab>[
      _Tab(0, 'Home'.tr, LucideIcons.home),
      const _Tab(1, 'Find Doctors', LucideIcons.search),
      if (!isLoggedIn) const _Tab(2, 'Elite', LucideIcons.star, amber: true),
      if (isLoggedIn) _Tab(3, 'Appointments'.tr, LucideIcons.calendar),
      if (isLoggedIn) const _Tab(5, 'Health Passport', LucideIcons.idCard),
      if (isLoggedIn) const _Tab(4, 'Profile', LucideIcons.user),
    ];

    return Container(
      decoration: BoxDecoration(
        color: isDark
            ? const Color(0xFF0F172A).withValues(alpha: 0.96)
            : Colors.white.withValues(alpha: 0.96),
        border: Border(
          top: BorderSide(
            color: isDark
                ? const Color(0xFF334155).withValues(alpha: 0.9)
                : const Color(0xFFE2E8F0).withValues(alpha: 0.95),
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: isDark
                ? Colors.black.withValues(alpha: 0.3)
                : const Color(0xFF0F172A).withValues(alpha: 0.06),
            blurRadius: 40,
            offset: const Offset(0, -10),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          // padding: 0.3rem 0.5rem
          padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 4.08),
          child: Center(
            heightFactor: 1,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 380.8), // 28rem
              child: Container(
                padding: const EdgeInsets.all(2.72), // 0.2rem
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF1E293B).withValues(alpha: 0.85)
                      : const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(11.9), // 0.875rem
                  border: Border.all(
                    color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                  ),
                ),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 34), // 2.5rem
                  child: IntrinsicHeight(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (var i = 0; i < tabs.length; i++) ...[
                          if (i > 0) const SizedBox(width: 2.72), // gap 0.2rem
                          Expanded(child: _buildTab(tabs[i], isDark)),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildTab(_Tab tab, bool isDark) {
    final isActive = currentIndex == tab.index;
    final accent = tab.amber ? _amber : _blue;
    final color = isActive ? accent : _slate400;
    final radius = BorderRadius.circular(8.5); // 0.625rem

    return Semantics(
      button: true,
      selected: isActive,
      label: tab.label.tr,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        decoration: BoxDecoration(
          color: isActive
              ? (isDark ? const Color(0xFF334155) : Colors.white)
              : Colors.transparent,
          borderRadius: radius,
          border: Border.all(
            color: isActive
                ? (isDark ? const Color(0xFF475569) : const Color(0xFFF1F5F9))
                : Colors.transparent,
          ),
          boxShadow: isActive
              ? [
                  BoxShadow(
                    color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                    blurRadius: 3,
                    offset: const Offset(0, 1),
                  ),
                  BoxShadow(
                    color: accent.withValues(alpha: tab.amber ? 0.12 : 0.08),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ]
              : const [],
        ),
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            borderRadius: radius,
            onTap: () => onTabTap(tab.index),
            child: Padding(
              // padding: 0.2rem 0.15rem
              padding: const EdgeInsets.symmetric(horizontal: 2.04, vertical: 2.72),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(tab.icon, size: 13.6, color: color), // 1rem
                  const SizedBox(height: 1.36), // gap 0.1rem
                  Text(
                    tab.label.tr.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 6.8, // 0.5rem
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.68, // 0.1em
                      height: 1,
                      color: color,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Tab {
  const _Tab(this.index, this.label, this.icon, {this.amber = false});

  final int index;
  final String label;
  final IconData icon;
  final bool amber;
}
