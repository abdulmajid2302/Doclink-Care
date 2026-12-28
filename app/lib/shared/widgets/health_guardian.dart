import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Doc — the Health Passport's guide character.
///
/// The artwork is drawn by hand instead of shipped as an image so it stays
/// crisp at any size and needs no asset. The **same design** is drawn as SVG
/// on the website (`frontend/src/components/patient/HealthGuardian.jsx`);
/// keep the two in step when the artwork changes — app and web must show the
/// identical character.
///
/// Layout of the 120 x 120 design box (mirrored in the SVG):
///   * backdrop badge — a circle clipped at r54 around the centre (60, 60)
///   * torso from y84, head circle r23 at (60, 56), white medical cap
///   * eyes at y61, smile at y68, stethoscope with a gold chest piece
///   * [GuardianMood] changes only the hands, the face and a small prop
class HealthGuardian extends StatefulWidget {
  const HealthGuardian({
    super.key,
    required this.mood,
    this.size = 64,
    this.animate = true,
  });

  /// What Doc is doing right now.
  final GuardianMood mood;

  /// Diameter of the round badge, in logical pixels.
  final double size;

  /// Gentle idle bob. Tests turn this off so snapshots stay stable.
  final bool animate;

  @override
  State<HealthGuardian> createState() => _HealthGuardianState();
}

/// The four poses used across the passport.
enum GuardianMood {
  /// Greeting / "you're in charge" — one hand raised.
  wave,

  /// Explaining something — thought bubble with a question mark.
  think,

  /// Celebrating a milestone — both arms up, sparkles.
  cheer,

  /// Caring / empty state — holding a heart.
  heart,
}

class _HealthGuardianState extends State<HealthGuardian>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2400),
  );

  @override
  void initState() {
    super.initState();
    if (widget.animate) _controller.repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final painter = _GuardianPainter(
      mood: widget.mood,
      phase: widget.animate ? _controller.value : 0,
    );

    Widget canvas = CustomPaint(
      size: Size.square(widget.size),
      painter: painter,
    );

    // A soft white halo so Doc reads on the blue header as well as on cards.
    if (widget.mood == GuardianMood.cheer) {
      canvas = DecoratedBox(
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          boxShadow: [
            BoxShadow(
              color: _guardianGlow.withValues(alpha: 0.45),
              blurRadius: widget.size * 0.18,
            ),
          ],
        ),
        child: canvas,
      );
    }
    return SizedBox(width: widget.size, height: widget.size, child: canvas);
  }
}

/// Soft green glow Doc picks up when he is celebrating.
const Color _guardianGlow = Color(0xFF7ED957);

class _GuardianPainter extends CustomPainter {
  _GuardianPainter({required this.mood, required this.phase});

  final GuardianMood mood;
  final double phase; // 0..1 of the bob cycle

  // Design palette — shared with the web SVG.
  static const _blue = Color(0xFF38B6FF);
  static const _green = Color(0xFF7ED957);
  static const _gold = Color(0xFFB8945F);
  static const _ink = Color(0xFF22302A);
  static const _skin = Color(0xFFF6CBA2);
  static const _skinShade = Color(0xFFE8B489);
  static const _blush = Color(0xFFF7A8A2);
  static const _cap = Color(0xFFFFFFFF);

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 120;
    canvas.save();
    canvas.scale(s, s);
    // Idle bob: ±2.2 design units, one full cycle per controller run.
    canvas.translate(0, math.sin(phase * math.pi * 2) * 2.2);

