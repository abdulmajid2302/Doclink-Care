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
        title: Text('Admin Dashboard'.toUpperCase(), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 1.5)),
        actions: [
          IconButton(icon: const Icon(LucideIcons.bell, size: 20), onPressed: () {}),
          IconButton(icon: const Icon(LucideIcons.logOut, size: 20), onPressed: () {}),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppDimensions.paddingLg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Stats
            Row(
              children: [
                _buildStatCard(icon: LucideIcons.stethoscope, value: '156', label: 'Total\nDoctors', color: AppColors.primary, isDark: isDark),
                const SizedBox(width: 12),
                _buildStatCard(icon: LucideIcons.clock, value: '12', label: 'Pending\nVerification', color: AppColors.warning, isDark: isDark),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                _buildStatCard(icon: LucideIcons.users, value: '2,847', label: 'Total\nPatients', color: AppColors.secondary, isDark: isDark),
                const SizedBox(width: 12),
                _buildStatCard(icon: LucideIcons.calendarCheck, value: '1,234', label: 'Total\nAppointments', color: AppColors.elite, isDark: isDark),
              ],
            ),
            const SizedBox(height: 24),

            // Quick actions
            Text('Quick Actions'.toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.5, color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary)),
            const SizedBox(height: 12),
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
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
          boxShadow: [BoxShadow(color: color.withValues(alpha: 0.1), blurRadius: 10, offset: const Offset(0, 2))],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 36, height: 36,
              decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
              child: Icon(icon, color: color, size: 18),
            ),
            const SizedBox(height: 12),
            Text(value, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
            const SizedBox(height: 4),
            Text(label, style: TextStyle(fontSize: 11, color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary, height: 1.3)),
          ],
        ),
      ),
    );
  }

  Widget _buildActionItem({required IconData icon, required String label, required Color color, required bool isDark}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
      ),
      child: Row(
        children: [
          Container(
            width: 40, height: 40,
            decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
            child: Icon(icon, color: color, size: 18),
          ),
          const SizedBox(width: 14),
          Expanded(child: Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary))),
          const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.textMuted),
        ],
      ),
    );
  }

  Widget _buildBottomNavBar(bool isDark) {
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
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 10, offset: const Offset(0, -2))],
      ),
      child: SafeArea(
        child: SizedBox(
          height: 60,
          child: Row(
            children: items.map((item) => Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(item.$1, size: 20, color: item.$3 ? AppColors.primary : AppColors.textMuted),
                  const SizedBox(height: 4),
                  Text(item.$2.toUpperCase(), style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, letterSpacing: 1, color: item.$3 ? AppColors.primary : AppColors.textMuted)),
                ],
              ),
            )).toList(),
          ),
        ),
      ),
    );
  }
}
