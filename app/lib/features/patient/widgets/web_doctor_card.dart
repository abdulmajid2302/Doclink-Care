import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utils/doctor_search.dart';
import '../models/doctor_model.dart';

/// Premium full-width doctor card for the specialist directory.
///
/// Features a layered glassmorphism design with gradient accent strip,
/// animated hover states, rich badge system, and elevated CTA button
/// with subtle glow effect. Supports dark mode out of the box.
class WebDoctorCard extends StatefulWidget {
  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback onViewProfile;

  const WebDoctorCard({
    super.key,
    required this.doctor,
    required this.onBook,
    required this.onViewProfile,
  });

  @override
  State<WebDoctorCard> createState() => _WebDoctorCardState();
}

class _WebDoctorCardState extends State<WebDoctorCard>
    with SingleTickerProviderStateMixin {
  bool _pressed = false;

  Future<void> _openGoogleMaps(String query) async {
    final uri = Uri.parse(
        'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(query)}');
    try {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final strong = isDark ? Colors.white : AppColors.slate900;
    final doc = widget.doctor;

    return GestureDetector(
      onTapDown: (_) => setState(() => _pressed = true),
      onTapUp: (_) => setState(() => _pressed = false),
      onTapCancel: () => setState(() => _pressed = false),
      child: AnimatedScale(
        scale: _pressed ? 0.985 : 1.0,
        duration: const Duration(milliseconds: 150),
        curve: Curves.easeOut,
        child: Container(
          width: double.infinity,
          margin: const EdgeInsets.symmetric(vertical: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            // Subtle gradient border effect
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: isDark
                  ? [
                      AppColors.primary.withValues(alpha: 0.15),
                      AppColors.slate800.withValues(alpha: 0.4),
                      AppColors.secondary.withValues(alpha: 0.08),
                    ]
                  : [
                      AppColors.primary.withValues(alpha: 0.12),
                      Colors.white.withValues(alpha: 0.8),
                      AppColors.secondary.withValues(alpha: 0.06),
                    ],
            ),
          ),
          child: Padding(
            padding: const EdgeInsets.all(1.2), // gradient border thickness
            child: Container(
              decoration: BoxDecoration(
                color: isDark
                    ? AppColors.cardDark.withValues(alpha: 0.97)
                    : Colors.white,
                borderRadius: BorderRadius.circular(20.8),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.primary.withValues(alpha: isDark ? 0.08 : 0.06),
                    blurRadius: 24,
                    spreadRadius: -4,
                    offset: const Offset(0, 10),
                  ),
                  BoxShadow(
                    color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.03),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  borderRadius: BorderRadius.circular(20.8),
                  onTap: widget.onViewProfile,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // ── Top accent strip ──
                      Container(
                        height: 3,
                        margin: const EdgeInsets.symmetric(horizontal: 24),
                        decoration: BoxDecoration(
                          borderRadius: const BorderRadius.only(
                            bottomLeft: Radius.circular(4),
                            bottomRight: Radius.circular(4),
                          ),
                          gradient: doc.emergencyAvailableNow
                              ? const LinearGradient(colors: [
                                  Color(0xFFEF4444),
                                  Color(0xFFF97316),
                                ])
                              : const LinearGradient(colors: [
                                  Color(0xFF38B6FF),
                                  Color(0xFF7ED957),
                                ]),
                        ),
                      ),

                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // ══════════════════════════════
                            //  TOP ROW: Avatar + Info
                            // ══════════════════════════════
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                // ── Premium Avatar ──
                                _buildAvatar(doc, isDark),

                                const SizedBox(width: 14),

                                // ── Info Column ──
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      // Badges row
                                      _buildBadgesRow(doc, isDark),
                                      const SizedBox(height: 8),

                                      // Doctor name
                                      Text(
                                        'Dr. ${doc.name}',
                                        style: TextStyle(
                                          fontFamily: 'Inter',
                                          fontSize: 17,
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: -0.5,
                                          color: strong,
                                          height: 1.2,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),

                                      const SizedBox(height: 3),

                                      // Specialty
                                      Row(
                                        children: [
                                          Container(
                                            width: 6,
                                            height: 6,
                                            decoration: const BoxDecoration(
                                              color: AppColors.success,
                                              shape: BoxShape.circle,
                                            ),
                                          ),
                                          const SizedBox(width: 6),
                                          Expanded(
                                            child: Text(
                                              getEasySpecialtyBadge(doc.specialty),
                                              style: const TextStyle(
                                                fontSize: 10,
                                                fontWeight: FontWeight.w800,
                                                letterSpacing: 0.7,
                                                color: AppColors.successText,
                                              ),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                        ],
                                      ),

                                      const SizedBox(height: 10),

                                      // Stats row
                                      _buildStatsRow(doc, isDark),
                                    ],
                                  ),
                                ),
                              ],
                            ),

                            const SizedBox(height: 14),

                            // ══════════════════════════════
                            //  FOOTER: Fee + Actions
                            // ══════════════════════════════
                            _buildFooter(doc, isDark, strong),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  // ──────────────────────────────────────────
  //  Premium Avatar with layered ring + badge
  // ──────────────────────────────────────────
  Widget _buildAvatar(DoctorModel doc, bool isDark) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        // Soft outer glow
        Container(
          width: 72,
          height: 72,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            gradient: const SweepGradient(
              colors: [
                Color(0xFF38B6FF),
                Color(0xFF7ED957),
                Color(0xFF38B6FF),
              ],
            ),
            boxShadow: [
              BoxShadow(
                color: AppColors.primary.withValues(alpha: 0.25),
                blurRadius: 18,
                spreadRadius: -4,
              ),
            ],
          ),
          child: Padding(
            padding: const EdgeInsets.all(2.2),
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(19.8),
                color: isDark ? AppColors.cardDark : Colors.white,
              ),
              child: Padding(
                padding: const EdgeInsets.all(2.2),
                child: Container(
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(17.6),
                    color: AppColors.primary.withValues(alpha: 0.1),
                  ),
                  child: Center(
                    child: Text(
                      doc.initials,
                      style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                        color: AppColors.primary,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),

        // Verified badge
        Positioned(
          bottom: -4,
          right: -4,
          child: Container(
            width: 24,
            height: 24,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: AppColors.primaryGradient,
              border: Border.all(
                color: isDark ? AppColors.cardDark : Colors.white,
                width: 2.5,
              ),
              boxShadow: [
                BoxShadow(
                  color: AppColors.primary.withValues(alpha: 0.35),
                  blurRadius: 8,
                  spreadRadius: -1,
                ),
              ],
            ),
            child: const Icon(
              LucideIcons.shieldCheck,
              size: 12,
              color: Colors.white,
            ),
          ),
        ),
      ],
    );
  }

  // ──────────────────────────────────────────
  //  Badges Row
  // ──────────────────────────────────────────
  Widget _buildBadgesRow(DoctorModel doc, bool isDark) {
    return Wrap(
      spacing: 6,
      runSpacing: 5,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        // Available pill
        _GlowPill(
          color: AppColors.success,
          backgroundColor: AppColors.successSurface,
          borderColor: const Color(0xFF86EFAC),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 5,
                height: 5,
                decoration: BoxDecoration(
                  color: AppColors.success,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.success.withValues(alpha: 0.6),
                      blurRadius: 4,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 5),
              const Text(
                'AVAILABLE',
                style: TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.5,
                  color: AppColors.successText,
                ),
              ),
            ],
          ),
        ),

        // Emergency badge
        if (doc.emergencyAvailableNow)
          _GlowPill(
            color: AppColors.emergency,
            backgroundColor: AppColors.dangerSurface,
            borderColor: const Color(0xFFFCA5A5),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(LucideIcons.zap, size: 9, color: AppColors.red600),
                SizedBox(width: 4),
                Text(
                  'EMERGENCY',
                  style: TextStyle(
                    fontSize: 8.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.5,
                    color: AppColors.red600,
                  ),
                ),
              ],
            ),
          ),

        // Distance
        if (doc.distance != null)
          _GlowPill(
            color: AppColors.primary,
            backgroundColor: AppColors.primaryLight,
            borderColor: AppColors.primary.withValues(alpha: 0.2),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(LucideIcons.mapPin,
                    size: 9, color: AppColors.primary),
                const SizedBox(width: 4),
                Text(
                  '${doc.distance!.toStringAsFixed(1)} km',
                  style: const TextStyle(
                    fontSize: 8.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.3,
                    color: AppColors.primary,
                  ),
                ),
              ],
            ),
          ),

        // Rating
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
          decoration: BoxDecoration(
            color: AppColors.warningSurface,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(
              color: AppColors.elite.withValues(alpha: 0.2),
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(LucideIcons.star, size: 10, color: AppColors.elite),
              const SizedBox(width: 3),
              Text(
                doc.rating.toStringAsFixed(1),
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  color: AppColors.warningText,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ──────────────────────────────────────────
  //  Stats Row
  // ──────────────────────────────────────────
  Widget _buildStatsRow(DoctorModel doc, bool isDark) {
    return Row(
      children: [
        _StatChip(
          icon: LucideIcons.activity,
          label: '${doc.experience}+ Yrs',
          isDark: isDark,
        ),
        _StatDot(),
        _StatChip(
          icon: LucideIcons.messageSquare,
          label: '${doc.numReviews} Reviews',
          isDark: isDark,
        ),
      ],
    );
  }

  // ──────────────────────────────────────────
  //  Footer: Fee + CTA
  // ──────────────────────────────────────────
  Widget _buildFooter(DoctorModel doc, bool isDark, Color strong) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.only(top: 12),
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(
            color: isDark
                ? AppColors.slate800.withValues(alpha: 0.8)
                : AppColors.slate100,
          ),
        ),
      ),
      child: Row(
        children: [
          // Fee block
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'CONSULT FEE',
                style: TextStyle(
                  fontSize: 8.5,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.2,
                  color: isDark ? AppColors.slate500 : AppColors.slate400,
                ),
              ),
              const SizedBox(height: 2),
              Row(
                crossAxisAlignment: CrossAxisAlignment.baseline,
                textBaseline: TextBaseline.alphabetic,
                children: [
                  Text(
                    'Rs. ${doc.fees}',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      letterSpacing: -0.5,
                      color: strong,
                    ),
                  ),
                  const SizedBox(width: 4),
                  Text(
                    'PKR',
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w700,
                      color: isDark ? AppColors.slate500 : AppColors.slate400,
                    ),
                  ),
                ],
              ),
            ],
          ),

          const Spacer(),

          // Action buttons
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Map button
              _ActionIcon(
                icon: LucideIcons.mapPin,
                isDark: isDark,
                onTap: () => _openGoogleMaps(
                    '${doc.clinicName}, ${doc.address}, ${doc.city}'),
              ),

              const SizedBox(width: 8),

              // Book Now CTA
              GestureDetector(
                onTap: widget.onBook,
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                  decoration: BoxDecoration(
                    gradient: AppColors.primaryGradient,
                    borderRadius: BorderRadius.circular(14),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.primary.withValues(alpha: 0.35),
                        blurRadius: 14,
                        spreadRadius: -2,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'BOOK NOW',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                          color: Colors.white,
                        ),
                      ),
                      SizedBox(width: 6),
                      Icon(LucideIcons.arrowRight,
                          size: 14, color: Colors.white),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ═══════════════════════════════════════════════
