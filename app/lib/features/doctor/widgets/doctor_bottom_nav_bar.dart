import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';

enum DoctorNavTab {
  home,
  appointments,
  patients,
  clinics,
  profile,
}

class DoctorBottomNavBar extends StatelessWidget {
  final DoctorNavTab activeTab;

  const DoctorBottomNavBar({
    super.key,
    required this.activeTab,
  });

  void _onTabSelected(BuildContext context, DoctorNavTab tab) {
    if (tab == activeTab) return;

    switch (tab) {
      case DoctorNavTab.home:
        context.go('/doctor/home');
        break;
      case DoctorNavTab.appointments:
        context.go('/doctor/appointments');
        break;
      case DoctorNavTab.patients:
        context.go('/doctor/patients');
        break;
      case DoctorNavTab.clinics:
        context.go('/doctor/clinics');
        break;
      case DoctorNavTab.profile:
        context.go('/doctor/profile');
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final items = [
      (DoctorNavTab.home, LucideIcons.layoutDashboard, 'Home'),
      (DoctorNavTab.appointments, LucideIcons.calendarCheck, 'Appts'),
      (DoctorNavTab.patients, LucideIcons.users, 'Patients'),
      (DoctorNavTab.clinics, LucideIcons.building2, 'Clinics'),
      (DoctorNavTab.profile, LucideIcons.userCheck, 'Profile'),
    ];

    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        border: Border(
          top: BorderSide(
            color: isDark ? Colors.white10 : Colors.black.withValues(alpha: 0.06),
            width: 1,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.25 : 0.05),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 64,
          child: Row(
            children: items.map((item) {
              final tab = item.$1;
              final icon = item.$2;
              final label = item.$3;
              final isActive = tab == activeTab;

              return Expanded(
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () => _onTabSelected(context, tab),
                    splashColor: AppColors.secondary.withValues(alpha: 0.1),
                    highlightColor: Colors.transparent,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                          decoration: BoxDecoration(
                            color: isActive
                                ? AppColors.secondary.withValues(alpha: 0.12)
                                : Colors.transparent,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(
                            icon,
                            size: 20,
                            color: isActive ? AppColors.secondary : AppColors.textMuted,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          label.toUpperCase(),
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: isActive ? FontWeight.w900 : FontWeight.w700,
                            letterSpacing: 0.8,
                            color: isActive ? AppColors.secondary : AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ),
      ),
    );
  }
}
