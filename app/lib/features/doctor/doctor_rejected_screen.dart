import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../shared/widgets/glass_card.dart';
import '../../core/l10n/app_lang.dart';

class DoctorRejectedScreen extends StatelessWidget {
  const DoctorRejectedScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
              isDark ? AppColors.backgroundDark : Colors.white,
            ],
          ),
        ),
        child: Center(
          child: GlassCard(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 64, height: 64,
                  decoration: BoxDecoration(color: AppColors.error.withValues(alpha: 0.1), shape: BoxShape.circle),
                  child: const Icon(LucideIcons.xCircle, color: AppColors.error, size: 32),
                ),
                const SizedBox(height: 20),
                Text('Verification Rejected'.tr, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
                const SizedBox(height: 8),
                Text('Your application was not approved.\nPlease contact support for details.'.tr, textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13, color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary, height: 1.6)),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: () => context.go('/doctor/login'),
                  style: ElevatedButton.styleFrom(backgroundColor: AppColors.secondary, foregroundColor: Colors.white, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
                  child: Text('Back to Login'.tr),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
