import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class AdminDashboardScreen extends StatelessWidget {
  const AdminDashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      appBar: AppBar(
        // Web heading: `text-3xl font-black tracking-tight` (AppBar-sized down)
        title: Text('Admin Dashboard'.toUpperCase(), style: const TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, letterSpacing: -0.34)),
        actions: [
          IconButton(icon: const Icon(LucideIcons.bell, size: 20), onPressed: () {}),
          IconButton(icon: const Icon(LucideIcons.logOut, size: 20), onPressed: () {}),
        ],
      ),
      body: SingleChildScrollView(
        // Web page padding: `px-4 py-6 sm:py-8` -> 13.6 / 20.4 on phone
        padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 20.4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Stats — web grid `gap-3 sm:gap-6`
            Row(
              children: [
                _buildStatCard(icon: LucideIcons.stethoscope, value: '156', label: 'Total\nDoctors', color: AppColors.primary, isDark: isDark),
                const SizedBox(width: 10.2),
                _buildStatCard(icon: LucideIcons.clock, value: '12', label: 'Pending\nVerification', color: AppColors.warning, isDark: isDark),
              ],
            ),
            const SizedBox(height: 10.2),
            Row(
              children: [
                _buildStatCard(icon: LucideIcons.users, value: '2,847', label: 'Total\nPatients', color: AppColors.secondary, isDark: isDark),
                const SizedBox(width: 10.2),
                _buildStatCard(icon: LucideIcons.calendarCheck, value: '1,234', label: 'Total\nAppointments', color: AppColors.elite, isDark: isDark),
              ],
            ),
            const SizedBox(height: 20.4),

            // Quick actions — web micro-label recipe:
            // `text-[10px] font-black uppercase tracking-widest text-gray-400`
            Text('Quick Actions'.toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0, color: isDark ? AppColors.textDarkSecondary : AppColors.textMuted)),
            const SizedBox(height: 10.2),
            _buildActionItem(icon: LucideIcons.stethoscope, label: 'Manage Doctors', color: AppColors.primary, isDark: isDark),
            _buildActionItem(icon: LucideIcons.users, label: 'Manage Patients', color: AppColors.secondary, isDark: isDark),
            _buildActionItem(icon: LucideIcons.barChart3, label: 'Analytics', color: AppColors.elite, isDark: isDark),
            _buildActionItem(icon: LucideIcons.megaphone, label: 'Broadcast', color: AppColors.primary, isDark: isDark),
            _buildActionItem(icon: LucideIcons.star, label: 'Reviews', color: AppColors.warning, isDark: isDark),
            _buildActionItem(icon: LucideIcons.shield, label: 'Security', color: AppColors.error, isDark: isDark),
          ],
        ),
      ),
      bottomNavigationBar: _buildBottomNavBar(isDark),
    );
  }

  Widget _buildStatCard({required IconData icon, required String value, required String label, required Color color, required bool isDark}) {
    // Web stat card: `bg-white p-4 rounded-2xl shadow-lg shadow-slate-200/40
    // border border-gray-100`, icon box `p-2 rounded-xl`, icon `h-5 w-5`,
    // label `text-[9px] font-black uppercase tracking-widest text-gray-400`,
    // value `text-lg font-black`
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(13.6),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
          ),
          boxShadow: AppColors.shadowElevated,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 30.6, height: 30.6,
              decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
              child: Icon(icon, color: color, size: 17),
            ),
            const SizedBox(height: 6.8),
            Text(value, style: TextStyle(fontSize: 15.3, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
            const SizedBox(height: 3.4),
            Text(label, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 0.9, color: isDark ? AppColors.textDarkSecondary : AppColors.textMuted, height: 1.3)),
          ],
        ),
      ),
    );
  }

  Widget _buildActionItem({required IconData icon, required String label, required Color color, required bool isDark}) {
    // Web quick-management tiles: `p-4 rounded-2xl`, title `text-xs
    // font-black uppercase tracking-tighter`, icon `h-6 w-6 opacity-40`
    return Container(
      margin: const EdgeInsets.only(bottom: 10.2),
      padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 13.6),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
        border: Border.all(
          color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
        ),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Row(
        children: [
          Container(
            width: 37.4, height: 37.4,
            decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
            child: Icon(icon, color: color, size: 17),
          ),
          const SizedBox(width: 13.6),
          Expanded(child: Text(label, style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, letterSpacing: -0.51, color: isDark ? AppColors.textDarkPrimary : AppColors.slate900))),
          const Icon(LucideIcons.chevronRight, size: 13.6, color: AppColors.textMuted),
        ],
      ),
    );
  }

  Widget _buildBottomNavBar(bool isDark) {
    // Web MobileBottomNavItem: `min-h-[58px] gap-1`, icon `w-5 h-5`,
    // label `text-[8px] font-black uppercase tracking-wide leading-none`
    final items = [
      (LucideIcons.layoutDashboard, 'Dashboard', true),
      (LucideIcons.stethoscope, 'Doctors', false),
      (LucideIcons.users, 'Patients', false),
      (LucideIcons.barChart3, 'Analytics', false),
      (LucideIcons.settings, 'More', false),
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
                  Icon(item.$1, size: 17, color: item.$3 ? AppColors.primary : AppColors.textMuted),
                  const SizedBox(height: 3.4),
                  Text(item.$2.toUpperCase(), style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, letterSpacing: 0.2, color: item.$3 ? AppColors.primary : AppColors.textMuted)),
                ],
              ),
            )).toList(),
          ),
        ),
      ),
    );
  }
}
