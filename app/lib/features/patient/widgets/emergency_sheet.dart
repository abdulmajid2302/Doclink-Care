import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';

class EmergencySheet extends StatelessWidget {
  final VoidCallback onFindEmergencyDoctors;
  final VoidCallback onOpenAISymptomCheck;

  const EmergencySheet({
    super.key,
    required this.onFindEmergencyDoctors,
    required this.onOpenAISymptomCheck,
  });

  Future<void> _callEmergency() async {
    final uri = Uri.parse('tel:1122');
    try {
      await launchUrl(uri);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(34)),
        border: Border.all(
          color: isDark ? AppColors.red600.withValues(alpha: 0.3) : AppColors.dangerSurface,
        ),
        boxShadow: AppColors.shadowModal,
      ),
      child: SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Handle bar
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate700 : AppColors.slate200,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 16),

            // Header
            Row(
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: AppColors.red600.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: const Icon(LucideIcons.alertTriangle, size: 20, color: AppColors.red600),
                ),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'EMERGENCY SERVICES'.tr,
                      style: TextStyle(
                        fontSize: 10.2,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.51,
                        color: AppColors.red600,
                      ),
                    ),
                    Text(
                      'Immediate 24/7 Medical Care'.tr,
                      style: TextStyle(
                        fontSize: 10,
                        color: AppColors.slate400,
                      ),
                    ),
                  ],
                ),
              ],
            ),

            const SizedBox(height: 6.8),

            // 1. Call 1122
            _buildEmergencyOption(
              icon: LucideIcons.phoneCall,
              color: AppColors.red600,
              title: 'Call Emergency (1122)'.tr,
              subtitle: 'Connect immediately with Edhi / Rescue 1122 ambulance'.tr,
              onTap: () {
                Navigator.of(context).pop();
                _callEmergency();
              },
            ),

            const SizedBox(height: 3.4),

            // 2. Find Emergency Doctors
            _buildEmergencyOption(
              icon: LucideIcons.stethoscope,
              color: AppColors.primary,
              title: 'Find Doctors on Emergency Duty'.tr,
              subtitle: 'Filter specialists available right now for urgent care'.tr,
              onTap: () {
                Navigator.of(context).pop();
                onFindEmergencyDoctors();
              },
            ),

            const SizedBox(height: 3.4),

            // 3. AI Symptom Check
            _buildEmergencyOption(
              icon: LucideIcons.bot,
              color: AppColors.secondary,
              title: 'AI Emergency Triage'.tr,
              subtitle: 'Check symptoms quickly and get triage guidance'.tr,
              onTap: () {
                Navigator.of(context).pop();
                onOpenAISymptomCheck();
              },
            ),

            const SizedBox(height: 6.8),
          ],
        ),
      ),
    );
  }

  Widget _buildEmergencyOption({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 8.5),
        decoration: const BoxDecoration(
          color: Colors.transparent,
          borderRadius: BorderRadius.all(Radius.circular(10.2)),
        ),
        child: Row(
          children: [
            Container(
              width: 27.2,
              height: 27.2,
              decoration: BoxDecoration(
                color: AppColors.dangerSurface,
                borderRadius: BorderRadius.circular(6.8),
              ),
              child: Icon(icon, size: 13.6, color: AppColors.red600),
            ),
            const SizedBox(width: 10.2),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title.tr,
                    style: const TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle.tr,
                    style: const TextStyle(
                      fontSize: 10,
                      color: AppColors.slate400,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(LucideIcons.chevronRight, size: 18, color: AppColors.slate400),
          ],
        ),
      ),
    );
  }
}
