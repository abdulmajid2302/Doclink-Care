import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/l10n/app_lang.dart';

/// The classic gold-on-ink document colour used by the Health Passport —
/// same foil tone as the web's `HealthPassportCard`.
const kPassportGold = Color(0xFFB8945F);

/// The standard answer rows for a patient account payload — shared by the
/// My Health page, the profile preview and anywhere else the document shows.
List<HealthPassportRow> healthPassportRows(Map<String, dynamic> user) {
  String? label(Object? v) {
    final s = v?.toString().trim() ?? '';
    return s.isEmpty ? null : s;
  }

  String? gender;
  final g = user['gender']?.toString() ?? '';
  if (g.isNotEmpty) {
    gender = (g == 'male' ? 'Male' : g == 'female' ? 'Female' : 'Other').tr;
  }

  String? age;
  final ageNum = user['age'];
  if (ageNum is num && ageNum > 0) {
    age = '${ageNum.round()} ${'years'.tr}';
  } else {
    final dob = user['dateOfBirth']?.toString();
    final parsed = dob == null ? null : DateTime.tryParse(dob);
    if (parsed != null) {
      final now = DateTime.now();
      var years = now.year - parsed.year;
      if (now.month < parsed.month ||
          (now.month == parsed.month && now.day < parsed.day)) {
        years--;
      }
      if (years > 0) age = '$years ${'years'.tr}';
    }
  }

  String? height;
  final cm = user['heightCm'];
  final cmNum =
      cm is num ? cm.toDouble() : double.tryParse(cm?.toString() ?? '');
  if (cmNum != null && cmNum > 0) {
    final totalInches = cmNum / 2.54;
    final feet = totalInches ~/ 12;
    final inches = (totalInches % 12).round();
    height = "$feet' $inches\" (${cmNum.round()} cm)";
  }

  String? weight;
  final kg = user['weightKg'];
  final kgNum =
      kg is num ? kg.toDouble() : double.tryParse(kg?.toString() ?? '');
  if (kgNum != null && kgNum > 0) {
    final text = kgNum == kgNum.roundToDouble()
        ? kgNum.round().toString()
        : kgNum.toStringAsFixed(1);
    weight = '$text ${'kg'.tr}';
  }

  String? list(Object? v) {
    if (v is! List) return null;
    final joined = v
        .map((e) => e.toString())
        .where((s) => s.isNotEmpty)
        .map((s) => s.tr)
        .join(', ');
    return joined.isEmpty ? null : joined;
  }

  return [
    HealthPassportRow(label: 'Gender'.tr, value: gender),
    HealthPassportRow(label: 'Age'.tr, value: age),
    HealthPassportRow(label: 'Height'.tr, value: height),
    HealthPassportRow(label: 'Weight'.tr, value: weight),
    HealthPassportRow(label: 'Blood group'.tr, value: label(user['bloodGroup'])),
    HealthPassportRow(
        label: 'Conditions'.tr, value: list(user['medicalConditions'])),
    HealthPassportRow(label: 'Allergies'.tr, value: list(user['allergies'])),
    HealthPassportRow(
        label: 'Medicines'.tr, value: list(user['currentMedicines'])),
  ];
}

/// One answer line on the document (label left, dotted leader, value right).
class HealthPassportRow {
  const HealthPassportRow({required this.label, this.value});

  final String label;
  final String? value;
}

/// HealthPassportCard — the high-classic official health document.
///
/// Flutter twin of `frontend/src/components/patient/HealthPassportCard.jsx`:
/// deep-ink header with gold foil rules, cream guilloche paper, serif
/// typography, photo frame, dotted-leader rows, a perforated VERIFIED seal
/// and a machine-readable zone that flips DRAFT -> VALID when [sealed].
class HealthPassportCard extends StatelessWidget {
  const HealthPassportCard({
    super.key,
    this.name,
    this.patientId,
    this.rows = const [],
    this.sealed = false,
  });

