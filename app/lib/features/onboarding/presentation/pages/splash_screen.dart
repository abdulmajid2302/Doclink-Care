import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';

/// Premium animated splash — logo reveal, glow, and smooth progress.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with TickerProviderStateMixin {
  late final AnimationController _introController;
  late final AnimationController _glowController;
  late final Animation<double> _logoScale;
  late final Animation<double> _logoOpacity;
  late final Animation<double> _titleOpacity;
  late final Animation<Offset> _titleSlide;
  late final Animation<double> _shimmer;
  late final Animation<double> _progress;

  @override
  void initState() {
    super.initState();
    _introController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3200),
    );
    _glowController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat(reverse: true);

    _logoScale = Tween<double>(begin: 0.5, end: 1).animate(
      CurvedAnimation(
        parent: _introController,
        curve: const Interval(0, 0.45, curve: Curves.easeOutBack),
      ),
    );
    _logoOpacity = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _introController, curve: const Interval(0, 0.3, curve: Curves.easeOut)),
    );
    _titleOpacity = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _introController, curve: const Interval(0.35, 0.65, curve: Curves.easeOut)),
    );
    _titleSlide = Tween<Offset>(begin: const Offset(0, 0.35), end: Offset.zero).animate(
      CurvedAnimation(parent: _introController, curve: const Interval(0.35, 0.7, curve: Curves.easeOutCubic)),
    );
    _shimmer = Tween<double>(begin: -1.2, end: 1.2).animate(
      CurvedAnimation(parent: _introController, curve: const Interval(0.5, 1, curve: Curves.easeInOut)),
    );
    _progress = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _introController, curve: Curves.easeInOut),
    );

    _introController.forward();
  }

  @override
  void dispose() {
    _introController.dispose();
    _glowController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: AnimatedBuilder(
        animation: Listenable.merge([_introController, _glowController]),
        builder: (context, child) {
          final glow = 0.12 + (_glowController.value * 0.1);
          return Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  const Color(0xFFF0F9FF),
                  AppColors.white,
                  AppColors.docLinkGreen.withValues(alpha: 0.07 + glow * 0.05),
                ],
              ),
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                ...List.generate(3, (i) {
                  final size = 280.0 - (i * 40);
                  return Transform.rotate(
                    angle: _introController.value * math.pi * (i.isEven ? 1 : -1),
                    child: Container(
                      width: size,
                      height: size,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: AppColors.docLinkBlue.withValues(alpha: 0.08 + i * 0.04),
                          width: 1.5,
                        ),
                      ),
                    ),
                  );
                }),
                Opacity(
                  opacity: _logoOpacity.value,
                  child: Transform.scale(
                    scale: _logoScale.value,
                    child: _LogoBadge(glow: glow),
                  ),
                ),
                Positioned(
                  top: MediaQuery.sizeOf(context).height * 0.58,
                  left: 32,
                  right: 32,
                  child: SlideTransition(
                    position: _titleSlide,
                    child: FadeTransition(
                      opacity: _titleOpacity,
                      child: Column(
                        children: [
                          const _DocLinkTitle(),
                          const SizedBox(height: AppDimensions.sm),
                          Text(
                            AppStrings.premiumMedicalAccess,
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                  color: AppColors.textSecondary,
                                  fontWeight: FontWeight.w500,
                                ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: MediaQuery.sizeOf(context).height * 0.28,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(999),
                    child: SizedBox(
                      width: 150,
                      height: 150,
                      child: Transform.translate(
                        offset: Offset(_shimmer.value * 80, 0),
                        child: Container(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                Colors.transparent,
                                AppColors.docLinkBlue.withValues(alpha: 0.15),
                                Colors.transparent,
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                Positioned(
                  left: 40,
                  right: 40,
                  bottom: 56,
                  child: Column(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(999),
                        child: LinearProgressIndicator(
                          value: _progress.value,
                          minHeight: 5,
                          backgroundColor: AppColors.borderLight,
                          color: AppColors.docLinkBlue,
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Preparing your patient portal…',
                        style: TextStyle(
                          color: AppColors.textSecondary.withValues(alpha: 0.85),
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.2,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _LogoBadge extends StatelessWidget {
  const _LogoBadge({required this.glow});
  final double glow;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 148,
      height: 148,
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(36),
        border: Border.all(color: AppColors.docLinkBlue.withValues(alpha: 0.15)),
        boxShadow: [
          BoxShadow(
            color: AppColors.docLinkBlue.withValues(alpha: glow),
            blurRadius: 48,
            spreadRadius: 4,
            offset: const Offset(0, 16),
          ),
          BoxShadow(
            color: AppColors.docLinkGreen.withValues(alpha: glow * 0.4),
            blurRadius: 32,
            spreadRadius: 2,
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(32),
        child: Image.asset(
          AppConstants.docLinkLogoAsset,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => const Icon(
            Icons.local_hospital_rounded,
            size: 64,
            color: AppColors.docLinkBlue,
          ),
        ),
      ),
    );
  }
}

class _DocLinkTitle extends StatelessWidget {
  const _DocLinkTitle();

  @override
  Widget build(BuildContext context) {
    return RichText(
      textAlign: TextAlign.center,
      text: TextSpan(
        style: Theme.of(context).textTheme.displayLarge?.copyWith(
              fontSize: 44,
              fontWeight: FontWeight.w800,
              letterSpacing: -1.5,
            ),
        children: const [
          TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
          TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
        ],
      ),
    );
  }
}
