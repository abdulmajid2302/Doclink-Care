import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';

class PatientMobileTabBar extends StatelessWidget {
  final int currentIndex;
  final Function(int) onTabTap;

  const PatientMobileTabBar({
    super.key,
    required this.currentIndex,
    required this.onTabTap,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final tabs = [
      {'label': 'HOME', 'icon': LucideIcons.home},
      {'label': 'DOCTORS', 'icon': LucideIcons.search},
      {'label': 'ELITE', 'icon': LucideIcons.star, 'isAmber': true},
      {'label': 'BOOKINGS', 'icon': LucideIcons.calendar},
      {'label': 'PROFILE', 'icon': LucideIcons.user},
    ];

    // Web: `.patient-bottom-tab-bar` (index.css:631) — fixed bar, rgba(255,255,255,.96)
    // background, 1px top border rgba(226,232,240,.95), `0 -10px 40px rgba(15,23,42,.06)`,
    // padding `0.3rem 0.5rem` -> 2.55 / 4.25 on phone.
    return Container(
      padding: const EdgeInsets.fromLTRB(4.25, 2.55, 4.25, 2.55),
      decoration: BoxDecoration(
        color: isDark
            ? AppColors.slate900.withValues(alpha: 0.96)
            : Colors.white.withValues(alpha: 0.96),
        border: Border(
          top: BorderSide(
            color: isDark
                ? AppColors.slate700.withValues(alpha: 0.9)
                : AppColors.slate200.withValues(alpha: 0.95),
            width: 1,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: (isDark ? Colors.black : AppColors.slate900)
                .withValues(alpha: isDark ? 0.3 : 0.06),
            blurRadius: 40,
            offset: const Offset(0, -10),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        // Web: `.__track` — max-width 28rem, padding 0.2rem, radius 0.875rem,
        // bg slate-50, 1px slate-200 border, inset white highlight.
        child: Container(
          padding: const EdgeInsets.all(1.7),
          decoration: BoxDecoration(
            color: isDark
                ? AppColors.slate800.withValues(alpha: 0.85)
                : AppColors.slate50,
            borderRadius: BorderRadius.circular(11.9),
            border: Border.all(color: isDark ? AppColors.slate700 : AppColors.slate200),
            boxShadow: [
              BoxShadow(
                color: Colors.white.withValues(alpha: isDark ? 0.04 : 0.7),
                blurRadius: 0,
                offset: const Offset(0, 1),
              ),
            ],
          ),
          child: SizedBox(
            // Web `.__inner { min-height: 2.5rem }` -> 34.
            height: 34,
            child: Row(
              // Web `.__inner { gap: 0.2rem }` -> 1.7.
              spacing: 1.7,
              children: List.generate(tabs.length, (index) {
                final tab = tabs[index];
                final isActive = currentIndex == index;
                final isAmber = tab['isAmber'] == true;

                final Color activeColor =
                    isAmber ? AppColors.elite : AppColors.primary;
                final Color inactiveColor =
                    isDark ? AppColors.slate400 : AppColors.slate400;

                return Expanded(
                  child: GestureDetector(
                    onTap: () => onTabTap(index),
                    behavior: HitTestBehavior.opaque,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        // Web `.__tab` active: white bg, slate-100 border,
                        // `0 1px 3px rgba(15,23,42,.08), 0 4px 12px rgba(56,182,255,.08)`
                        // (amber: `rgba(245,158,11,.12)` second layer).
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 220),
                          curve: Curves.easeOutCubic,
                          padding: const EdgeInsets.symmetric(
                              horizontal: 1.275, vertical: 1.7),
                          decoration: BoxDecoration(
                            color: isActive
                                ? (isDark ? AppColors.slate700 : Colors.white)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(8.5),
                            border: Border.all(
                              color: isActive
                                  ? (isDark
                                      ? AppColors.slate600
                                      : AppColors.slate100)
                                  : Colors.transparent,
                            ),
                            boxShadow: isActive
                                ? [
                                    BoxShadow(
                                      color: AppColors.slate900
                                          .withValues(alpha: 0.08),
                                      blurRadius: 3,
                                      offset: const Offset(0, 1),
                                    ),
                                    BoxShadow(
                                      color: activeColor
                                          .withValues(alpha: isAmber ? 0.12 : 0.08),
                                      blurRadius: 12,
                                      offset: const Offset(0, 4),
                                    ),
                                  ]
                                : null,
                          ),
                          child: Icon(
                            tab['icon'] as IconData,
                            // Web `.__icon { width: 1rem }` -> 13.6.
                            size: 13.6,
                            color: isActive ? activeColor : inactiveColor,
                          ),
                        ),
                        // Web `.__tab { gap: 0.1rem }` -> 1.36.
                        const SizedBox(height: 1.36),
                        Text(
                          tab['label'] as String,
                          style: TextStyle(
                            // Web `.__label { font-size: .5rem; letter-spacing: .1em }`.
                            fontSize: 6.8,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.68,
                            color: isActive ? activeColor : inactiveColor,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ),
          ),
        ),
      ),
    );
  }
}
