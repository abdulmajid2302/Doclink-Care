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

    return Container(
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        border: Border(
          top: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
            width: 1.0,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.35 : 0.05),
            blurRadius: 20,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 60,
          child: Row(
            children: List.generate(tabs.length, (index) {
              final tab = tabs[index];
              final isActive = currentIndex == index;
              final isAmber = tab['isAmber'] == true;

              final Color activeColor =
                  isAmber ? AppColors.elite : AppColors.primary;
              final Color inactiveColor =
                  isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B);

              return Expanded(
                child: InkWell(
                  onTap: () => onTabTap(index),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        curve: Curves.easeOutCubic,
                        padding: EdgeInsets.symmetric(
                          horizontal: isActive ? 16 : 0,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: isActive
                              ? activeColor.withValues(alpha: isDark ? 0.18 : 0.1)
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Icon(
                          tab['icon'] as IconData,
                          size: 20,
                          color: isActive ? activeColor : inactiveColor,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        tab['label'] as String,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: isActive ? FontWeight.w900 : FontWeight.w700,
                          letterSpacing: 0.4,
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
    );
  }
}
