import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/web_type.dart';
import '../../../core/l10n/app_lang.dart';

/// The dark "AI Disease Detector" hero at the top of the patient home.
///
/// Mirrors `DoctorDiscovery.jsx` ("AI HERO WIDGET") at every breakpoint:
/// a centred phone column, the prompt inline and pill-shaped from `sm`,
/// bigger left-aligned type from `md`, and from `lg` the AI picture on the
/// right. Sizes are the web's Tailwind values at its phone root (1rem =
/// 13.6px); `AppResponsive`'s text scaler lifts them to the web's
/// tablet / desktop roots.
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
    final w = MediaQuery.sizeOf(context).width;
    final smUp = w >= 640; // `sm:` — inline prompt, p-5, pill radius
    final mdUp = w >= 768; // `md:` — p-8, text-5xl, left aligned
    final wide = w >= 1024; // `lg:` — row with the AI picture
    final xlUp = w >= 1280; // `xl:` — bigger picture

    // `space-y-2 sm:space-y-3 md:space-y-4`
    final gap = mdUp ? 16.8 : (smUp ? 10.2 : 6.8);
    // `rounded-2xl sm:rounded-[2rem]` / `p-4 sm:p-5 md:p-8`
    final radius = smUp ? 27.2 : 13.6;
    final pad = mdUp ? 27.2 : (smUp ? 17.0 : 13.6);

    final textBlock = Column(
      crossAxisAlignment:
          mdUp ? CrossAxisAlignment.start : CrossAxisAlignment.center,
      children: [
        // "SMART DISCOVERY" pill — `px-3 py-1.5 sm:px-4 sm:py-2`.
        Container(
          padding: EdgeInsets.symmetric(
            horizontal: smUp ? 13.6 : 10.2,
            vertical: smUp ? 6.8 : 5.1,
          ),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.05),
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: Colors.white.withValues(alpha: 0.10)),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(LucideIcons.sparkles, size: 12, color: _green),
              const SizedBox(width: 6.8),
              Text(
                'SMART DISCOVERY'.tr,
                style: TextStyle(
                  fontSize: smUp ? 10.2 : 9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: smUp ? 1.02 : 0.9, // tracking-widest
                  color: _green,
                  height: 1.2,
                ),
              ),
            ],
          ),
        ),
        SizedBox(height: gap),

        // `text-2xl sm:text-3xl md:text-5xl font-black tracking-tight`
        // `leading-snug sm:leading-tight md:leading-none`.
        Text.rich(
          TextSpan(
            children: [
              TextSpan(text: 'AI Disease\n'.tr),
              TextSpan(
                text: 'Detector'.tr,
                style: const TextStyle(color: AppColors.primary),
              ),
            ],
            style: WebType.heading(
              size: mdUp ? 40.8 : (smUp ? 25.5 : 20.4),
              letterSpacing: mdUp ? -1.02 : (smUp ? -0.6375 : -0.51),
              height: mdUp ? 1.0 : (smUp ? 1.25 : 1.375),
              color: Colors.white,
            ),
          ),
          textAlign: mdUp ? TextAlign.left : TextAlign.center,
        ),
        SizedBox(height: gap),

        // `text-slate-400 font-medium text-xs sm:text-sm md:text-base
        // max-w-md mx-auto md:mx-0 leading-relaxed`.
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 380.8),
          child: Text(
            'Describe your symptoms and our system connects you with the right specialist.'
                .tr,
            textAlign: mdUp ? TextAlign.left : TextAlign.center,
            style: TextStyle(
              fontSize: mdUp ? 13.6 : (smUp ? 11.9 : 10.2),
              fontWeight: FontWeight.w500,
              height: 1.625,
              color: AppColors.slate400,
            ),
          ),
        ),
        SizedBox(height: gap + 3.4), // `pt-1`

        // Prompt box — a stacked card on phones, one pill row from `sm`
        // (`flex-col sm:flex-row`, `rounded-2xl sm:rounded-full`).
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 380.8),
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.all(6.8), // `p-2`
            decoration: BoxDecoration(
              color: const Color(0xFF1E293B).withValues(alpha: 0.8),
              borderRadius: BorderRadius.circular(smUp ? 999 : 13.6),
              border: Border.all(color: Colors.white.withValues(alpha: 0.10)),
            ),
            child: smUp
                ? Row(
                    children: [
                      Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 13.6),
                          child: Text(
                            'What brings you in today?'.tr,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.left,
                            style: const TextStyle(
                              fontSize: 11.9,
                              fontWeight: FontWeight.w700,
                              color: AppColors.slate400,
                            ),
                          ),
                        ),
                      ),
                      _askAiButton(radius: 999, horizontal: 20.4),
                    ],
                  )
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10.2,
                          vertical: 5.1,
                        ),
                        child: Text(
                          'What brings you in today?'.tr,
                          textAlign: TextAlign.center,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            color: AppColors.slate400,
                          ),
                        ),
                      ),
                      const SizedBox(height: 6.8),
                      _askAiButton(radius: 10.2, horizontal: 13.6),
                    ],
                  ),
          ),
        ),
        const SizedBox(height: 6.8), // `space-y-2`

        // "CHAT WITH A DOCTOR" — `rounded-full px-4 py-2 tracking-wider`,
        // centred until `md` (`justify-center md:justify-start`).
        Material(
          color: _green,
          borderRadius: BorderRadius.circular(999),
          elevation: 3,
          shadowColor: _green.withValues(alpha: 0.4),
          child: InkWell(
            borderRadius: BorderRadius.circular(999),
            onTap: onStartChat,
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: 13.6,
                vertical: 6.8,
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(LucideIcons.stethoscope, size: 13, color: Colors.white),
                  const SizedBox(width: 5.1),
                  Text(
                    'CHAT WITH A DOCTOR'.tr,
                    style: const TextStyle(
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
    );

    return Padding(
      // page gutter `px-4` + wrapper `px-2 sm:px-4`; `mt-2 mb-4 sm:mb-8`.
      padding: EdgeInsets.fromLTRB(
        smUp ? 27.2 : 20.4,
        smUp ? 0 : 13.6,
        smUp ? 27.2 : 20.4,
        smUp ? 27.2 : 13.6,
      ),
      child: Center(
        // wrapper `max-w-7xl mx-auto`.
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1088),
          child: Material(
            color: AppColors.slate900, // bg-[#0f172a]
            borderRadius: BorderRadius.circular(radius),
            clipBehavior: Clip.antiAlias,
            elevation: 0,
            child: InkWell(
              onTap: () => onOpenAIModal(null),
              child: Container(
                width: double.infinity,
                padding: EdgeInsets.all(pad),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(radius),
                  border: Border.all(color: Colors.white.withValues(alpha: 0.05)),
                  boxShadow: AppColors.shadowElevated, // shadow-xl
                ),
                // `flex-col lg:flex-row items-center justify-between gap-8`.
                child: wide
                    ? Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          Expanded(child: textBlock),
                          const SizedBox(width: 27.2), // `lg:gap-8`
                          // `hidden lg:flex w-72 h-72 xl:w-80 xl:h-80 -mr-4`
                          // with the web's `scale-[1.15]` and float.
                          Transform.translate(
                            offset: const Offset(13.6, 0), // `-mr-4`
                            child: SizedBox(
                              width: xlUp ? 272 : 244.8,
                              height: xlUp ? 272 : 244.8,
                              child: IgnorePointer(
                                child: Transform.scale(
                                  scale: 1.15,
                                  child: Image.asset(
                                    'assets/images/AI_image.png',
                                    fit: BoxFit.contain,
                                    semanticLabel:
                                        'DocLink AI health assistant - symptom analysis and doctor recommendations',
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      )
                    : textBlock,
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// The blue "ASK AI" label — full-width under `sm`, a pill beside the
  /// prompt from `sm` (`px-4 sm:px-6 py-2.5 rounded-xl sm:rounded-full`).
  Widget _askAiButton({required double radius, required double horizontal}) =>
      Container(
        padding: EdgeInsets.symmetric(horizontal: horizontal, vertical: 8.5),
        decoration: BoxDecoration(
          color: AppColors.primary,
          borderRadius: BorderRadius.circular(radius),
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
            const Icon(LucideIcons.bot, size: 14, color: Colors.white),
            const SizedBox(width: 6.8),
            Text(
              'ASK AI'.tr,
              style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.0, // tracking-widest
                color: Colors.white,
              ),
            ),
          ],
        ),
      );
}