//  Private helper widgets
// ═══════════════════════════════════════════════

/// Badge pill with subtle colored glow.
class _GlowPill extends StatelessWidget {
  final Color color;
  final Color backgroundColor;
  final Color borderColor;
  final Widget child;

  const _GlowPill({
    required this.color,
    required this.backgroundColor,
    required this.borderColor,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: borderColor, width: 0.8),
      ),
      child: child,
    );
  }
}

/// Compact stat chip (experience, reviews).
class _StatChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool isDark;

  const _StatChip({
    required this.icon,
    required this.label,
    required this.isDark,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon,
            size: 12,
            color: isDark ? AppColors.slate500 : AppColors.slate300),
        const SizedBox(width: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.2,
            color: isDark ? AppColors.slate400 : AppColors.slate400,
          ),
        ),
      ],
    );
  }
}

/// Small separator dot between stat chips.
class _StatDot extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 6),
      width: 3,
      height: 3,
      decoration: const BoxDecoration(
        color: AppColors.slate200,
        shape: BoxShape.circle,
      ),
    );
  }
}

/// Circular action button (map, phone, etc).
class _ActionIcon extends StatelessWidget {
  final IconData icon;
  final bool isDark;
  final VoidCallback onTap;

  const _ActionIcon({
    required this.icon,
    required this.isDark,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: isDark
              ? AppColors.slate800
              : Colors.white,
          borderRadius: BorderRadius.circular(13),
          border: Border.all(
            color: isDark ? AppColors.slate700 : AppColors.slate200,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.04),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Icon(icon, size: 18, color: AppColors.primary),
      ),
    );
  }
}
