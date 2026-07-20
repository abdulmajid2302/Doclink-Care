import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';

/// Animated launch screen with gradient, rings, and logo reveal.
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with TickerProviderStateMixin {
  late final AnimationController _mainController;
  late final AnimationController _pulseController;
  late final Animation<double> _logoScale;
  late final Animation<double> _logoFade;
  late final Animation<double> _titleSlide;
  late final Animation<double> _titleFade;
  late final Animation<double> _ringRotation;
  late final Animation<double> _progress;

  @override
  void initState() {
    super.initState();
    _mainController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2400),
    );
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat(reverse: true);

    _logoScale = Tween<double>(begin: 0.4, end: 1).animate(
      CurvedAnimation(
        parent: _mainController,
        curve: const Interval(0, 0.55, curve: Curves.elasticOut),
      ),
    );
    _logoFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _mainController, curve: const Interval(0, 0.35, curve: Curves.easeOut)),
    );
    _titleSlide = Tween<double>(begin: 36, end: 0).animate(
      CurvedAnimation(parent: _mainController, curve: const Interval(0.35, 0.85, curve: Curves.easeOutCubic)),
    );
    _titleFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _mainController, curve: const Interval(0.35, 0.75, curve: Curves.easeOut)),
    );
    _ringRotation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _mainController, curve: Curves.easeInOut),
    );
    _progress = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _mainController, curve: Curves.easeInOut),
    );

    _mainController.forward();
  }

  @override
  void dispose() {
    _mainController.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: AnimatedBuilder(
        animation: Listenable.merge([_mainController, _pulseController]),
        builder: (context, child) {
          return Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  AppColors.white,
                  AppColors.docLinkBlue.withValues(alpha: 0.08 + (_pulseController.value * 0.04)),
                  AppColors.docLinkGreen.withValues(alpha: 0.06),
                ],
              ),
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                _AnimatedRing(
                  size: 320,
                  rotation: _ringRotation.value * math.pi * 2,
                  color: AppColors.docLinkBlue.withValues(alpha: 0.12),
                  strokeWidth: 2,
                ),
                _AnimatedRing(
                  size: 260,
                  rotation: -_ringRotation.value * math.pi * 1.5,
                  color: AppColors.docLinkGreen.withValues(alpha: 0.15),
                  strokeWidth: 1.5,
                ),
                _AnimatedRing(
                  size: 200,
                  rotation: _ringRotation.value * math.pi,
                  color: AppColors.docLinkBlue.withValues(alpha: 0.2),
                  strokeWidth: 1,
                ),
                Opacity(
                  opacity: _logoFade.value,
                  child: Transform.scale(
                    scale: _logoScale.value,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _LogoBadge(pulse: _pulseController.value),
                        const SizedBox(height: AppDimensions.xl),
                        Opacity(
                          opacity: _titleFade.value,
                          child: Transform.translate(
                            offset: Offset(0, _titleSlide.value),
                            child: const _DocLinkTitle(),
                          ),
                        ),
                        const SizedBox(height: AppDimensions.sm),
                        Opacity(
                          opacity: _titleFade.value,
                          child: Transform.translate(
                            offset: Offset(0, _titleSlide.value),
                            child: Text(
                              AppStrings.premiumMedicalAccess,
                              textAlign: TextAlign.center,
                              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                    color: AppColors.textGray,
                                    fontWeight: FontWeight.w500,
                                  ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Positioned(
                  left: 32,
                  right: 32,
                  bottom: 48,
                  child: Column(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(999),
                        child: LinearProgressIndicator(
                          value: _progress.value,
                          minHeight: 4,
                          backgroundColor: AppColors.borderLight,
                          color: AppColors.docLinkBlue,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Loading your health portal…',
                        style: TextStyle(
                          color: AppColors.textGray.withValues(alpha: 0.8),
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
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

class _AnimatedRing extends StatelessWidget {
  const _AnimatedRing({
    required this.size,
    required this.rotation,
    required this.color,
    required this.strokeWidth,
  });

  final double size;
  final double rotation;
  final Color color;
  final double strokeWidth;

  @override
  Widget build(BuildContext context) {
    return Transform.rotate(
      angle: rotation,
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: color, width: strokeWidth),
        ),
      ),
    );
  }
}

class _LogoBadge extends StatelessWidget {
  const _LogoBadge({required this.pulse});
  final double pulse;

  @override
  Widget build(BuildContext context) {
    final glow = 0.15 + (pulse * 0.12);
    return Container(
      width: 136,
      height: 136,
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl + 10),
        border: Border.all(color: AppColors.docLinkBlue.withValues(alpha: 0.2)),
        boxShadow: [
          BoxShadow(
            color: AppColors.docLinkBlue.withValues(alpha: glow),
            blurRadius: 40 + (pulse * 12),
            spreadRadius: pulse * 4,
            offset: const Offset(0, 14),
          ),
          BoxShadow(
            color: AppColors.docLinkGreen.withValues(alpha: glow * 0.5),
            blurRadius: 24,
            spreadRadius: pulse * 2,
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl + 6),
        child: Image.asset(
          AppConstants.docLinkLogoAsset,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) => Icon(
            Icons.local_hospital_rounded,
            size: 60,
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
              fontSize: 42,
              fontWeight: FontWeight.w800,
              letterSpacing: -1.2,
              color: AppColors.textDark,
            ),
        children: const [
          TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
          TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
        ],
      ),
    );
  }
}
