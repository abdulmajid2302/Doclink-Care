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
      // Web modal: `rounded-[2.5rem]` (34) top corners
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusModal))),
      builder: (ctx) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Padding(
                padding: EdgeInsets.all(20.4),
                // Web dialog title: `text-lg font-black tracking-tight`
                child: Text('Select Language', style: TextStyle(fontSize: 15.3, fontWeight: FontWeight.w900, letterSpacing: -0.38)),
              ),
              ListTile(
                title: const Text('English (EN)'),
                trailing: _selectedLanguage == 'English' ? const Icon(LucideIcons.check, color: AppColors.primary) : null,
                onTap: () {
                  setState(() => _selectedLanguage = 'English');
                  Navigator.pop(ctx);
                },
              ),
              ListTile(
                title: const Text('Urdu (اردو)'),
                trailing: _selectedLanguage == 'Urdu' ? const Icon(LucideIcons.check, color: AppColors.primary) : null,
                onTap: () {
                  setState(() => _selectedLanguage = 'Urdu');
                  Navigator.pop(ctx);
                },
              ),
              ListTile(
                title: const Text('Sindhi (سنڌي)'),
                trailing: _selectedLanguage == 'Sindhi' ? const Icon(LucideIcons.check, color: AppColors.primary) : null,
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
        // Web settings heading: `text-2xl font-bold text-gray-900`
        title: Text('Settings'.toUpperCase(), style: const TextStyle(fontSize: 20.4, fontWeight: FontWeight.w700)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(13.6),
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
                // Web sidebar logout: `px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest bg-red-50 text-red-600`
                label: const Text('Logout of Doctor Account', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w900, letterSpacing: 1.19)),
                style: OutlinedButton.styleFrom(
                  backgroundColor: AppColors.dangerSurface,
                  foregroundColor: AppColors.red600,
                  side: BorderSide.none,
                  elevation: 0,
                  padding: const EdgeInsets.symmetric(vertical: 10.2),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXxl)),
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
      // Web settings row: `p-4 bg-gray-50 rounded-xl`
      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
      child: Container(
        margin: const EdgeInsets.only(bottom: 6.8),
        padding: const EdgeInsets.all(13.6),
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : AppColors.slate50,
          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
        ),
        child: Row(
          children: [
            Icon(icon, size: 18, color: AppColors.info),
            const SizedBox(width: 10.2),
            Expanded(
              child: Text(
                label,
                // Web row title: `font-bold text-gray-900` (13.6)
                style: TextStyle(
                  fontSize: 13.6,
                  fontWeight: FontWeight.w700,
                  color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary,
                ),
              ),
            ),
            if (trailing != null)
              Text(
                trailing,
                // Web row desc: `text-sm text-gray-500`
                style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w500, color: AppColors.slate500),
              ),
            const SizedBox(width: 6.8),
            const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.slate400),
          ],
        ),
      ),
    );
  }
}
