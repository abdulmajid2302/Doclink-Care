import 'dart:async';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../services/auth_service.dart';
import '../../core/constants/app_strings.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with TickerProviderStateMixin {
  bool _hasNavigated = false;
  bool _showContent = false;
  Timer? _fallbackTimer;
  Timer? _autoForwardTimer;
  ui.Image? _spriteImage;
  Timer? _spriteDisposeTimer;
  late AnimationController _animController;
  // Idle "breathing" pulse for the assembled logo
  late AnimationController _breatheController;
  // Sweep shimmer for the GET STARTED button
  late AnimationController _shimmerController;
  // Horizontal touch parallax: dragging across the logo shifts it slightly
  Offset _parallax = Offset.zero;
  // Ripple token: incrementing this replays the tap ripple animation
  int _rippleTick = 0;

  @override
  void initState() {
    super.initState();

    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3500),
    );

    _breatheController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    )..repeat(reverse: true);

    _shimmerController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2400),
    )..repeat();

    _animController.addListener(() {
      // Reveal content (with a haptic tick + sprite disposal) at final assembly
      if (_animController.value >= 0.95 && !_showContent) {
        _revealContent();
      }
      if (mounted) setState(() {});
    });

    _animController.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        _revealContent();
      }
    });

    // Fallback safety timer: guarantees content is revealed even if decoder delays
    _fallbackTimer = Timer(const Duration(milliseconds: 5000), _revealContent);

    _loadSpriteSheet();
  }

  Future<void> _loadSpriteSheet() async {
    try {
      final ByteData data =
          await rootBundle.load('assets/images/logo_spritesheet.png');
      final Uint8List bytes = data.buffer.asUint8List();
      final ui.Codec codec = await ui.instantiateImageCodec(bytes);
      final ui.FrameInfo fi = await codec.getNextFrame();

      if (mounted && !_showContent) {
        setState(() {
          _spriteImage = fi.image;
        });
        _animController.forward(from: 0.0);
      } else {
        // Content was already revealed by the fallback timer — running the
        // assembly animation now would be invisible, so free the texture.
        fi.image.dispose();
      }
    } catch (e) {
      debugPrint('SpriteSheet load error: $e');
      _revealContent();
    }
  }

  /// Reveals the assembled logo + content: haptic tick, frees the sprite-sheet
  /// texture (~70 MB at native resolution) and triggers the entrance animations.
  /// Signed-in users are greeted and auto-forwarded to their portal.
  void _revealContent() {
    if (!mounted || _showContent) return;
    HapticFeedback.lightImpact();

    // Start the idle "breathing" pulse from rest so the assembled logo doesn't
    // jump to a mid-cycle scale on the exact reveal frame (that jump read as a
    // small "closes then re-appears" pop).
    _breatheController.value = 0.0;

    // The sprite stays fully opaque behind the master logo (identical geometry)
    // and is only released after the master has completely faded in (~400ms) —
    // so there is no brightness dip during the hand-off. Frees the ~70MB texture.
    _spriteDisposeTimer?.cancel();
    _spriteDisposeTimer = Timer(const Duration(milliseconds: 460), () {
      _spriteImage?.dispose();
      _spriteImage = null;
      if (mounted) setState(() {});
    });

    final authService = Provider.of<AuthService>(context, listen: false);
    if (authService.isLoggedIn) {
      _autoForwardTimer = Timer(
        const Duration(milliseconds: 1800),
        _navigateToNextScreen,
      );
    }

    setState(() {
      _showContent = true;
    });
  }

  void _navigateToNextScreen() {
    if (_hasNavigated || !mounted) return;
    _hasNavigated = true;
    _fallbackTimer?.cancel();

    final authService = Provider.of<AuthService>(context, listen: false);
    if (authService.isLoggedIn) {
      switch (authService.userRole.toLowerCase()) {
        case 'doctor':
          context.go('/doctor');
          break;
        case 'patient':
          context.go('/patient');
          break;
        case 'admin':
          context.go('/master-panel/dashboard');
          break;
        case 'assistant':
          context.go('/assistant');
          break;
        default:
          context.go('/patient');
      }
    } else {
      // New user: continue directly into patient dashboard
      context.go('/patient');
    }
  }

  void _handleSkipOrTap() {
    if (!_showContent) {
      _animController.value = 1.0;
      _revealContent();
    } else {
      _navigateToNextScreen();
    }
  }

  void _handleLogoTap() {
    HapticFeedback.selectionClick();
    setState(() => _rippleTick += 1);
    if (!_showContent) {
      // Tapping mid-animation fast-forwards to the assembled logo
      _handleSkipOrTap();
    }
  }

  @override
  void dispose() {
    _fallbackTimer?.cancel();
    _autoForwardTimer?.cancel();
    _spriteDisposeTimer?.cancel();
    _animController.dispose();
    _breatheController.dispose();
    _shimmerController.dispose();
    _spriteImage?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final size = MediaQuery.of(context).size;
    final isCompact = size.height < 700;
    final double logoSize = isCompact ? 220.0 : 270.0;

    return Scaffold(
      backgroundColor: isDark ? const Color(0xFF020617) : Colors.white,
      body: Stack(
        children: [
          // Cinematic Background Ambient Glow matching Web
          Positioned.fill(
            child: Center(
              child: Container(
                width: 550,
                height: 550,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      const Color(0xFF38B6FF).withValues(alpha: isDark ? 0.12 : 0.07),
                      const Color(0xFF38B6FF).withValues(alpha: 0.0),
                    ],
                  ),
                ),
              ),
            ),
          ),

          // Main Screen Layout with Bottom-Anchored Action Button
          SafeArea(
            child: Column(
              children: [
                // 1. Top App Bar with Skip Button
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
                  child: Align(
                    alignment: Alignment.topRight,
                    child: TextButton(
                      onPressed: _handleSkipOrTap,
                      style: TextButton.styleFrom(
                        foregroundColor: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      ),
                      child: const Text(
                        'Skip',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                ),

                // 2. Middle Expanded Section: Logo + Headline + Tagline centered in their required position
                Expanded(
                  child: Center(
                    child: SingleChildScrollView(
                      physics: const BouncingScrollPhysics(),
                      padding: const EdgeInsets.symmetric(horizontal: 24.0),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          // Crystal Clear, High-Definition Logo
                          AnimatedSlide(
                            offset: _showContent ? const Offset(0, -0.04) : Offset.zero,
                            duration: const Duration(milliseconds: 900),
                            curve: const Cubic(0.25, 0.1, 0.25, 1.0),
                            child: GestureDetector(
                              onTap: _handleLogoTap,
                              onHorizontalDragUpdate: (details) {
                                // Touch parallax: shift the logo toward the finger
                                setState(() {
                                  _parallax = Offset(
                                    (details.localPosition.dx / logoSize - 0.5) * 18.0,
                                    0,
                                  );
                                });
                              },
                              onHorizontalDragEnd: (_) => setState(
                                () => _parallax = Offset.zero,
                              ),
                              onHorizontalDragCancel: () => setState(
                                () => _parallax = Offset.zero,
                              ),
                              child: AnimatedSlide(
                                offset: Offset(_parallax.dx / logoSize, 0),
                                duration: const Duration(milliseconds: 260),
                                curve: Curves.easeOut,
                                child: SizedBox(
                                  width: logoSize,
                                  height: logoSize,
                                  child: Stack(
                                    alignment: Alignment.center,
                                    children: [
                                      // Animated sprite playback during assembly.
                                      // Kept fully opaque UNDERNEATH the master
                                      // logo (identical geometry) so the hand-off
                                      // has no brightness dip. It is removed once
                                      // the master has completely faded in.
                                      if (_spriteImage != null)
                                        CustomPaint(
                                          size: Size(logoSize, logoSize),
                                          painter: _SpriteSheetPainter(
                                            image: _spriteImage!,
                                            progress: _animController.value,
                                          ),
                                        ),

                                      // Ultra-sharp 4K / Retina crystal-clear master logo,
                                      // gently "breathing" once assembled
                                      AnimatedOpacity(
                                        opacity: _showContent ? 1.0 : 0.0,
                                        duration: const Duration(milliseconds: 400),
                                        curve: Curves.easeIn,
                                        child: AnimatedBuilder(
                                          animation: _breatheController,
                                          builder: (context, child) {
                                            final double scale = 1.0 +
                                                0.03 *
                                                    Curves.easeInOut.transform(
                                                      _breatheController.value,
                                                    );
                                            return Transform.scale(
                                              scale: _showContent ? scale : 1.0,
                                              child: child,
                                            );
                                          },
                                          child: Hero(
                                            tag: 'doclink-logo-hero',
                                            child: AnimatedBuilder(
                                              animation: _shimmerController,
                                              builder: (context, child) {
                                                if (!_showContent) return child!;
                                                // Premium gloss: a soft light band
                                                // sweeps diagonally across the logo
                                                // (same "lightening" as GET STARTED),
                                                // clipped to the logo's own shape.
                                                final double x = -0.7 +
                                                    2.4 * _shimmerController.value;
                                                return ShaderMask(
                                                  blendMode: BlendMode.srcATop,
                                                  shaderCallback: (bounds) =>
                                                      LinearGradient(
                                                    begin: Alignment.topLeft,
                                                    end: Alignment.bottomRight,
                                                    colors: [
                                                      Colors.white.withValues(
                                                          alpha: 0.0),
                                                      Colors.white.withValues(
                                                          alpha: 0.5),
                                                      Colors.white.withValues(
                                                          alpha: 0.0),
                                                    ],
                                                    stops: [
                                                      (x - 0.22).clamp(0.0, 1.0),
                                                      x.clamp(0.0, 1.0),
                                                      (x + 0.22).clamp(0.0, 1.0),
                                                    ],
                                                  ).createShader(bounds),
                                                  child: child,
                                                );
                                              },
                                              child: Image.asset(
                                                'assets/images/favicon.png',
                                                width: logoSize,
                                                height: logoSize,
                                                fit: BoxFit.contain,
                                                filterQuality: FilterQuality.high,
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),

                                      // Tap ripple rings (replay on every logo tap)
                                      if (_rippleTick > 0)
                                        Positioned.fill(
                                          child: IgnorePointer(
                                            child: TweenAnimationBuilder<double>(
                                              key: ValueKey(_rippleTick),
                                              tween: Tween<double>(
                                                begin: 0.0,
                                                end: 1.0,
                                              ),
                                              duration: const Duration(
                                                milliseconds: 650,
                                              ),
                                              curve: Curves.easeOut,
                                              builder: (context, value, _) =>
                                                  CustomPaint(
                                                painter: _TapRipplePainter(
                                                  progress: value,
                                                ),
                                              ),
                                            ),
                                          ),
                                        ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),

                          SizedBox(height: isCompact ? 20 : 32),

                          // Assembly progress dots. Always kept in the layout
                          // (only opacity changes) so revealing content does
                          // NOT reflow/recenter the column and shift the logo.
                          AnimatedOpacity(
                            opacity: _showContent ? 0.0 : 1.0,
                            duration: const Duration(milliseconds: 300),
                            curve: Curves.easeOut,
                            child: _buildAssemblyDots(),
                          ),

                          // Text over its required position
                          AnimatedOpacity(
                            opacity: _showContent ? 1.0 : 0.0,
                            duration: const Duration(milliseconds: 800),
                            curve: Curves.easeOut,
                            child: AnimatedSlide(
                              offset: _showContent ? Offset.zero : const Offset(0, 0.15),
                              duration: const Duration(milliseconds: 800),
                              curve: const Cubic(0.25, 0.1, 0.25, 1.0),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  // Headline: Welcome to DocLink
                                  Text.rich(
                                    TextSpan(
                                      style: TextStyle(
                                        fontFamily: 'Inter',
                                        fontSize: isCompact ? 28 : 36,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: -0.6,
                                        color: isDark
                                            ? const Color(0xFFF1F5F9)
                                            : const Color(0xFF0F172A),
                                      ),
                                      children: const [
                                        TextSpan(text: 'Welcome to '),
                                        TextSpan(
                                          text: 'Doc',
                                          style: TextStyle(
                                            color: Color(0xFF7ED957),
                                          ),
                                        ),
                                        TextSpan(
                                          text: 'Link',
                                          style: TextStyle(
                                            color: Color(0xFF38B6FF),
                                          ),
                                        ),
                                      ],
                                    ),
                                    textAlign: TextAlign.center,
                                  ),

                                  const SizedBox(height: 12),

                                  // Subtitle: returning users get a personal
                                  // greeting + auto-forward progress bar,
                                  // new users get the product tagline.
                                  ConstrainedBox(
                                    constraints: const BoxConstraints(maxWidth: 420),
                                    child: Consumer<AuthService>(
                                      builder: (context, auth, _) {
                                        if (auth.isLoggedIn) {
                                          return Column(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              Text(
                                                '${AppStrings.welcomeBack}, ${auth.userName.isNotEmpty ? auth.userName : AppStrings.user} 👋',
                                                textAlign: TextAlign.center,
                                                style: TextStyle(
                                                  fontSize: isCompact ? 15 : 17,
                                                  fontWeight: FontWeight.w600,
                                                  height: 1.5,
                                                  color: isDark
                                                      ? const Color(0xFF94A3B8)
                                                      : const Color(0xFF64748B),
                                                ),
                                              ),
                                              const SizedBox(height: 14),
                                              TweenAnimationBuilder<double>(
                                                tween: Tween<double>(
                                                  begin: 0.0,
                                                  end: 1.0,
                                                ),
                                                duration: const Duration(
                                                  milliseconds: 1800,
                                                ),
                                                curve: Curves.easeInOut,
                                                builder: (context, value, _) =>
                                                    ClipRRect(
                                                  borderRadius:
                                                      BorderRadius.circular(999),
                                                  child: LinearProgressIndicator(
                                                    value: value,
                                                    minHeight: 4,
                                                    backgroundColor:
                                                        const Color(0xFFE2E8F0),
                                                    valueColor:
                                                        const AlwaysStoppedAnimation<
                                                                Color>(
                                                            Color(0xFF38B6FF)),
                                                  ),
                                                ),
                                              ),
                                            ],
                                          );
                                        }
                                        return Text(
                                          AppStrings.welcomeTagline,
                                          textAlign: TextAlign.center,
                                          style: TextStyle(
                                            fontSize: isCompact ? 15 : 17,
                                            fontWeight: FontWeight.w500,
                                            height: 1.5,
                                            color: isDark
                                                ? const Color(0xFF94A3B8)
                                                : const Color(0xFF64748B),
                                          ),
                                        );
                                      },
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                // 3. Bottom Pinned Section: GET STARTED Button in the bottom!
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 20.0),
                  child: AnimatedOpacity(
                    opacity: _showContent ? 1.0 : 0.0,
                    duration: const Duration(milliseconds: 800),
                    curve: Curves.easeOut,
                    child: AnimatedSlide(
                      offset: _showContent ? Offset.zero : const Offset(0, 0.25),
                      duration: const Duration(milliseconds: 800),
                      curve: const Cubic(0.25, 0.1, 0.25, 1.0),
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 360),
                        child: SizedBox(
                          width: double.infinity,
                          height: 56,
                          child: AnimatedBuilder(
                            animation: _shimmerController,
                            builder: (context, child) {
                              if (!_showContent) return child!;
                              // Light sweep travelling left→right across the button
                              final double x = -0.6 + 2.2 * _shimmerController.value;
                              return ShaderMask(
                                blendMode: BlendMode.srcATop,
                                shaderCallback: (bounds) => LinearGradient(
                                  begin: Alignment.centerLeft,
                                  end: Alignment.centerRight,
                                  colors: [
                                    Colors.white.withValues(alpha: 0.0),
                                    Colors.white.withValues(alpha: 0.40),
                                    Colors.white.withValues(alpha: 0.0),
                                  ],
                                  stops: [
                                    (x - 0.25).clamp(0.0, 1.0),
                                    x.clamp(0.0, 1.0),
                                    (x + 0.25).clamp(0.0, 1.0),
                                  ],
                                ).createShader(bounds),
                                child: child,
                              );
                            },
                            child: ElevatedButton(
                              onPressed: _showContent
                                  ? () {
                                      HapticFeedback.mediumImpact();
                                      _navigateToNextScreen();
                                    }
                                  : null,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF38B6FF),
                              foregroundColor: Colors.white,
                              elevation: 8,
                              shadowColor: const Color(0xFF38B6FF).withValues(alpha: 0.35),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(16),
                              ),
                            ),
                            child: Consumer<AuthService>(
                              builder: (context, auth, _) => Text(
                                auth.isLoggedIn
                                    ? AppStrings.goToDashboard
                                    : AppStrings.getStarted,
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 2.2,
                                  color: Colors.white,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Three softly pulsing dots shown while the logo sprite sheet assembles,
  /// so the first run reads as intentional motion instead of a freeze.
  Widget _buildAssemblyDots() {
    return Padding(
      padding: const EdgeInsets.only(top: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: List.generate(3, (i) {
          return AnimatedBuilder(
            animation: _breatheController,
            builder: (context, _) {
              final double raw = (_breatheController.value + i * 0.25) % 1.0;
              final double pulse = Curves.easeInOut
                  .transform(raw < 0.5 ? raw * 2 : (1 - raw) * 2);
              final Color color =
                  i.isEven ? const Color(0xFF38B6FF) : const Color(0xFF7ED957);
              return Container(
                margin: const EdgeInsets.symmetric(horizontal: 5),
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: color.withValues(alpha: 0.3 + 0.7 * pulse),
                ),
              );
            },
          );
        }),
      ),
    );
  }
}

class _SpriteSheetPainter extends CustomPainter {
  // Sprite-sheet frame grid: 10 columns x 9 rows = 90 frames.
  // The cell size is derived from the actual image dimensions, so the sheet
  // can be regenerated at any resolution without touching this code.
  static const int _cols = 10;
  static const int _rows = 9;

  final ui.Image image;
  final double progress;

  _SpriteSheetPainter({required this.image, required this.progress});

  @override
  void paint(Canvas canvas, Size size) {
    final double cellW = image.width / _cols;
    final double cellH = image.height / _rows;

    final double rawIndex = (progress * 89.0).clamp(0.0, 89.0);
    final int frameIndex = rawIndex.floor();
    final double fraction = rawIndex - frameIndex;

    final int col = frameIndex % _cols;
    final int row = frameIndex ~/ _cols;

    final Rect src = Rect.fromLTWH(col * cellW, row * cellH, cellW, cellH);
    final Rect dst = Rect.fromLTWH(0, 0, size.width, size.height);

    final Paint paint = Paint()
      ..filterQuality = FilterQuality.high
      ..isAntiAlias = true;

    canvas.drawImageRect(image, src, dst, paint);

    // Sub-frame cross-fade to the next frame for fluid motion.
    // Implemented via saveLayer alpha so it fades cleanly to the next frame —
    // NOT a white tint, which painted a milky haze ("blur") over the motion.
    if (fraction > 0.05 && frameIndex + 1 <= 89) {
      final int nextIndex = frameIndex + 1;
      final int nextCol = nextIndex % _cols;
      final int nextRow = nextIndex ~/ _cols;
      final Rect nextSrc =
          Rect.fromLTWH(nextCol * cellW, nextRow * cellH, cellW, cellH);
      canvas.saveLayer(dst, Paint()..color = Color.fromRGBO(255, 255, 255, fraction));
      canvas.drawImageRect(image, nextSrc, dst, paint);
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _SpriteSheetPainter oldDelegate) {
    return oldDelegate.progress != progress || oldDelegate.image != image;
  }
}

/// Expanding concentric rings drawn when the user taps the logo.
class _TapRipplePainter extends CustomPainter {
  final double progress; // 0.0 → 1.0

  _TapRipplePainter({required this.progress});

  @override
  void paint(Canvas canvas, Size size) {
    final Offset center = size.center(Offset.zero);
    final double maxRadius = size.shortestSide * 0.62;

    for (int i = 0; i < 2; i++) {
      final double p = (progress - i * 0.18).clamp(0.0, 1.0);
      if (p <= 0.0 || (p >= 1.0 && i > 0)) continue;
      final double eased = Curves.easeOut.transform(p);
      final Paint paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.0 * (1.0 - p) + 1.0
        ..color = const Color(0xFF38B6FF).withValues(alpha: (1.0 - p) * 0.55);
      canvas.drawCircle(center, maxRadius * eased, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _TapRipplePainter oldDelegate) {
    return oldDelegate.progress != progress;
  }
}