    // The badge clips everything: Doc's torso and hands sit inside the round
    // avatar so the widget works as a plain circle anywhere on screen.
    final bounds =
        Rect.fromCircle(center: const Offset(60, 60), radius: 54);
    canvas.save();
    canvas.clipPath(Path()..addOval(bounds));
    canvas.drawCircle(
      const Offset(60, 60),
      54,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFEAF6FF), Color(0xFFE3F7E6)],
        ).createShader(bounds),
    );

    _character(canvas);

    canvas.restore(); // ends the badge clip

    // White medallion edge — drawn after the clip so Doc reads as a proper
    // seal against the blue page header. Mirrors the web SVG's r56 ring.
    canvas.drawCircle(
      const Offset(60, 60),
      56,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.5
        ..color = const Color(0xFFFFFFFF),
    );

    canvas.restore(); // ends scale + bob
  }

  void _character(Canvas canvas) {
    final body = Paint()..color = _blue;

    // ---- torso (clipped by the badge at the bottom) ------------------
    final torso = RRect.fromRectAndCorners(
      const Rect.fromLTWH(30, 84, 60, 46),
      topLeft: const Radius.circular(26),
      topRight: const Radius.circular(26),
    );
    canvas.drawRRect(torso, body);

    // White collar V.
    final collar = Path()
      ..moveTo(50, 84)
      ..lineTo(60, 96)
      ..lineTo(70, 84)
      ..close();
    canvas.drawPath(collar, Paint()..color = Colors.white);

    // ---- stethoscope -------------------------------------------------
    final tube = Paint()
      ..color = const Color(0xFF1F2937)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.4
      ..strokeCap = StrokeCap.round;
    final tubes = Path()
      ..moveTo(46, 86)
      ..quadraticBezierTo(43, 106, 60, 108)
      ..quadraticBezierTo(77, 106, 74, 86);
    canvas.drawPath(tubes, tube);
    canvas.drawCircle(const Offset(60, 110), 6.2, Paint()..color = _gold);
    canvas.drawCircle(
      const Offset(60, 110),
      6.2,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.8,
    );

    // ---- neck, ears, head --------------------------------------------
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        const Rect.fromLTWH(54, 72, 12, 16),
        const Radius.circular(5),
      ),
      Paint()..color = _skinShade,
    );
    canvas.drawCircle(const Offset(37, 60), 5.4, Paint()..color = _skin);
    canvas.drawCircle(const Offset(83, 60), 5.4, Paint()..color = _skin);
    canvas.drawCircle(const Offset(37, 60), 2.2, Paint()..color = _skinShade);
    canvas.drawCircle(const Offset(83, 60), 2.2, Paint()..color = _skinShade);
    canvas.drawCircle(const Offset(60, 56), 23, Paint()..color = _skin);

    _face(canvas);

    // ---- medical cap (over the top of the head) -----------------------
    final cap = Path()
      ..moveTo(38.4, 48)
      ..arcToPoint(
        const Offset(81.6, 48),
        radius: const Radius.circular(23),
        clockwise: true,
      )
      ..quadraticBezierTo(60, 54, 38.4, 48)
      ..close();
    canvas.drawPath(cap, Paint()..color = _cap);
    canvas.drawPath(
      cap,
      Paint()
        ..color = const Color(0xFFE2E8F0)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2,
    );

    // Green health cross on the cap.
    final cross = Paint()
      ..color = _green
      ..strokeWidth = 3.6
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(const Offset(60, 34), const Offset(60, 44), cross);
    canvas.drawLine(const Offset(55, 39), const Offset(65, 39), cross);

    _moodExtras(canvas);
  }

  /// Eyes, blush and mouth — the expression changes with the mood.
  void _face(Canvas canvas) {
    final lookUp = mood == GuardianMood.think;

    // Blush.
    final blush = Paint()
      ..color = _blush.withValues(alpha: 0.55)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 2);
    canvas.drawCircle(const Offset(45, 68), 4.4, blush);
    canvas.drawCircle(const Offset(75, 68), 4.4, blush);

    // Eyes (pupils drift up when Doc is thinking).
    final eye = Paint()..color = _ink;
    final ey = lookUp ? 59.5 : 61.0;
    for (final ex in const [52.0, 68.0]) {
      canvas.drawCircle(Offset(ex, ey), 3.5, eye);
      canvas.drawCircle(
        Offset(ex + 1.1, ey - 1.2),
        1.2,
        Paint()..color = Colors.white,
      );
    }

    // Mouth.
    final mouth = Paint()
      ..color = _ink
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.6
      ..strokeCap = StrokeCap.round;

    if (mood == GuardianMood.cheer) {
      // Open, delighted smile — a half-disc, the same shape as the web SVG.
      mouth.style = PaintingStyle.fill;
      final open = Path()
        ..moveTo(52.5, 68)
        ..arcTo(
          Rect.fromCenter(
              center: const Offset(60, 68), width: 16, height: 12),
          0,
          math.pi,
          false,
        )
        ..close();
      canvas.drawPath(open, mouth);
      return;
    }
    if (mood == GuardianMood.think) {
      // Small, thoughtful mouth.
      canvas.drawLine(const Offset(56, 71), const Offset(64, 70), mouth);
      return;
    }
    final smile = Path()
      ..moveTo(53, 68)
      ..quadraticBezierTo(60, 76, 67, 68);
    canvas.drawPath(smile, mouth);
  }

  /// Hands, arms and props — the pose.
  void _moodExtras(Canvas canvas) {
    final skin = Paint()..color = _skin;
    final sleeve = Paint()
      ..color = _blue
      ..strokeWidth = 10
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    switch (mood) {
      case GuardianMood.wave:
        canvas.drawLine(const Offset(78, 96), const Offset(90, 72), sleeve);
        canvas.drawCircle(const Offset(93, 64), 8.4, skin);
        // Little motion ticks beside the waving hand.
        final tick = Paint()
          ..color = _green
          ..strokeWidth = 2.6
          ..strokeCap = StrokeCap.round
          ..style = PaintingStyle.stroke;
        canvas.drawLine(const Offset(103, 52), const Offset(107, 47), tick);
        canvas.drawLine(const Offset(105, 60), const Offset(111, 59), tick);
        break;

      case GuardianMood.think:
        // Thought bubble with a question mark, kept fully inside the badge.
        final bubble = RRect.fromRectAndRadius(
          const Rect.fromLTWH(56, 10, 24, 20),
          const Radius.circular(9),
        );
        canvas.drawRRect(bubble, Paint()..color = Colors.white);
        canvas.drawRRect(
          bubble,
          Paint()
            ..color = const Color(0xFFCBD5E1)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.6,
        );
        canvas.drawCircle(const Offset(74, 34), 3.4, Paint()..color = Colors.white);
        canvas.drawCircle(
          const Offset(74, 34),
          3.4,
          Paint()
            ..color = const Color(0xFFCBD5E1)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.4,
        );
        _text(canvas, '?', const Offset(68, 20), 15, _blue);
        break;

      case GuardianMood.cheer:
        canvas.drawLine(const Offset(42, 92), const Offset(30, 60), sleeve);
        canvas.drawLine(const Offset(78, 92), const Offset(90, 60), sleeve);
        canvas.drawCircle(const Offset(27, 52), 8.4, skin);
        canvas.drawCircle(const Offset(93, 52), 8.4, skin);
        final sparkle = Paint()..color = _green;
        for (final p in const [
          Offset(36, 22),
          Offset(84, 22),
          Offset(18, 72),
          Offset(102, 72),
        ]) {
          canvas.drawPath(_sparkle(p, 8), sparkle);
        }
        break;

      case GuardianMood.heart:
        final heart = _heart(const Offset(60, 100), 12);
        canvas.drawPath(heart, Paint()..color = const Color(0xFFEF4444));
        canvas.drawCircle(const Offset(47, 106), 7.4, skin);
        canvas.drawCircle(const Offset(73, 106), 7.4, skin);
        break;
    }
  }

  void _text(Canvas canvas, String s, Offset at, double fontSize, Color color) {
    final painter = TextPainter(
      text: TextSpan(
        text: s,
        style: TextStyle(
          color: color,
          fontSize: fontSize,
          fontWeight: FontWeight.w900,
          height: 1,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    painter.paint(canvas, at - Offset(painter.width / 2, painter.height / 2));
  }

  Path _heart(Offset c, double r) {
    final p = Path()
      ..moveTo(c.dx, c.dy + r * 0.78)
      ..cubicTo(
        c.dx - r * 1.35,
        c.dy - r * 0.12,
        c.dx - r * 0.72,
        c.dy - r * 1.15,
        c.dx,
        c.dy - r * 0.34,
      )
      ..cubicTo(
        c.dx + r * 0.72,
        c.dy - r * 1.15,
        c.dx + r * 1.35,
        c.dy - r * 0.12,
        c.dx,
        c.dy + r * 0.78,
      )
      ..close();
    return p;
  }

  Path _sparkle(Offset c, double r) {
    return Path()
      ..moveTo(c.dx, c.dy - r)
      ..quadraticBezierTo(c.dx + r * .18, c.dy - r * .18, c.dx + r, c.dy)
      ..quadraticBezierTo(c.dx + r * .18, c.dy + r * .18, c.dx, c.dy + r)
      ..quadraticBezierTo(c.dx - r * .18, c.dy + r * .18, c.dx - r, c.dy)
      ..quadraticBezierTo(c.dx - r * .18, c.dy - r * .18, c.dx, c.dy - r)
      ..close();
  }

  @override
  bool shouldRepaint(covariant _GuardianPainter old) =>
      old.mood != mood || old.phase != phase;
}
