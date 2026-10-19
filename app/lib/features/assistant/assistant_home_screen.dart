import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class AssistantHomeScreen extends StatelessWidget {
  const AssistantHomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final hour = DateTime.now().hour;
    final greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      body: Column(
        children: [
          // Header — web layout header: `h-14 px-3 border-b border-gray-100`
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 8),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              border: Border(
                bottom: BorderSide(
                  color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
                ),
              ),
              boxShadow: AppColors.shadowSoft,
            ),
            child: SafeArea(
              bottom: false,
              child: Row(
                children: [
                  // Web profile avatar: `w-9 h-9 rounded-xl` gradient box
                  Container(
                    width: 30.6, height: 30.6,
                    decoration: BoxDecoration(gradient: AppColors.secondaryGradient, borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                    child: const Icon(LucideIcons.layoutDashboard, color: Colors.white, size: 17),
                  ),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Web brand: `text-sm font-black`
                        Text('$greeting 👋', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
                        // Web sub-label: `text-[8px] font-black uppercase
                        // tracking-widest text-gray-400`
                        const Text('Clinic Desk', style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: AppColors.textMuted)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          Expanded(
            child: SingleChildScrollView(
              // Web page padding: `p-4 sm:p-8` -> 13.6 on phone
              padding: const EdgeInsets.all(13.6),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Stats — web grid `gap-4`
                  Row(
                    children: [
                      _buildStatCard(icon: LucideIcons.calendarCheck, value: '8', label: "Today's\nAppointments", color: AppColors.primary, isDark: isDark),
                      const SizedBox(width: 13.6),
                      _buildStatCard(icon: LucideIcons.users, value: '34', label: 'Total\nPatients', color: AppColors.secondary, isDark: isDark),
                    ],
                  ),
                  const SizedBox(height: 20.4),

                  // Quick actions — web micro-label recipe:
                  // `text-[10px] font-black uppercase tracking-widest text-gray-400`
                  Text('Quick Actions'.toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: isDark ? AppColors.textDarkSecondary : AppColors.textMuted)),
                  const SizedBox(height: 10.2),
                  _buildActionCard(icon: LucideIcons.userPlus, label: 'Walk-in Registration', description: 'Register walk-in patients', color: AppColors.primary, isDark: isDark),
                  _buildActionCard(icon: LucideIcons.clock, label: 'Fixed Slots', description: 'View and book available slots', color: AppColors.secondary, isDark: isDark),
                  _buildActionCard(icon: LucideIcons.calendarDays, label: 'Appointments', description: 'Manage all appointments', color: AppColors.elite, isDark: isDark),
                ],
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: _buildBottomNavBar(isDark),
    );
  }

  Widget _buildStatCard({required IconData icon, required String value, required String label, required Color color, required bool isDark}) {
    // Web StatCard: `bg-white rounded-[1.75rem] p-6 border border-gray-100
    // shadow-sm`, icon box `w-12 h-12 rounded-2xl shadow-lg shadow-black/5`,
    // value `text-3xl font-black`, label `text-sm font-bold text-gray-500 mt-1`
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(20.4),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(23.8),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
          ),
          boxShadow: AppColors.shadowSoft,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 40.8, height: 40.8,
              // Web: `shadow-lg shadow-black/5`
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.09),
                borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                boxShadow: const [
                  BoxShadow(
                      color: Color(0x0D000000),
                      blurRadius: 15,
                      spreadRadius: -3,
                      offset: Offset(0, 10)),
                  BoxShadow(
                      color: Color(0x0D000000),
                      blurRadius: 6,
                      spreadRadius: -4,
                      offset: Offset(0, 4)),
                ],
              ),
              child: Icon(icon, color: color, size: 17),
            ),
            const SizedBox(height: 17),
            Text(value, style: TextStyle(fontSize: 25.5, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
            const SizedBox(height: 3.4),
            Text(label, style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: isDark ? AppColors.textDarkSecondary : AppColors.slate500, height: 1.3)),
          ],
        ),
      ),
    );
  }

  Widget _buildActionCard({required IconData icon, required String label, required String description, required Color color, required bool isDark}) {
    // Web QuickAction: `p-4 border border-gray-100 rounded-2xl gap-4`,
    // icon box `w-11 h-11 rounded-xl`, label `font-black text-slate-800
    // text-sm`, desc `text-xs text-gray-400`, arrow `w-4`, list `space-y-2`
    return Container(
      margin: const EdgeInsets.only(bottom: 6.8),
      padding: const EdgeInsets.all(13.6),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
        border: Border.all(
          color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 37.4, height: 37.4,
            // Web: `style={{ background: color + '15' }}` (0x15/255)
            decoration: BoxDecoration(color: color.withValues(alpha: 0.082), borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
            child: Icon(icon, color: color, size: 17),
          ),
          const SizedBox(width: 13.6),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.slate800)),
                const SizedBox(height: 2),
                Text(description, style: TextStyle(fontSize: 10.2, color: isDark ? AppColors.textDarkSecondary : AppColors.textMuted)),
              ],
            ),
          ),
          const Icon(LucideIcons.chevronRight, size: 13.6, color: AppColors.textMuted),
        ],
      ),
    );
  }

  Widget _buildBottomNavBar(bool isDark) {
    // Web MobileBottomNavItem: `min-h-[58px] gap-1`, icon `w-5 h-5`,
    // label `text-[8px] font-black uppercase tracking-wide leading-none`
    final items = [
      (LucideIcons.home, 'Home', true),
      (LucideIcons.userPlus, 'Walk-in', false),
      (LucideIcons.clock, 'Slots', false),
      (LucideIcons.calendar, 'Appointments', false),
      (LucideIcons.settings, 'Settings', false),
    ];
    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        border: Border(
          top: BorderSide(
            color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
          ),
        ),
        boxShadow: AppColors.shadowSoft,
      ),
      child: SafeArea(
        child: SizedBox(
          height: 58,
          child: Row(
            children: items.map((item) => Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(item.$1, size: 17, color: item.$3 ? AppColors.secondary : AppColors.textMuted),
                  const SizedBox(height: 3.4),
                  Text(item.$2.toUpperCase(), style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, letterSpacing: 0.2, color: item.$3 ? AppColors.secondary : AppColors.textMuted)),
                ],
              ),
            )).toList(),
          ),
        ),
      ),
    );
  }
}
