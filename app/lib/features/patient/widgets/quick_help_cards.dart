import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';

/// Quick Action Cards prominently featuring large, photorealistic doctor portraits
/// and streamlined healthcare actions for teleconsultation, messaging, questions & roadmap.
class QuickHelpCards extends StatelessWidget {
  final VoidCallback onAskAllDoctors;
  final VoidCallback onChatWithDoctor;
  final VoidCallback onLiveTeleconsult;

  const QuickHelpCards({
    super.key,
    required this.onAskAllDoctors,
    required this.onChatWithDoctor,
    required this.onLiveTeleconsult,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 0, 14, 28),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isCompact = constraints.maxWidth < 680;

          if (isCompact) {
            // Stacked 4 cards with full width and large doctor hero visuals
            return Column(
              children: [
                _buildLiveTeleconsultCard(isDark: isDark),
                const SizedBox(height: 14),
                _buildChatDoctorCard(isDark: isDark),
                const SizedBox(height: 14),
                _buildAskAllDoctorsCard(isDark: isDark),
                const SizedBox(height: 14),
                _buildHealthRoadmapCard(isDark: isDark),
              ],
            );
          }

          // Desktop & Wide Tablet: 2x2 Grid with large doctor visuals
          return Column(
            children: [
              // Row 1: Live Teleconsults & Chat with Doctor
              Row(
                children: [
                  Expanded(
                    child: _buildLiveTeleconsultCard(isDark: isDark),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: _buildChatDoctorCard(isDark: isDark),
                  ),
                ],
              ),
              const SizedBox(height: 14),

              // Row 2: Ask All Doctors & Health Roadmap
              Row(
                children: [
                  Expanded(
                    child: _buildAskAllDoctorsCard(isDark: isDark),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: _buildHealthRoadmapCard(isDark: isDark),
                  ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }

  /// Card 1: Live Teleconsults — Features Large Male MD in Lab Coat with Stethoscope
  Widget _buildLiveTeleconsultCard({required bool isDark}) {
    return _buildHeroActionCard(
      isDark: isDark,
      onTap: onLiveTeleconsult,
      badgeLabel: 'LIVE VIDEO • 2 MINS',
      badgeIcon: LucideIcons.video,
      badgeColor: const Color(0xFF10B981),
      title: 'Live Teleconsults',
      description: 'Instant face-to-face consultation with top verified doctors on duty.',
      buttonLabel: 'Open Consult',
      buttonColor: const Color(0xFF10B981),
      buttonIcon: LucideIcons.arrowRight,
      imageAsset: 'assets/images/doctor_teleconsult.jpg',
      imageStatusLabel: 'ONLINE NOW',
      imageStatusColor: const Color(0xFF10B981),
    );
  }

  /// Card 2: Chat with a Doctor — Features Large Female MD Specialist in White Coat
  Widget _buildChatDoctorCard({required bool isDark}) {
    return _buildHeroActionCard(
      isDark: isDark,
      onTap: onChatWithDoctor,
      badgeLabel: '100% PRIVATE • INSTANT',
      badgeIcon: LucideIcons.messageSquare,
      badgeColor: AppColors.primary,
      title: 'Chat with a Doctor',
      description: 'Confidential 1-on-1 medical advice and quick symptom triage.',
      buttonLabel: 'Start Chat',
      buttonColor: AppColors.primary,
      buttonIcon: LucideIcons.messageCircle,
      imageAsset: 'assets/images/doctor_female_chat.jpg',
      imageStatusLabel: 'VERIFIED MD',
      imageStatusColor: AppColors.primary,
    );
  }

  /// Card 3: Ask All Doctors — Features Diverse Medical Specialist Team
  Widget _buildAskAllDoctorsCard({required bool isDark}) {
    return _buildHeroActionCard(
      isDark: isDark,
      onTap: onAskAllDoctors,
      badgeLabel: 'MULTI-EXPERT BOARD',
      badgeIcon: LucideIcons.users,
      badgeColor: const Color(0xFF8B5CF6),
      title: 'Ask All Doctors',
      description: 'Post one question — receive answers from multiple certified specialists.',
      buttonLabel: 'Ask Question',
      buttonColor: const Color(0xFF8B5CF6),
      buttonIcon: LucideIcons.helpCircle,
      imageAsset: 'assets/images/doctors_team_consult.jpg',
      imageStatusLabel: 'MD PANEL',
      imageStatusColor: const Color(0xFF8B5CF6),
    );
  }

  /// Card 4: Health Roadmap — Features Healthcare Pathway with Health Shield
  Widget _buildHealthRoadmapCard({required bool isDark}) {
    final strong = isDark ? Colors.white : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;

    return Container(
      height: 200,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(
          color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
          width: 1.1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.35 : 0.05),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          // Left Content: Title, Description & Step Badges
          Expanded(
            flex: 3,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Badge
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF59E0B).withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: const Color(0xFFF59E0B).withValues(alpha: 0.3),
                          width: 0.8,
                        ),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(LucideIcons.shieldCheck, size: 10, color: Color(0xFFF59E0B)),
                          SizedBox(width: 4),
                          Text(
                            'CLINICAL ROADMAP',
                            style: TextStyle(
                              fontSize: 8.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                              color: Color(0xFFF59E0B),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),

                    // Title
                    Text(
                      'Health Roadmap',
                      style: TextStyle(
                        fontSize: 16.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.4,
                        color: strong,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 3),

                    // Description
                    Text(
                      'From symptoms to care — step-by-step guidance.',
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w500,
                        color: muted,
                        height: 1.3,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),

                // 4 Pathway Steps
                Row(
                  children: [
                    _buildStepChip('Symptoms', LucideIcons.activity, const Color(0xFF38B6FF), '01', isDark),
                    _buildStepLine(isDark),
                    _buildStepChip('Match', LucideIcons.userCheck, const Color(0xFF10B981), '02', isDark),
                    _buildStepLine(isDark),
                    _buildStepChip('Consult', LucideIcons.video, const Color(0xFFF59E0B), '03', isDark),
                    _buildStepLine(isDark),
                    _buildStepChip('Heal', LucideIcons.heartPulse, const Color(0xFFEC4899), '04', isDark),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),

          // Right Hero Visual: Large Image Container
          _buildHeroImageContainer(
            imageAsset: 'assets/images/health_roadmap_shield.jpg',
            badgeLabel: 'GUIDED CARE',
            badgeColor: const Color(0xFFF59E0B),
            isDark: isDark,
          ),
        ],
      ),
    );
  }

  /// Shared Component for Action Cards with Large Doctor Hero Image on the Right
  Widget _buildHeroActionCard({
    required bool isDark,
    required VoidCallback onTap,
    required String badgeLabel,
    required IconData badgeIcon,
    required Color badgeColor,
    required String title,
    required String description,
    required String buttonLabel,
    required Color buttonColor,
    required IconData buttonIcon,
    required String imageAsset,
    required String imageStatusLabel,
    required Color imageStatusColor,
  }) {
    final strong = isDark ? Colors.white : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(22),
      child: Container(
        height: 200,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF0F172A) : Colors.white,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
            width: 1.1,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: isDark ? 0.35 : 0.05),
              blurRadius: 16,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Row(
          children: [
            // Left Content: Title, Description, and CTA Button
            Expanded(
              flex: 3,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Badge Pill
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
                        decoration: BoxDecoration(
                          color: badgeColor.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: badgeColor.withValues(alpha: 0.3),
                            width: 0.8,
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(badgeIcon, size: 10, color: badgeColor),
                            const SizedBox(width: 4),
                            Flexible(
                              child: Text(
                                badgeLabel,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 8.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.4,
                                  color: badgeColor,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 8),

                      // Title
                      Text(
                        title,
                        style: TextStyle(
                          fontSize: 16.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.4,
                          color: strong,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),

                      // Description
                      Text(
                        description,
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w500,
                          color: muted,
                          height: 1.35,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),

                  // Bottom Action CTA Button
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8.5),
                    decoration: BoxDecoration(
                      color: buttonColor,
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: [
                        BoxShadow(
                          color: buttonColor.withValues(alpha: 0.35),
                          blurRadius: 8,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          buttonLabel,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.3,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(width: 5),
                        Icon(buttonIcon, size: 13, color: Colors.white),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),

            // Right Hero Visual: Large, High-Res Doctor Portrait
            _buildHeroImageContainer(
              imageAsset: imageAsset,
              badgeLabel: imageStatusLabel,
              badgeColor: imageStatusColor,
              isDark: isDark,
            ),
          ],
        ),
      ),
    );
  }

  /// Builds a Large, High-Definition Doctor Image Container (Prominent on the Card)
  Widget _buildHeroImageContainer({
    required String imageAsset,
    required String badgeLabel,
    required Color badgeColor,
    required bool isDark,
  }) {
    return Stack(
      children: [
        // Large Doctor Image Container
        Container(
          width: 122,
          height: 168,
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: isDark ? AppColors.slate700 : AppColors.slate200,
              width: 1.1,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.08),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(17),
            child: Image.asset(
              imageAsset,
              width: 122,
              height: 168,
              fit: BoxFit.cover,
              filterQuality: FilterQuality.high,
              errorBuilder: (_, _, _) => Container(
                color: badgeColor.withValues(alpha: 0.15),
                child: Center(
                  child: Icon(LucideIcons.user, color: badgeColor, size: 36),
                ),
              ),
            ),
          ),
        ),

        // Floating Status Badge on Top Right
        Positioned(
          top: 8,
          right: 8,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
            decoration: BoxDecoration(
              color: Colors.black.withValues(alpha: 0.78),
              borderRadius: BorderRadius.circular(7),
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.25),
                width: 0.8,
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 5.5,
                  height: 5.5,
                  decoration: BoxDecoration(
                    color: badgeColor,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: badgeColor,
                        blurRadius: 4,
                        spreadRadius: 1,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 4),
                Text(
                  badgeLabel,
                  style: const TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.4,
                    color: Colors.white,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildStepChip(String label, IconData icon, Color color, String stepNum, bool isDark) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 26,
          height: 26,
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.12),
            shape: BoxShape.circle,
            border: Border.all(color: color.withValues(alpha: 0.3)),
          ),
          child: Icon(icon, size: 12, color: color),
        ),
        const SizedBox(height: 3),
        Text(
          label,
          style: TextStyle(
            fontSize: 8,
            fontWeight: FontWeight.w800,
            color: isDark ? AppColors.slate300 : AppColors.slate700,
          ),
        ),
      ],
    );
  }

  Widget _buildStepLine(bool isDark) {
    return Expanded(
      child: Container(
        height: 1.5,
        margin: const EdgeInsets.only(bottom: 12),
        color: isDark ? AppColors.slate700 : AppColors.slate200,
      ),
    );
  }
}