  final String? name;
  final String? patientId;
  final List<HealthPassportRow> rows;
  final bool sealed;

  static const String microprint =
      'DOCLINK · HEALTH PASSPORT · DOCLINK · HEALTH PASSPORT · DOCLINK · HEALTH PASSPORT · DOCLINK';

  static String _padMrz(String s) =>
      (s + '<' * 60).substring(0, math.min(44, (s + '<' * 60).length)).padRight(44, '<');

  static const _months = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
  ];

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final now = DateTime.now();
    final id = (patientId ?? 'DOCLINK')
        .toUpperCase()
        .replaceAll(RegExp('[^A-Z0-9]'), '');
    final ymd =
        '${now.year}${now.month.toString().padLeft(2, '0')}${now.day.toString().padLeft(2, '0')}';
    final mrz1 = _padMrz('P<PAKDOCLINK<<HEALTH<PASSPORT<');
    final mrz2 = _padMrz('<<$id<$ymd<${sealed ? 'VALID' : 'DRAFT'}');

    final paper = isDark ? const Color(0xFF0C1512) : const Color(0xFFFBF8F1);
    final labelColor =
        isDark ? const Color(0xFF9B9177) : const Color(0xFF8B7D63);
    final valueColor =
        isDark ? const Color(0xFFF0EAD9) : const Color(0xFF22302A);

    return Container(
      width: double.infinity,
      constraints: const BoxConstraints(maxWidth: 384),
      decoration: BoxDecoration(
        color: paper,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kPassportGold.withValues(alpha: 0.7)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0D2A1E).withValues(alpha: 0.35),
            blurRadius: 50,
            offset: const Offset(0, 18),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _header(),
              _foilRules(),
              _body(context, isDark, labelColor, valueColor),
              _mrz(context, isDark, ymd, mrz1, mrz2),
            ],
          ),
          // The inner rule of an official data page.
          Positioned.fill(
            child: IgnorePointer(
              child: Container(
                margin: const EdgeInsets.all(5),
                decoration: BoxDecoration(
                  border: Border.all(
                    color: kPassportGold.withValues(alpha: 0.35),
                  ),
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _header() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0F3527), Color(0xFF08201A)],
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 20,
            height: 20,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: kPassportGold.withValues(alpha: 0.8)),
            ),
            child: const Icon(LucideIcons.check,
                size: 12, color: Color(0xFFE6CD9A)),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              'HEALTH PASSPORT',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: 11,
                fontWeight: FontWeight.w900,
                letterSpacing: 3,
                color: const Color(0xFFE6CD9A),
              ),
            ),
          ),
          Text(
            'DOCLINK',
            style: TextStyle(
              fontFamily: 'serif',
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 2.4,
              color: kPassportGold,
            ),
          ),
        ],
      ),
    );
  }

  Widget _foilRules() {
    return Column(
      children: [
        Container(height: 3, color: kPassportGold),
        Container(height: 1, color: kPassportGold.withValues(alpha: 0.45)),
      ],
    );
  }

  Widget _body(BuildContext context, bool isDark, Color labelColor,
      Color valueColor) {
    return Container(
      padding: const EdgeInsets.all(20),
      child: CustomPaint(
        painter: _GuillochePainter(kPassportGold.withValues(alpha: 1)),
        child: Stack(
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _holderRow(isDark),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.only(top: 4),
                  decoration: BoxDecoration(
                    border: Border(
                      top: BorderSide(
                        color: kPassportGold.withValues(alpha: 0.45),
                      ),
                    ),
                  ),
                  child: Column(
                    children: [
                      for (final row in rows) _row(row, labelColor, valueColor),
                    ],
                  ),
                ),
                // Keep room so the seal never covers the last answers.
                if (sealed) const SizedBox(height: 96),
              ],
            ),
            if (sealed)
              Positioned(
                right: 4,
                bottom: 6,
                child: _seal(isDark),
              ),
          ],
        ),
      ),
    );
  }

  Widget _holderRow(bool isDark) {
    final initial = (name ?? '?').trim().isEmpty
        ? '?'
        : (name ?? '?').trim()[0].toUpperCase();
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 64,
          height: 74,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(3),
            border: Border.all(color: kPassportGold.withValues(alpha: 0.7)),
            boxShadow: const [
              BoxShadow(color: Color(0x14000000), blurRadius: 6),
            ],
          ),
          child: Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: isDark
                    ? [const Color(0xFF334155), const Color(0xFF1E293B)]
                    : [const Color(0xFFE2E8F0), const Color(0xFFCBD5E1)],
              ),
            ),
            child: Center(
              child: Text(
                initial,
                style: TextStyle(
                  fontFamily: 'serif',
                  fontSize: 22,
                  fontWeight: FontWeight.w900,
                  color: isDark
                      ? const Color(0xFFCBD5E1)
                      : const Color(0xFF475569),
                ),
              ),
            ),
          ),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'HOLDER',
                style: TextStyle(
                  fontSize: 8,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 2.4,
                  color: isDark
                      ? const Color(0xFF9B9177)
                      : const Color(0xFFA08B62),
                ),
              ),
              const SizedBox(height: 2),
              Text(
                (name == null || name!.trim().isEmpty) ? '—' : name!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontFamily: 'serif',
                  fontSize: 15,
                  fontWeight: FontWeight.w900,
                  color: isDark
                      ? const Color(0xFFEEE7D8)
                      : const Color(0xFF1E2F26),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'No. $passportNoLabel · Issued $issuedLabel',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                  color: isDark
                      ? const Color(0xFF9B9177)
                      : const Color(0xFF8B7D63),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'TYPE P · PAK · HEALTH RECORD',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 8,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.6,
                  color: isDark
                      ? const Color(0xFF8D8469)
                      : const Color(0xFFA08B62),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // Small helpers so the holder line can be styled by the build method's
  // computed passport number / issue date.
  String get passportNoLabel {
    final id = (patientId ?? 'DOCLINK')
        .toUpperCase()
        .replaceAll(RegExp('[^A-Z0-9]'), '');
    final shortId = id.length > 6 ? id.substring(id.length - 6) : id;
    return 'DL-$shortId';
  }

  String get issuedLabel {
    final now = DateTime.now();
    return '${now.day.toString().padLeft(2, '0')} ${_months[now.month - 1]} ${now.year}';
  }

  Widget _row(HealthPassportRow row, Color labelColor, Color valueColor) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        children: [
          Text(
            row.label.toUpperCase(),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontFamily: 'serif',
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.4,
              color: labelColor,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: CustomPaint(
              painter: _DottedRulePainter(
                kPassportGold.withValues(alpha: 0.55),
              ),
              child: const SizedBox(height: 2),
            ),
          ),
          const SizedBox(width: 8),
          if (row.value != null && row.value!.isNotEmpty)
            TweenAnimationBuilder<double>(
              key: ValueKey('${row.label}:${row.value}'),
              tween: Tween(begin: 0, end: 1),
              duration: const Duration(milliseconds: 450),
              curve: Curves.easeOut,
              builder: (context, t, child) {
                final scale = 1.45 + (1 - 1.45) * t;
                final angle = (-7 + 7 * t) * (math.pi / 180);
                return Opacity(
                  opacity: t.clamp(0, 1),
                  child: Transform.rotate(
                    angle: angle,
                    child: Transform.scale(scale: scale, child: child),
                  ),
                );
              },
              child: Text(
                row.value!,
                textAlign: TextAlign.end,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w900,
                  color: valueColor,
                ),
              ),
            )
          else
            Text(
              '—',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w900,
                color: kPassportGold.withValues(alpha: 0.45),
              ),
            ),
        ],
      ),
    );
  }

  Widget _seal(bool isDark) {
    final color = isDark ? const Color(0xFFD8B980) : const Color(0xFF9A7B45);
    final ymd = DateTime.now().toString().substring(0, 10).replaceAll('-', '');
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 500),
      curve: Curves.easeOutBack,
      builder: (context, t, child) => Transform.scale(
        scale: t,
        child: Transform.rotate(angle: -14 * (math.pi / 180), child: child),
      ),
      child: SizedBox(
        width: 88,
        height: 88,
        child: Stack(
          fit: StackFit.expand,
          children: [
            CustomPaint(painter: _SealPainter(color)),
            Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(LucideIcons.check, size: 16, color: color),
                  Text(
                    'VERIFIED',
                    style: TextStyle(
                      fontFamily: 'serif',
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.6,
                      color: color,
                    ),
                  ),
                  Text(
                    ymd,
                    style: TextStyle(
                      fontSize: 6,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.8,
                      color: color,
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

  Widget _mrz(BuildContext context, bool isDark, String ymd, String mrz1,
      String mrz2) {
    final bg = isDark ? const Color(0xFF101A15) : const Color(0xFFF4EFE2);
    final fg = isDark ? const Color(0xFFB9C3BB) : const Color(0xFF3C4A41);
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 10),
      decoration: BoxDecoration(
        color: bg,
        border: Border(
          top: BorderSide(color: kPassportGold.withValues(alpha: 0.7), width: 3),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            microprint,
            maxLines: 1,
            overflow: TextOverflow.clip,
            softWrap: false,
            style: TextStyle(
              fontSize: 5.5,
              fontWeight: FontWeight.w900,
              letterSpacing: 2,
              color: kPassportGold.withValues(alpha: 0.75),
            ),
          ),
          const SizedBox(height: 3),
          Text(
            '$mrz1\n$mrz2',
            style: TextStyle(
              fontFamily: 'monospace',
              fontSize: 8.5,
              height: 1.75,
              letterSpacing: 1.1,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}

/// The wave security pattern printed on official paper.
class _GuillochePainter extends CustomPainter {
  _GuillochePainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    var band = 0;
    for (var y = -4.0; y < size.height + 8; y += 8) {
      paint.color = color.withValues(alpha: band == 0 ? 0.13 : 0.09);
      final path = Path();
      for (var x = 0.0; x <= size.width; x += 4) {
        final dy = y + 3 * math.sin((x / 18) + (band.isEven ? 0 : math.pi));
        if (x == 0) {
          path.moveTo(x, dy);
        } else {
          path.lineTo(x, dy);
        }
      }
      canvas.drawPath(path, paint);
      band++;
    }
  }

  @override
  bool shouldRepaint(covariant _GuillochePainter oldDelegate) =>
      oldDelegate.color != color;
}

/// Dotted leader between a label and its value.
class _DottedRulePainter extends CustomPainter {
  _DottedRulePainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    const step = 5.0;
    for (var x = 0.0; x < size.width; x += step) {
      canvas.drawCircle(Offset(x + 1, size.height / 2), 1, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _DottedRulePainter oldDelegate) =>
      oldDelegate.color != color;
}

/// The perforated ring of the VERIFIED seal.
class _SealPainter extends CustomPainter {
  _SealPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final rOuter = size.width / 2 - 2;
    final dash = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5;
    // Perforated outer ring.
    const segments = 28;
    for (var i = 0; i < segments; i++) {
      final a0 = (i / segments) * 2 * math.pi;
      final a1 = a0 + (2 * math.pi / segments) * 0.55;
      final path = Path()
        ..arcTo(
          Rect.fromCircle(center: center, radius: rOuter),
          a0,
          a1 - a0,
          false,
        );
      canvas.drawPath(path, dash);
    }
    canvas.drawCircle(
      center,
      rOuter - 7,
      Paint()
        ..color = color.withValues(alpha: 0.8)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );
    canvas.drawCircle(
      center,
      rOuter - 12,
      Paint()
        ..color = color.withValues(alpha: 0.3)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );
  }

  @override
  bool shouldRepaint(covariant _SealPainter oldDelegate) =>
      oldDelegate.color != color;
}
