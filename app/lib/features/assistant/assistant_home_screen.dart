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
          // Header
          Container(
            padding: const EdgeInsets.all(AppDimensions.paddingLg),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.03), blurRadius: 10)],
            ),
            child: SafeArea(
              bottom: false,
              child: Row(
                children: [
                  Container(
                    width: 44, height: 44,
                    decoration: BoxDecoration(gradient: AppColors.secondaryGradient, borderRadius: BorderRadius.circular(12)),
                    child: const Icon(LucideIcons.layoutDashboard, color: Colors.white, size: 20),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('$greeting 👋', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
                        const Text('Clinic Desk', style: TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(AppDimensions.paddingLg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Stats
                  Row(
                    children: [
                      _buildStatCard(icon: LucideIcons.calendarCheck, value: '8', label: "Today's\nAppointments", color: AppColors.primary, isDark: isDark),
                      const SizedBox(width: 12),
                      _buildStatCard(icon: LucideIcons.users, value: '34', label: 'Total\nPatients', color: AppColors.secondary, isDark: isDark),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Quick actions
                  Text('Quick Actions'.toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.5, color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary)),
                  const SizedBox(height: 12),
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

  Widget _buildActionCard({required IconData icon, required String label, required String description, required Color color, required bool isDark}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
      ),
      child: Row(
        children: [
          Container(
            width: 44, height: 44,
            decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(12)),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
                const SizedBox(height: 2),
                Text(description, style: TextStyle(fontSize: 11, color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary)),
              ],
            ),
          ),
          const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.textMuted),
        ],
      ),
    );
  }

  Widget _buildBottomNavBar(bool isDark) {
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
                  Icon(item.$1, size: 20, color: item.$3 ? AppColors.secondary : AppColors.textMuted),
                  const SizedBox(height: 4),
                  Text(item.$2.toUpperCase(), style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, letterSpacing: 1, color: item.$3 ? AppColors.secondary : AppColors.textMuted)),
                ],
              ),
            )).toList(),
          ),
        ),
      ),
    );
  }
}
