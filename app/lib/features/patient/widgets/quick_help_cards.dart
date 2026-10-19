import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_dimensions.dart';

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
      child: Column(
        children: [
          // Row 1: Ask All Doctors & Chat with Doctor
          Row(
            children: [
              Expanded(
                child: _buildActionCard(
                  isDark: isDark,
                  icon: LucideIcons.messageSquare,
                  iconColor: AppColors.secondary,
                  badgeLabel: 'MULTI-EXPERT',
                  badgeColor: AppColors.secondary,
                  title: 'Ask All Doctors',
                  description: 'Post one question - get answers from verified doctors.',
                  buttonLabel: 'Ask Now',
                  buttonColor: AppColors.primary,
                  onTap: onAskAllDoctors,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _buildActionCard(
                  isDark: isDark,
                  icon: LucideIcons.stethoscope,
                  iconColor: AppColors.primary,
                  badgeLabel: 'ANONYMOUS',
                  badgeColor: AppColors.primary,
                  title: 'Chat with a Doctor',
                  description: 'Message privately for trusted advice without sharing identity.',
                  buttonLabel: 'Start Chat',
                  buttonColor: AppColors.secondary,
                  onTap: onChatWithDoctor,
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),

          // Row 2: Live Teleconsults & Health Roadmap
          Row(
            children: [
              Expanded(
                child: _buildTeleconsultCard(isDark),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _buildRoadmapCard(isDark),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildActionCard({
    required bool isDark,
    required IconData icon,
    required Color iconColor,
    required String badgeLabel,
    required Color badgeColor,
    required String title,
    required String description,
    required String buttonLabel,
    required Color buttonColor,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 195,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.slate200,
          ),
          boxShadow: AppColors.shadowSoft,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: iconColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: iconColor.withValues(alpha: 0.25),
                    ),
                  ),
                  child: Icon(icon, size: 18, color: iconColor),
                ),
                const SizedBox(width: 6),
                Flexible(
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                    decoration: BoxDecoration(
                      color: badgeColor.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
                      border: Border.all(
                        color: badgeColor.withValues(alpha: 0.2),
                      ),
                    ),
                    child: Text(
                      badgeLabel,
                      style: TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.3,
                        color: badgeColor,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Text(
              title,
              style: TextStyle(
                fontSize: 14.5,
                fontWeight: FontWeight.w900,
                letterSpacing: -0.3,
                color: isDark ? Colors.white : AppColors.slate900,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 4),
            Text(
              description,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w500,
                color: isDark ? AppColors.slate400 : AppColors.slate500,
                height: 1.4,
              ),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            const Spacer(),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7.5),
              decoration: BoxDecoration(
                color: buttonColor,
                borderRadius: BorderRadius.circular(10),
                boxShadow: [
                  BoxShadow(
                    color: buttonColor.withValues(alpha: 0.25),
                    blurRadius: 6,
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
                      fontSize: 9.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.3,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(width: 4),
                  const Icon(LucideIcons.arrowRight, size: 11, color: Colors.white),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTeleconsultCard(bool isDark) {
    return GestureDetector(
      onTap: onLiveTeleconsult,
      child: Container(
        height: 195,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.slate200,
          ),
          boxShadow: AppColors.shadowSoft,
        ),
        child: Stack(
          children: [
            Positioned(
              right: -10,
              bottom: 0,
              child: Opacity(
                opacity: 0.08,
                child: Image.asset(
                  'assets/images/doctor_consult.png',
                  width: 80,
                  height: 80,
                  fit: BoxFit.contain,
                  errorBuilder: (context, error, stackTrace) => const SizedBox(),
                ),
              ),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: AppColors.secondary.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: AppColors.secondary.withValues(alpha: 0.25),
                    ),
                  ),
                  child: const Icon(LucideIcons.phone, size: 18, color: AppColors.secondary),
                ),
                const SizedBox(height: 10),
                Text(
                  'Live Teleconsults',
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.3,
                    color: isDark ? Colors.white : AppColors.slate900,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                Text(
                  'Instant expert access via video and audio call.',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w500,
                    color: isDark ? AppColors.slate400 : AppColors.slate500,
                    height: 1.4,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 7.5),
                  decoration: BoxDecoration(
                    color: AppColors.secondary,
                    borderRadius: BorderRadius.circular(10),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.secondary.withValues(alpha: 0.25),
                        blurRadius: 6,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'Open Consult',
                        style: TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.3,
                          color: Colors.white,
                        ),
                      ),
                      SizedBox(width: 4),
                      Icon(LucideIcons.arrowRight, size: 11, color: Colors.white),
                    ],
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRoadmapCard(bool isDark) {
    return Container(
      height: 195,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isDark ? AppColors.cardBorderDark : AppColors.slate200,
        ),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: AppColors.secondary.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: const Icon(LucideIcons.shieldCheck, size: 16, color: AppColors.secondary),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Health Roadmap',
                  style: TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.3,
                    color: isDark ? Colors.white : AppColors.slate900,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            'From symptoms to care - guided steps.',
            style: TextStyle(
              fontSize: 9.5,
              fontWeight: FontWeight.w500,
              color: isDark ? AppColors.slate400 : AppColors.slate500,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          const Spacer(),
          // 4 Pathway Steps wrapped in Expanded children to eliminate right overflow
          Row(
            children: [
              Expanded(child: _buildStepItem('Symptoms', LucideIcons.activity, AppColors.primary, '01', isDark)),
              _buildStepDivider(isDark),
              Expanded(child: _buildStepItem('Match', LucideIcons.user, AppColors.secondary, '02', isDark)),
              _buildStepDivider(isDark),
              Expanded(child: _buildStepItem('Book', LucideIcons.search, AppColors.primary, '03', isDark)),
              _buildStepDivider(isDark),
              Expanded(child: _buildStepItem('Care', LucideIcons.calendar, AppColors.secondary, '04', isDark)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStepDivider(bool isDark) {
    return Container(
      width: 4,
      height: 1,
      color: isDark ? AppColors.slate700 : AppColors.slate300,
      margin: const EdgeInsets.only(bottom: 14),
    );
  }

  Widget _buildStepItem(String name, IconData icon, Color color, String num, bool isDark) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 25,
          height: 25,
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate800 : AppColors.slate50,
            shape: BoxShape.circle,
            border: Border.all(
              color: (isDark ? AppColors.slate700 : AppColors.slate200).withValues(alpha: 0.8),
            ),
          ),
          child: Icon(icon, size: 12, color: color),
        ),
        const SizedBox(height: 3),
        Text(
          name,
          style: TextStyle(
            fontSize: 7.5,
            fontWeight: FontWeight.w800,
            color: isDark ? AppColors.slate300 : AppColors.slate600,
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          textAlign: TextAlign.center,
        ),
        Text(
          num,
          style: TextStyle(
            fontSize: 6.5,
            fontWeight: FontWeight.bold,
            color: isDark ? AppColors.slate500 : AppColors.slate400,
          ),
          maxLines: 1,
        ),
      ],
    );
  }
}
