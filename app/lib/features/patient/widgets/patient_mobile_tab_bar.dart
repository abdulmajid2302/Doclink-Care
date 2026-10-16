import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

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
            width: 1,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.05),
            blurRadius: 10,
            offset: const Offset(0, -3),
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

              final Color activeColor = isAmber
                  ? const Color(0xFFF59E0B)
                  : const Color(0xFF38B6FF);
              final Color inactiveColor = isDark
                  ? const Color(0xFF64748B)
                  : const Color(0xFF94A3B8);

              return Expanded(
                child: GestureDetector(
                  onTap: () => onTabTap(index),
                  behavior: HitTestBehavior.opaque,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        tab['icon'] as IconData,
                        size: 20,
                        color: isActive ? activeColor : inactiveColor,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        tab['label'] as String,
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8,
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
