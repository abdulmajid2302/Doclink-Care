import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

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
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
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
                  color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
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
                    color: const Color(0xFFDC2626).withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(LucideIcons.alertTriangle, size: 20, color: Color(0xFFDC2626)),
                ),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: const [
                    Text(
                      'EMERGENCY SERVICES',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8,
                        color: Color(0xFFDC2626),
                      ),
                    ),
                    Text(
                      'Immediate 24/7 Medical Care',
                      style: TextStyle(
                        fontSize: 11,
                        color: Color(0xFF94A3B8),
                      ),
                    ),
                  ],
                ),
              ],
            ),

            const SizedBox(height: 20),

            // 1. Call 1122
            _buildEmergencyOption(
              icon: LucideIcons.phoneCall,
              color: const Color(0xFFDC2626),
              title: 'Call Emergency (1122)',
              subtitle: 'Connect immediately with Edhi / Rescue 1122 ambulance',
              onTap: () {
                Navigator.of(context).pop();
                _callEmergency();
              },
            ),

            const SizedBox(height: 10),

            // 2. Find Emergency Doctors
            _buildEmergencyOption(
              icon: LucideIcons.stethoscope,
              color: const Color(0xFF38B6FF),
              title: 'Find Doctors on Emergency Duty',
              subtitle: 'Filter specialists available right now for urgent care',
              onTap: () {
                Navigator.of(context).pop();
                onFindEmergencyDoctors();
              },
            ),

            const SizedBox(height: 10),

            // 3. AI Symptom Check
            _buildEmergencyOption(
              icon: LucideIcons.bot,
              color: const Color(0xFF7ED957),
              title: 'AI Emergency Triage',
              subtitle: 'Check symptoms quickly and get triage guidance',
              onTap: () {
                Navigator.of(context).pop();
                onOpenAISymptomCheck();
              },
            ),

            const SizedBox(height: 12),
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
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: color.withValues(alpha: 0.25),
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, size: 20, color: Colors.white),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xFF64748B),
                    ),
                  ),
                ],
              ),
            ),
            const Icon(LucideIcons.chevronRight, size: 18, color: Color(0xFF94A3B8)),
          ],
        ),
      ),
    );
  }
}
