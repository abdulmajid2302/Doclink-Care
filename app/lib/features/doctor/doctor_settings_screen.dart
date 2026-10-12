import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class DoctorSettingsScreen extends StatelessWidget {
  const DoctorSettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      appBar: AppBar(
        title: Text('Settings'.toUpperCase(), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 1.5)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppDimensions.paddingLg),
        child: Column(
          children: [
            _buildSettingsItem(icon: LucideIcons.lock, label: 'Change Password', isDark: isDark),
            _buildSettingsItem(icon: LucideIcons.user, label: 'Edit Profile', isDark: isDark),
            _buildSettingsItem(icon: LucideIcons.bell, label: 'Notifications', isDark: isDark),
            _buildSettingsItem(icon: LucideIcons.globe, label: 'Language', trailing: 'English', isDark: isDark),
            _buildSettingsItem(icon: LucideIcons.moon, label: 'Dark Mode', trailing: 'Off', isDark: isDark),
          ],
        ),
      ),
    );
  }

  Widget _buildSettingsItem({required IconData icon, required String label, String? trailing, required bool isDark}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
      ),
      child: Row(
        children: [
          Icon(icon, size: 18, color: AppColors.secondary),
          const SizedBox(width: 12),
          Expanded(child: Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary))),
          if (trailing != null) Text(trailing, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
          const SizedBox(width: 8),
          const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.textMuted),
        ],
      ),
    );
  }
}
