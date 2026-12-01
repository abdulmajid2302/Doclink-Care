import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../shared/widgets/portal_ui.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';
import '../../shared/widgets/language_switcher.dart';

/// Everything that is not a main tab: practice management and account.
class DoctorMoreScreen extends ConsumerWidget {
  const DoctorMoreScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(sessionProvider).user;
    final name = (user['name'] ?? '').toString().replaceFirst(RegExp(r'^(dr\.?\s*)+', caseSensitive: false), '').trim();
    final email = (user['email'] ?? '').toString();

    Widget tile(IconData icon, Color color, String title, String subtitle, String route) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: PortalCard(
            onTap: () => context.push(route),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(12)),
                  child: Icon(icon, size: 18, color: color),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title.tr, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                      Text(subtitle.tr,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                    ],
                  ),
                ),
                const Icon(LucideIcons.chevronRight, size: 18, color: PortalColors.muted),
              ],
            ),
          ),
        );

    return DoctorPage(
      title: 'More'.tr,
      tab: DoctorNavTab.more,
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          PortalCard(
            child: Row(
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: PortalColors.blue.withValues(alpha: 0.12),
                  child: Text(name.isEmpty ? 'D' : name[0].toUpperCase(),
                      style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: PortalColors.blue)),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(name.isEmpty ? 'Doctor' : 'Dr. $name',
                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                      if (email.isNotEmpty)
                        Text(email.tr, style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          const PortalLabel('Practice'),
          tile(LucideIcons.users, PortalColors.violet, 'Patients', 'Visit history and prescriptions', '/doctor/patients'),
          tile(LucideIcons.userCog, PortalColors.blue, 'Clinic assistants'.tr, 'Give your front desk its own login',
              '/doctor/assistants'),
          tile(LucideIcons.building2, PortalColors.emerald, 'Clinics'.tr, 'Locations, fees and timings', '/doctor/clinics'),
          tile(LucideIcons.star, PortalColors.amber, 'Reviews', 'What patients say about you', '/doctor/reviews'),
          const SizedBox(height: 10),
          const PortalLabel('Account'),
          // English / اردو / سنڌي for the whole app.
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: PortalColors.border)),
              child: Row(children: [
                const Icon(LucideIcons.globe, size: 20, color: PortalColors.blue),
                const SizedBox(width: 12),
                Expanded(child: Text('Language'.tr, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink))),
                const LanguageSwitcher(),
              ]),
            ),
          ),
          tile(LucideIcons.userCheck, PortalColors.blue, 'Profile', 'Your details and bio', '/doctor/profile'),
          tile(LucideIcons.settings, PortalColors.body, 'Settings', 'Verification, password, signed-in devices', '/doctor/settings'),
          const SizedBox(height: 10),
          SizedBox(
            height: 50,
            child: OutlinedButton.icon(
              key: const Key('doctor-sign-out'),
              style: OutlinedButton.styleFrom(
                foregroundColor: PortalColors.red,
                side: const BorderSide(color: Color(0xFFFECACA)),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              onPressed: () async {
                final ok = await portalConfirm(context,
                    title: 'Sign out?'.tr, message: 'You will need to sign in again.'.tr, confirmLabel: 'Sign out'.tr, destructive: true);
                if (ok) await ref.read(sessionProvider.notifier).logout();
              },
              icon: const Icon(LucideIcons.logOut, size: 16),
              label: Text('Sign out'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ),
        ],
      ),
    );
  }
}
