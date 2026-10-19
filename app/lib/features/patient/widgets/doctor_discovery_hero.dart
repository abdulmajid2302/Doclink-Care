import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_dimensions.dart';

class DoctorDiscoveryHero extends StatelessWidget {
  final Function(String? symptom) onOpenAIModal;
  final VoidCallback onStartChat;

  const DoctorDiscoveryHero({
    super.key,
    required this.onOpenAIModal,
    required this.onStartChat,
  });

  @override
  Widget build(BuildContext context) {
    // Web AI hero: `bg-[#0f172a] rounded-2xl p-4 text-white shadow-xl border border-white/5`
    // (base classes = phone). Outer wrapper: `px-2 mb-4 mt-2` inside main `px-4`.
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.fromLTRB(20.4, 13.6, 20.4, 13.6),
      decoration: BoxDecoration(
        color: AppColors.slate900,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.05),
          width: 1,
        ),
        boxShadow: AppColors.shadowDeep,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
        child: Stack(
          children: [
            // Soft background radial glow
            Positioned(
              right: -50,
              top: -50,
              child: Container(
                width: 250,
                height: 250,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      AppColors.primary.withValues(alpha: 0.15),
                      AppColors.primary.withValues(alpha: 0.0),
                    ],
                  ),
                ),
              ),
            ),

            Padding(
              padding: const EdgeInsets.all(13.6), // web `p-4` (phone)
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top badge — web: `gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full`,
                  // Sparkles `size 12`, label `text-xs font-black uppercase tracking-widest`.
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.05),
                      borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.1),
                      ),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          LucideIcons.sparkles,
                          size: 12,
                          color: AppColors.secondary,
                        ),
                        SizedBox(width: 6.8),
                        Text(
                          'SMART DISCOVERY',
                          style: TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.02,
                            color: AppColors.secondary,
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 13.6), // web column `space-y-4`

                  // Headline + Robot Illustration in responsive layout
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text.rich(
                              TextSpan(
                                style: const TextStyle(
                                  fontFamily: 'Inter',
                                  // Web h2: `text-3xl font-black tracking-tight leading-snug`
                                  // (base text-2xl sm:text-3xl md:text-5xl -> phone text-3xl)
                                  // -> 25.5, -0.6375 (tight), 1.375 (snug).
                                  fontSize: 25.5,
                                  fontWeight: FontWeight.w900,
                                  color: Colors.white,
                                  letterSpacing: -0.6375,
                                  height: 1.375,
                                ),
                                children: const [
                                  TextSpan(text: 'AI Disease\n'),
                                  TextSpan(
                                    text: 'Detector',
                                    style: TextStyle(color: AppColors.primary),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 13.6),
                            // Web p: `text-slate-400 font-medium text-sm leading-relaxed`
                            // -> 11.9, w500, 1.625.
                            Text(
                              'Describe your symptoms and our system connects you with the right specialist.',
                              style: TextStyle(
                                fontSize: 11.9,
                                fontWeight: FontWeight.w500,
                                color: AppColors.slate400,
                                height: 1.625,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      // 3D Robot Image
                      Image.asset(
                        'assets/images/AI_image.png',
                        width: 120,
                        height: 120,
                        fit: BoxFit.contain,
                        errorBuilder: (context, error, stackTrace) => Container(
                          width: 100,
                          height: 100,
                          decoration: BoxDecoration(
                            color: AppColors.primary.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: const Icon(
                            LucideIcons.bot,
                            size: 48,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 17), // web block `space-y-2` + `pt-1` ≈ 17

                  // Interactive AI Symptom Input Bar
                  // Web: `bg-[#1e293b]/80 border border-white/10 rounded-2xl p-2 gap-2 shadow-xl`.
                  GestureDetector(
                    onTap: () => onOpenAIModal(null),
                    child: Container(
                      padding: const EdgeInsets.all(6.8),
                      decoration: BoxDecoration(
                        color: AppColors.slate800.withValues(alpha: 0.8),
                        borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.1),
                        ),
                        boxShadow: AppColors.shadowDeep,
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            LucideIcons.sparkles,
                            size: 16,
                            color: AppColors.primary,
                          ),
                          const SizedBox(width: 10.2), // web `px-3` of the placeholder span
                          Expanded(
                            // Web span: `px-3 py-1.5 font-bold text-sm text-slate-400`.
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10.2, vertical: 5.1),
                              child: Text(
                                'What symptoms are you experiencing?',
                                style: TextStyle(
                                  fontSize: 11.9,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.slate400,
                                ),
                              ),
                            ),
                          ),
                          // Web button: `bg-[#38b6ff] px-4 py-2.5 rounded-xl font-black
                          // text-[10px] tracking-widest shadow-lg shadow-[#38b6ff]/30`.
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 13.6,
                              vertical: 8.5,
                            ),
                            decoration: BoxDecoration(
                              color: AppColors.primary,
                              borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.primary.withValues(alpha: 0.3),
                                  blurRadius: 15,
                                  spreadRadius: -3,
                                  offset: const Offset(0, 10),
                                ),
                                BoxShadow(
                                  color: AppColors.primary.withValues(alpha: 0.3),
                                  blurRadius: 6,
                                  spreadRadius: -4,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  'ASK AI',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 1.0,
                                    color: Colors.white,
                                  ),
                                ),
                                SizedBox(width: 6.8),
                                Icon(
                                  LucideIcons.arrowRight,
                                  size: 12,
                                  color: Colors.white,
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 13.6),

                  // Quick symptom chips
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _buildSymptomChip('Fever & Chills', () => onOpenAIModal('Fever & Chills')),
                      _buildSymptomChip('Chest Pain', () => onOpenAIModal('Chest Pain')),
                      _buildSymptomChip('Skin Rash', () => onOpenAIModal('Skin Rash')),
                      _buildSymptomChip('Severe Headache', () => onOpenAIModal('Severe Headache')),
                      _buildSymptomChip('Joint Pain', () => onOpenAIModal('Joint Pain')),
                    ],
                  ),

                  const SizedBox(height: 13.6),

                  // Secondary Button: Chat with Doctor
                  // Web: `bg-[#7ed957] px-4 py-2 rounded-full font-black uppercase
                  // text-[10px] tracking-wider shadow-md shadow-[#7ed957]/20 gap-1.5`,
                  // Stethoscope `size 13`.
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: onStartChat,
                      icon: const Icon(
                        LucideIcons.stethoscope,
                        size: 13,
                        color: Colors.white,
                      ),
                      label: const Text(
                        'CHAT WITH A DOCTOR',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.5,
                          color: Colors.white,
                        ),
                      ),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 13.6, vertical: 6.8),
                        side: BorderSide.none,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
                        ),
                        backgroundColor: AppColors.secondary,
                        elevation: 0,
                        shadowColor: AppColors.secondary.withValues(alpha: 0.2),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSymptomChip(String label, VoidCallback onTap) {
    // No direct web counterpart; styled per the global chip recipe
    // (`rounded-full font-black text-xs tracking-wide`).
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.05),
          borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
          border: Border.all(
            color: Colors.white.withValues(alpha: 0.1),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 5,
              height: 5,
              decoration: const BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.primary,
              ),
            ),
            const SizedBox(width: 5.1),
            Text(
              label,
              style: TextStyle(
                fontSize: 10.2,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.255,
                color: Colors.white.withValues(alpha: 0.8),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
