import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/auth/session.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import 'health_passport_card.dart';
import 'health_passport_questionnaire.dart';

/// My Health — the Health Passport document page.
///
/// Flutter twin of the web's "My Health" tab on the Medical Data Passport:
/// certificate header, the classic passport document on the left and the
/// record-status panel (status chip, checklist, Edit details) on the right.
class HealthPassportView extends ConsumerWidget {
  const HealthPassportView({super.key, this.isDarkMode = false});

  final bool isDarkMode;

  Future<void> _edit(BuildContext context, WidgetRef ref) async {
    final saved = await HealthPassportQuestionnaire.show(
      context,
      initial: ref.read(sessionProvider).user,
    );
    if (saved == true) {
      await ref.read(sessionProvider.notifier).refreshProfile();
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionProvider);
    final user = session.user;
    final completed = user['basicsCompleted'] == true;

    final name = user['name']?.toString();
    final id = user['_id']?.toString() ?? user['id']?.toString();

    final rows = healthPassportRows(user);

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(18, 22, 18, 40),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 940),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _certificateHeader(context),
              const SizedBox(height: 20),
              if (!completed) _incompleteBanner(context, ref),
              const SizedBox(height: 20),
              LayoutBuilder(
                builder: (context, constraints) {
                  final wide = constraints.maxWidth >= 840;
                  final card = Center(
                    child: HealthPassportCard(
                      name: name,
                      patientId: id,
                      rows: rows,
                      sealed: completed,
                    ),
                  );
                  final panel = _recordPanel(context, ref, completed);
                  if (!wide) {
                    return Column(children: [
                      card,
                      const SizedBox(height: 18),
                      panel,
                    ]);
                  }
                  return Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(flex: 52, child: card),
                      const SizedBox(width: 22),
                      Expanded(flex: 48, child: panel),
                    ],
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ------------------------------------------------------------------ header

  Widget _certificateHeader(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(height: 3, color: kPassportGold),
        Container(height: 1, color: kPassportGold.withValues(alpha: 0.45)),
        const SizedBox(height: 16),
        Text(
          'DOCLINK HEALTH',
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w900,
            letterSpacing: 3,
            color: isDarkMode ? kPassportGold : const Color(0xFF8A6D3B),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'HEALTH RECORD'.tr,
          style: TextStyle(
            fontFamily: 'serif',
            fontSize: 28,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.5,
            color: isDarkMode ? Colors.white : const Color(0xFF0F172A),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          'The basic facts your doctor sees at every visit'.tr,
          style: const TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: Color(0xFF64748B),
          ),
        ),
        const SizedBox(height: 16),
        Container(height: 1, color: kPassportGold.withValues(alpha: 0.3)),
      ],
    );
  }

  // ----------------------------------------------------------------- banner

  Widget _incompleteBanner(BuildContext context, WidgetRef ref) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.primary.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AppColors.primary.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(LucideIcons.alertCircle,
                size: 20, color: AppColors.primary),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              'Your health details are not complete yet — answer a few quick questions so your doctor gets the full picture.'
                  .tr,
              style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                height: 1.45,
                color: Color(0xFF334155),
              ),
            ),
          ),
          const SizedBox(width: 12),
          ElevatedButton(
            onPressed: () => _edit(context, ref),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.secondary,
              foregroundColor: const Color(0xFF123008),
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12)),
              elevation: 0,
            ),
            child: Text(
              'Complete now'.tr,
              style: const TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w900,
                letterSpacing: 1,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------------ panel

  Widget _recordPanel(BuildContext context, WidgetRef ref, bool completed) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDarkMode ? const Color(0xFF0F172A) : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
            color: isDarkMode ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0)),
        boxShadow: const [
          BoxShadow(color: Color(0x14000000), blurRadius: 24),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                'Record status'.tr.toUpperCase(),
                style: const TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.8,
                  color: Color(0xFF94A3B8),
                ),
              ),
              const Spacer(),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                decoration: BoxDecoration(
                  color: (completed ? AppColors.success : const Color(0xFFF59E0B))
                      .withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(99),
                  border: Border.all(
                    color: (completed
                            ? AppColors.success
                            : const Color(0xFFF59E0B))
                        .withValues(alpha: 0.4),
                  ),
                ),
                child: Text(
                  (completed ? 'Complete' : 'Incomplete').tr.toUpperCase(),
                  style: TextStyle(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.2,
                    color: completed ? AppColors.success : const Color(0xFFF59E0B),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          for (final line in [
            'Seen by your doctor at every visit — tap Edit details to change anything',
            'Your answers are saved inside your medical record',
            'Your doctor sees them before every appointment',
            'Only doctors you approve can read them',
            'You can change anything anytime',
          ])
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    completed ? LucideIcons.checkCircle2 : LucideIcons.circle,
                    size: 15,
                    color: completed
                        ? AppColors.success
                        : const Color(0xFFCBD5E1),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      line.tr,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        height: 1.4,
                        color: isDarkMode
                            ? const Color(0xFF94A3B8)
                            : const Color(0xFF475569),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: () => _edit(context, ref),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.secondary,
                foregroundColor: const Color(0xFF123008),
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14)),
                elevation: 0,
              ),
              icon: const Icon(LucideIcons.pencil, size: 15),
              label: Text(
                'Edit details'.tr,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------------ rows
}
