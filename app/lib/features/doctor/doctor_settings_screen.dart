import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class DoctorSettingsScreen extends StatefulWidget {
  const DoctorSettingsScreen({super.key});

  @override
  State<DoctorSettingsScreen> createState() => _DoctorSettingsScreenState();
}

class _DoctorSettingsScreenState extends State<DoctorSettingsScreen> {
  String _selectedLanguage = 'English';
  bool _notificationsEnabled = true;

  void _showLanguagePicker() {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text('Select Language', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
              ),
              ListTile(
                title: const Text('English (EN)'),
                trailing: _selectedLanguage == 'English' ? const Icon(LucideIcons.check, color: Color(0xFF38B6FF)) : null,
                onTap: () {
                  setState(() => _selectedLanguage = 'English');
                  Navigator.pop(ctx);
                },
              ),
              ListTile(
                title: const Text('Urdu (اردو)'),
                trailing: _selectedLanguage == 'Urdu' ? const Icon(LucideIcons.check, color: Color(0xFF38B6FF)) : null,
                onTap: () {
                  setState(() => _selectedLanguage = 'Urdu');
                  Navigator.pop(ctx);
                },
              ),
              ListTile(
                title: const Text('Sindhi (سنڌي)'),
                trailing: _selectedLanguage == 'Sindhi' ? const Icon(LucideIcons.check, color: Color(0xFF38B6FF)) : null,
                onTap: () {
                  setState(() => _selectedLanguage = 'Sindhi');
                  Navigator.pop(ctx);
                },
              ),
            ],
          ),
        );
      },
    );
  }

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
            _buildSettingsItem(
              icon: LucideIcons.user,
              label: 'Edit Profile & Credentials',
              isDark: isDark,
              onTap: () => context.push('/doctor/profile'),
            ),
            _buildSettingsItem(
              icon: LucideIcons.building2,
              label: 'Manage Clinic Locations',
              isDark: isDark,
              onTap: () => context.push('/doctor/clinics'),
            ),
            _buildSettingsItem(
              icon: LucideIcons.bell,
              label: 'Push Notifications',
              trailing: _notificationsEnabled ? 'Enabled' : 'Muted',
              isDark: isDark,
              onTap: () {
                setState(() => _notificationsEnabled = !_notificationsEnabled);
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(_notificationsEnabled ? 'Notifications enabled' : 'Notifications muted'),
                    duration: const Duration(seconds: 1),
                  ),
                );
              },
            ),
            _buildSettingsItem(
              icon: LucideIcons.globe,
              label: 'Language',
              trailing: _selectedLanguage,
              isDark: isDark,
              onTap: _showLanguagePicker,
            ),
            _buildSettingsItem(
              icon: LucideIcons.shieldCheck,
              label: 'PMDC Verification Status',
              trailing: 'Verified #12948-P',
              isDark: isDark,
              onTap: () {},
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: () => context.go('/doctor/login'),
                icon: const Icon(LucideIcons.logOut, size: 16),
                label: const Text('Logout of Doctor Account', style: TextStyle(fontWeight: FontWeight.w800)),
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFFEF4444),
                  side: const BorderSide(color: Color(0xFFEF4444)),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSettingsItem({
    required IconData icon,
    required String label,
    String? trailing,
    required bool isDark,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
          border: Border.all(
            color: isDark ? Colors.white10 : Colors.black.withValues(alpha: 0.04),
          ),
        ),
        child: Row(
          children: [
            Icon(icon, size: 18, color: AppColors.secondary),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary,
                ),
              ),
            ),
            if (trailing != null)
              Text(
                trailing,
                style: const TextStyle(fontSize: 12, color: AppColors.textMuted, fontWeight: FontWeight.w600),
              ),
            const SizedBox(width: 8),
            const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.textMuted),
          ],
        ),
      ),
    );
  }
}
