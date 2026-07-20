import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';
import '../../core/constants/promo_images.dart';
import '../../core/constants/strings.dart';
import '../theme/doclink_web_styles.dart';

/// AI Disease Detector hero — `DoctorDiscovery.jsx` dark card.
class PatientAiHeroCard extends StatelessWidget {
  const PatientAiHeroCard({super.key, required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
      child: Material(
        color: AppColors.navy,
        borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Ink(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
              border: Border.all(color: Colors.white.withValues(alpha: 0.05)),
              boxShadow: DocLinkWebStyles.blueGlow,
            ),
            padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Positioned(
                  top: -80,
                  right: -80,
                  child: Container(
                    width: 220,
                    height: 220,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: const Color(0xFF2563EB).withValues(alpha: 0.12),
                    ),
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.05),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.auto_awesome, color: AppColors.docLinkBlue, size: 12),
                          const SizedBox(width: 8),
                          Text(
                            AppStrings.smartDiscovery.toUpperCase(),
                            style: TextStyle(
                              color: AppColors.docLinkBlue,
                              fontSize: 10,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    RichText(
                      text: const TextSpan(
                        style: TextStyle(
                          fontSize: 32,
                          fontWeight: FontWeight.w900,
                          height: 1.05,
                          letterSpacing: -0.5,
                        ),
                        children: [
                          TextSpan(text: 'AI Disease\n', style: TextStyle(color: Colors.white)),
                          TextSpan(text: 'Detector', style: TextStyle(color: AppColors.docLinkBlue)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      AppStrings.aiDiseaseSubtitle,
                      style: TextStyle(
                        color: DocLinkWebStyles.slate400,
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        height: 1.5,
                      ),
                    ),
                    const SizedBox(height: 20),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E293B).withValues(alpha: 0.85),
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                              child: Text(
                                AppStrings.whatBringsYouIn,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: DocLinkWebStyles.slate400,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                            decoration: BoxDecoration(
                              color: AppColors.docLinkBlue,
                              borderRadius: BorderRadius.circular(999),
                              boxShadow: [
                                BoxShadow(
                                  color: AppColors.docLinkBlue.withValues(alpha: 0.35),
                                  blurRadius: 16,
                                  offset: const Offset(0, 6),
                                ),
                              ],
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.smart_toy_outlined, color: Colors.white, size: 14),
                                const SizedBox(width: 8),
                                Text(
                                  AppStrings.askAi.toUpperCase(),
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w900,
                                    fontSize: 10,
                                    letterSpacing: 1.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Live Teleconsults promo card.
class PatientTeleconsultCard extends StatelessWidget {
  const PatientTeleconsultCard({super.key, this.onTap});

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Material(
        color: AppColors.docLinkBlue,
        borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Ink(
            height: 160,
            child: Stack(
              fit: StackFit.expand,
              children: [
                Positioned(
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: MediaQuery.sizeOf(context).width * 0.42,
                  child: Opacity(
                    opacity: 0.22,
                    child: CachedNetworkImage(
                      imageUrl: PromoImages.teleconsultDoctor,
                      fit: BoxFit.cover,
                      alignment: Alignment.topCenter,
                      errorWidget: (_, __, ___) => const SizedBox.shrink(),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: const Icon(Icons.phone_in_talk_outlined, color: Colors.white, size: 24),
                      ),
                      const Spacer(),
                      Text(
                        AppStrings.liveTeleconsults.toUpperCase(),
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w900,
                          fontSize: 22,
                          letterSpacing: -0.5,
                          height: 1.1,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        AppStrings.instantExpertAccess.toUpperCase(),
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.85),
                          fontWeight: FontWeight.w700,
                          fontSize: 10,
                          letterSpacing: 2,
                        ),
                      ),
                    ],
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

/// Health Roadmap card with step icons.
class PatientHealthRoadmapCard extends StatelessWidget {
  const PatientHealthRoadmapCard({super.key});

  @override
  Widget build(BuildContext context) {
    const steps = [
      (Icons.monitor_heart_outlined, '01', AppStrings.roadmapSymptoms),
      (Icons.person_search_outlined, '02', AppStrings.roadmapMatch),
      (Icons.search, '03', AppStrings.roadmapBook),
      (Icons.calendar_month_outlined, '04', AppStrings.roadmapCare),
    ];

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
          border: Border.all(color: DocLinkWebStyles.slate100),
          boxShadow: DocLinkWebStyles.cardShadow,
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          children: [
            Positioned(
              right: 0,
              top: 0,
              bottom: 0,
              width: 120,
              child: Opacity(
                opacity: 0.1,
                child: CachedNetworkImage(
                  imageUrl: PromoImages.healthRoadmapDoctor,
                  fit: BoxFit.cover,
                  errorWidget: (_, __, ___) => const SizedBox.shrink(),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.verified_user_outlined, color: AppColors.secondaryGreen, size: 18),
                      const SizedBox(width: 10),
                      Text(
                        AppStrings.healthRoadmap.toUpperCase(),
                        style: DocLinkWebStyles.labelCaps(context, size: 10, color: DocLinkWebStyles.slate400),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  Row(
                    children: [
                      for (final step in steps) ...[
                        Expanded(
                          child: Column(
                            children: [
                              Container(
                                width: 40,
                                height: 40,
                                decoration: BoxDecoration(
                                  color: DocLinkWebStyles.slate50,
                                  shape: BoxShape.circle,
                                  border: Border.all(color: DocLinkWebStyles.slate100),
                                ),
                                child: Icon(step.$1, color: AppColors.docLinkBlue, size: 16),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                step.$3.toUpperCase(),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                textAlign: TextAlign.center,
                                style: DocLinkWebStyles.labelCaps(context, size: 7),
                              ),
                              Text(
                                step.$2,
                                style: TextStyle(
                                  fontSize: 7,
                                  fontWeight: FontWeight.w700,
                                  color: DocLinkWebStyles.slate200,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Section badge header used for Elite / Medical Directory blocks.
class PatientDiscoverySectionHeader extends StatelessWidget {
  const PatientDiscoverySectionHeader({
    super.key,
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.badgeColor,
    this.trailing,
    this.rotateBadge = true,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final Color badgeColor;
  final Widget? trailing;
  final bool rotateBadge;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 24, 16, 16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              Transform.rotate(
                angle: rotateBadge ? -0.05 : 0,
                child: Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    color: badgeColor,
                    borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
                    boxShadow: [
                      BoxShadow(
                        color: badgeColor.withValues(alpha: 0.4),
                        blurRadius: 40,
                        offset: const Offset(0, 20),
                        spreadRadius: -10,
                      ),
                    ],
                  ),
                  child: Icon(icon, color: Colors.white, size: 26),
                ),
              ),
              Positioned(
                top: -4,
                right: -4,
                child: Container(
                  width: 22,
                  height: 22,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                    boxShadow: DocLinkWebStyles.cardShadow,
                  ),
                  child: Icon(
                    Icons.auto_awesome,
                    size: 12,
                    color: badgeColor == AppColors.warningAmber ? AppColors.warningAmber : AppColors.docLinkBlue,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title.toUpperCase(),
                  style: DocLinkWebStyles.sectionTitle(context),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Container(
                      width: 32,
                      height: 2,
                      color: badgeColor.withValues(alpha: 0.3),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        subtitle.toUpperCase(),
                        style: DocLinkWebStyles.labelCaps(
                          context,
                          size: 9,
                          color: badgeColor == AppColors.warningAmber
                              ? AppColors.warningAmber
                              : DocLinkWebStyles.slate400,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          if (trailing != null) trailing!,
        ],
      ),
    );
  }
}
