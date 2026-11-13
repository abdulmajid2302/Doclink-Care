import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/web_type.dart';
import '../../../core/l10n/app_lang.dart';

/// The dark "AI Disease Detector" hero at the top of the patient home.
///
/// Mirrors the phone layout of `DoctorDiscovery.jsx` ("AI HERO WIDGET"):
/// everything is centred, the whole card opens the AI assistant, and the only
/// second action is "Chat with a Doctor". Sizes are the web's Tailwind values
/// at its phone root size (1rem = 13.6px); `text-[Npx]` values are literal.
class DoctorDiscoveryHero extends StatelessWidget {
  final Function(String? symptom) onOpenAIModal;
  final VoidCallback onStartChat;

  const DoctorDiscoveryHero({
    super.key,
    required this.onOpenAIModal,
    required this.onStartChat,
  });

  static const Color _green = Color(0xFF7ED957);

  @override
  Widget build(BuildContext context) {
    return Padding(
      // web: page gutter `px-4` (13.6) + wrapper `px-2` (6.8); `mt-2 mb-4`
      padding: const EdgeInsets.fromLTRB(20.4, 13.6, 20.4, 13.6),
      child: Material(
        color: AppColors.slate900, // bg-[#0f172a]
        borderRadius: BorderRadius.circular(13.6), // rounded-2xl
        clipBehavior: Clip.antiAlias,
        elevation: 0,
        child: InkWell(
          onTap: () => onOpenAIModal(null),
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.all(13.6), // p-4
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(13.6),
              border: Border.all(color: Colors.white.withValues(alpha: 0.05)),
              boxShadow: AppColors.shadowElevated, // shadow-xl
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // "SMART DISCOVERY" pill
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.05),
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: Colors.white.withValues(alpha: 0.10)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(LucideIcons.sparkles, size: 12, color: _green),
                      SizedBox(width: 6.8),
                      Text(
                        'SMART DISCOVERY'.tr,
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.9, // tracking-widest
                          color: _green,
                          height: 1.2,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 6.8), // space-y-2

                // `text-2xl font-black tracking-tight leading-snug`
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: 'AI Disease\n'.tr),
                      TextSpan(text: 'Detector'.tr, style: TextStyle(color: AppColors.primary)),
                    ],
                    style: WebType.heading(
                      size: 20.4,
                      letterSpacing: -0.51,
                      height: 1.375,
                      color: Colors.white,
                    ),
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 6.8),

                // `text-slate-400 font-medium text-xs leading-relaxed max-w-md`
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 380.8),
                  child: Text(
                    'Describe your symptoms and our system connects you with the right specialist.'.tr,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10.2,
                      fontWeight: FontWeight.w500,
                      height: 1.625,
                      color: AppColors.slate400,
                    ),
                  ),
                ),
                const SizedBox(height: 6.8 + 3.4), // space-y-2 + pt-1

                // Prompt box: stacked on phone (`flex-col`, `rounded-2xl p-2 gap-2`)
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 380.8),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(6.8),
                    decoration: BoxDecoration(
                      color: const Color(0xFF1E293B).withValues(alpha: 0.8),
                      borderRadius: BorderRadius.circular(13.6),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.10)),
                      boxShadow: AppColors.shadowElevated,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Padding(
                          padding: EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                          child: Text(
                            'What brings you in today?'.tr,
                            textAlign: TextAlign.center,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 10.2,
                              fontWeight: FontWeight.w700,
                              color: AppColors.slate400,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6.8),
                        // "ASK AI" — a label on the web (the card is the button)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 8.5),
                          decoration: BoxDecoration(
                            color: AppColors.primary,
                            borderRadius: BorderRadius.circular(10.2), // rounded-xl
                            boxShadow: [
                              BoxShadow(
                                color: AppColors.primary.withValues(alpha: 0.3),
                                blurRadius: 15,
                                offset: const Offset(0, 10),
                                spreadRadius: -3,
                              ),
                            ],
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(LucideIcons.bot, size: 14, color: Colors.white),
                              SizedBox(width: 6.8),
                              Text(
                                'ASK AI'.tr,
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 1.0, // tracking-widest
                                  color: Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 6.8), // space-y-2

                // "CHAT WITH A DOCTOR" — `rounded-full px-4 py-2 tracking-wider`
                Material(
                  color: _green,
                  borderRadius: BorderRadius.circular(999),
                  elevation: 3,
                  shadowColor: _green.withValues(alpha: 0.4),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(999),
                    onTap: onStartChat,
                    child: Padding(
                      padding: EdgeInsets.symmetric(horizontal: 13.6, vertical: 6.8),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(LucideIcons.stethoscope, size: 13, color: Colors.white),
                          SizedBox(width: 5.1),
                          Text(
                            'CHAT WITH A DOCTOR'.tr,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5, // tracking-wider
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
