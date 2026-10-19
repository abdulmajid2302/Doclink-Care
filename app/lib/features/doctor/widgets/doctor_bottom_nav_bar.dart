import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_dimensions.dart';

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
        // Web mobile nav bar: `bg-white/95 backdrop-blur-md border-t
        // border-gray-100 px-1 pt-1 shadow-[0_-8px_30px_rgba(0,0,0,0.06)]`
        color: isDark
            ? AppColors.cardDark
            : Colors.white.withValues(alpha: 0.95),
        border: Border(
          top: BorderSide(
            color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
            width: 1,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.25 : 0.06),
            blurRadius: 30,
            offset: const Offset(0, -8),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 58,
          child: Row(
            children: items.map((item) {
              final tab = item.$1;
              final icon = item.$2;
              final label = item.$3;
              final isActive = tab == activeTab;

              // Web's only mobile bottom-nav recipe
              // (`AssistantDashboardLayout.MobileBottomNavItem`) — the doctor
              // portal is desktop-only on the web, so it has no bottom nav of
              // its own. Ported with the doctor portal's `#38b6ff` accent:
              //
              //   item      `flex-1 flex-col items-center justify-center gap-1
              //               py-2 px-1 rounded-2xl min-h-[58px]`
              //   active    `text-[#7ed957] bg-[#7ed957]/12 shadow-sm`
              //   icon chip `p-1.5 rounded-xl` + `bg-[#7ed957]/15` when active
              //   label     `text-[8px] font-black uppercase tracking-wide`
              return Expanded(
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () => _onTabSelected(context, tab),
                    splashColor: AppColors.primary.withValues(alpha: 0.1),
                    highlightColor: Colors.transparent,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 3.4,
                        vertical: 6.8,
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(5.1),
                            decoration: BoxDecoration(
                              color: isActive
                                  ? AppColors.primary.withValues(alpha: 0.15)
                                  : Colors.transparent,
                              borderRadius:
                                  BorderRadius.circular(AppDimensions.radiusXl),
                            ),
                            child: Icon(
                              icon,
                              size: 17,
                              color: isActive
                                  ? AppColors.primary
                                  : (isDark
                                      ? AppColors.slate400
                                      : AppColors.slate400),
                            ),
                          ),
                          const SizedBox(height: 3.4),
                          Text(
                            label.toUpperCase(),
                            style: TextStyle(
                              fontSize: 8,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.2,
                              height: 1,
                              color: isActive
                                  ? AppColors.primary
                                  : AppColors.slate400,
                            ),
                          ),
                        ],
                      ),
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
