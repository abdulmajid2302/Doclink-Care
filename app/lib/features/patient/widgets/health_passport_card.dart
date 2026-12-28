import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:app/shared/icons/lucide_icons.dart';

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
/// deep ink header carrying the DocLink foil seal, gold foil rules over a
/// green/blue security thread, cream guilloche paper with printed grain and
/// a faint watermark, serif typography, photo frame, dotted-leader rows, a
/// perforated VERIFIED seal and a machine-readable zone that flips
/// DRAFT -> VALID when [sealed].
///
/// Pass [wide] to lay the document out like a full passport data page —
/// holder block left, answers in two columns right — which is how it is
/// shown as the hero of the Health Passport page.
class HealthPassportCard extends StatelessWidget {
  const HealthPassportCard({
    super.key,
    this.name,
    this.patientId,
    this.rows = const [],
    this.sealed = false,
    this.wide = false,
  });

  final String? name;
  final String? patientId;
  final List<HealthPassportRow> rows;
  final bool sealed;
  final bool wide;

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
        isDark ? const Color(0xFF9B9177) : const Color(0xFF7A6B50);
    final valueColor =
        isDark ? const Color(0xFFF0EAD9) : const Color(0xFF1B2B23);

    return Container(
      width: double.infinity,
      constraints: wide ? null : const BoxConstraints(maxWidth: 384),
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
              _header(wide),
              _foilRules(),
              _body(context, isDark, labelColor, valueColor, wide),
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

  Widget _header(bool wide) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0F3527), Color(0xFF0B2F3D), Color(0xFF0A2C3D)],
        ),
      ),
      child: Row(
        children: [
          FoilSeal(size: wide ? 52 : 46),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'HEALTH PASSPORT',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontFamily: 'serif',
                fontSize: wide ? 12 : 11,
                fontWeight: FontWeight.w900,
                letterSpacing: 3,
                color: const Color(0xFFE6CD9A),
              ),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            mainAxisSize: MainAxisSize.min,
            children: [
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
              const SizedBox(height: 4),
              Container(
                width: 64,
                height: 3,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(2),
                  gradient: const LinearGradient(
                    colors: [Color(0xFF7ED957), Color(0xFF38B6FF)],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _foilRules() {
    return Column(
      children: [
        Container(height: 3, color: kPassportGold),
        Container(
          height: 2,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Colors.transparent, Color(0xFF38B6FF), Colors.transparent],
            ),
          ),
        ),
        Container(height: 1, color: kPassportGold.withValues(alpha: 0.45)),
      ],
    );
  }

  Widget _body(BuildContext context, bool isDark, Color labelColor,
      Color valueColor, bool wide) {
    final rowsBlock = Container(
      padding: const EdgeInsets.only(top: 4),
      decoration: BoxDecoration(
        border: Border(
          top: BorderSide(color: kPassportGold.withValues(alpha: 0.45)),
        ),
      ),
      child: LayoutBuilder(
        builder: (context, c) {
          final twoCol = wide && c.maxWidth >= 520;
          if (!twoCol) {
            return Column(
              children: [
                for (final row in rows) _row(row, labelColor, valueColor),
              ],
            );
          }
          final cell = (c.maxWidth - 40) / 2;
          return Wrap(
            spacing: 40,
            runSpacing: 0,
            children: [
              for (final row in rows)
                SizedBox(
                  width: cell,
                  child: _row(row, labelColor, valueColor),
                ),
            ],
          );
        },
      ),
    );

    return Container(
      padding: const EdgeInsets.all(20),
      child: Stack(
        children: [
          // DocLink's own colours bled into the security paper.
          Positioned.fill(
            child: IgnorePointer(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: RadialGradient(
                    center: const Alignment(0, -1),
                    radius: 1.4,
                    colors: [
                      const Color(0xFF38B6FF).withValues(alpha: 0.075),
                      const Color(0xFF38B6FF).withValues(alpha: 0),
                    ],
                  ),
                ),
              ),
            ),
          ),
          Positioned.fill(
            child: IgnorePointer(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: RadialGradient(
                    center: const Alignment(1, 1),
                    radius: 1.3,
                    colors: [
                      const Color(0xFF7ED957).withValues(alpha: 0.09),
                      const Color(0xFF7ED957).withValues(alpha: 0),
                    ],
                  ),
                ),
              ),
            ),
          ),
          // The guilloche waves printed on the stock.
          Positioned.fill(
            child: IgnorePointer(
              child: CustomPaint(painter: _GuillochePainter(kPassportGold)),
            ),
          ),
          // Printed paper grain.
          Positioned.fill(
            child: IgnorePointer(
              child: CustomPaint(
                painter: _GrainPainter(isDark),
                isComplex: true,
              ),
            ),
          ),
          // The DocLink mark watermarked into the centre of the sheet.
          Positioned.fill(
            child: IgnorePointer(child: CustomPaint(painter: _WatermarkPainter())),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (wide)
                LayoutBuilder(
                  builder: (context, c) {
                    final sideBySide = c.maxWidth >= 720;
                    final left = Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _photo(isDark),
                        const SizedBox(width: 14),
                        Expanded(child: _holder(isDark)),
                      ],
                    );
                    if (!sideBySide) {
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          left,
                          const SizedBox(height: 16),
                          rowsBlock,
                        ],
                      );
                    }
                    return Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(width: 296, child: left),
                        const SizedBox(width: 32),
                        Expanded(
                          child: Container(
                            decoration: BoxDecoration(
                              border: Border(
                                left: BorderSide(
                                  color: kPassportGold.withValues(alpha: 0.4),
                                ),
                              ),
                            ),
                            padding: const EdgeInsets.only(left: 32),
                            child: rowsBlock,
                          ),
                        ),
                      ],
                    );
                  },
                )
              else
                Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _photo(isDark),
                        const SizedBox(width: 14),
                        Expanded(child: _holder(isDark)),
                      ],
                    ),
                    const SizedBox(height: 16),
                    rowsBlock,
                  ],
                ),
              // Keep room so the seal never covers the last answers — the
              // spare height also carries the holder's signature, like the
              // data page of a real passport.
              if (sealed)
                SizedBox(
                  height: 96,
                  child: wide
                      ? Padding(
                          padding:
                              const EdgeInsetsDirectional.only(end: 110),
                          child: Align(
                            alignment: AlignmentDirectional.bottomStart,
                            child: _signature(isDark),
                          ),
                        )
                      : null,
                ),
            ],
          ),
          if (sealed)
            Positioned(
              right: 8,
              bottom: 0,
              child: _seal(isDark),
            ),
        ],
      ),
    );
  }

  Widget _photo(bool isDark) {
    final initial = (name ?? '?').trim().isEmpty
        ? '?'
        : (name ?? '?').trim()[0].toUpperCase();
    return Container(
      width: 64,
      height: 74,
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0C1512) : const Color(0xFFFBF8F1),
        borderRadius: BorderRadius.circular(3),
        border: Border.all(color: kPassportGold.withValues(alpha: 0.7)),
        boxShadow: const [
          BoxShadow(color: Color(0x14000000), blurRadius: 6),
        ],
      ),
      child: Container(
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF0F3527), Color(0xFF0B2F3D), Color(0xFF0A2C3D)],
          ),
        ),
        child: Center(
          child: Text(
            initial,
            style: TextStyle(
              fontFamily: 'serif',
              fontSize: 24,
              fontWeight: FontWeight.w900,
              height: 1,
              color: const Color(0xFFE6CD9A),
            ),
          ),
        ),
      ),
    );
  }

  Widget _holder(bool isDark) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'HOLDER',
          style: TextStyle(
            fontSize: 8,
            fontWeight: FontWeight.w900,
            letterSpacing: 2.4,
            color: isDark ? const Color(0xFF38B6FF) : const Color(0xFF1A8FD4),
          ),
        ),
        const SizedBox(height: 2),
        Text(
          (name == null || name!.trim().isEmpty) ? '—' : name!,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontFamily: 'serif',
            fontSize: 17,
            fontWeight: FontWeight.w900,
            height: 1.15,
            color: isDark
                ? const Color(0xFFEEE7D8)
                : const Color(0xFF16281F),
          ),
        ),
        const SizedBox(height: 6),
        Text.rich(
          TextSpan(
            children: [
              TextSpan(
                text: 'No. ',
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                  color: isDark
                      ? const Color(0xFF9B9177)
                      : const Color(0xFF8B7D63),
                ),
              ),
              TextSpan(
                text: passportNoLabel,
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                  color: isDark
                      ? const Color(0xFF38B6FF)
                      : const Color(0xFF1A8FD4),
                ),
              ),
            ],
          ),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
        ),
        const SizedBox(height: 4),
        Text(
          'Issued $issuedLabel',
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
            letterSpacing: 1.12,
            color: isDark
                ? const Color(0xFF7ED957)
                : const Color(0xFF4E9E2F),
          ),
        ),
      ],
    );
  }

  /// The holder's signature line that fills the base of a sealed data page.
  Widget _signature(bool isDark) {
    final label = (name == null || name!.trim().isEmpty) ? '—' : name!;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontFamily: 'serif',
            fontSize: 17,
            fontStyle: FontStyle.italic,
            height: 1.1,
            color: isDark ? const Color(0xFFF0EAD9) : const Color(0xFF1B2B23),
          ),
        ),
        const SizedBox(height: 8),
        Container(
          height: 1,
          width: 176,
          color: kPassportGold.withValues(alpha: 0.7),
        ),
        const SizedBox(height: 6),
        Text(
          'SIGNATURE OF HOLDER',
          style: TextStyle(
            fontSize: 7,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.54,
            color: isDark ? const Color(0xFF9B9177) : const Color(0xFF8B7D63),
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
                  fontSize: 13.5,
                  fontWeight: FontWeight.w900,
                  color: valueColor,
                ),
              ),
            )
          else
            Text(
              '—',
              style: TextStyle(
                fontSize: 13.5,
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
    final micro = isDark ? const Color(0xFF5FBF9A) : const Color(0xFF3F7F6B);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          height: 3,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFF7ED957), Color(0xFFB8945F), Color(0xFF38B6FF)],
            ),
          ),
        ),
        Container(
          padding: const EdgeInsets.fromLTRB(16, 6, 16, 10),
          color: bg,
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
                  color: micro,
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
        ),
      ],
    );
  }
}

/// The DocLink foil seal: a scalloped gold stamp with a brushed metallic
/// gradient, curved DocLink lettering and a shine sweeping across it.
/// Drawn entirely in code so there is no image to ship.
class FoilSeal extends StatefulWidget {
  const FoilSeal({super.key, this.size = 46});

  final double size;

  @override
  State<FoilSeal> createState() => _FoilSealState();
}

class _FoilSealState extends State<FoilSeal>
    with SingleTickerProviderStateMixin {
  late final AnimationController _shine =
      AnimationController(vsync: this, duration: const Duration(seconds: 5));

  @override
  void initState() {
    super.initState();
    _shine.repeat();
  }

  @override
  void dispose() {
    _shine.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: SizedBox(
        width: widget.size,
        height: widget.size,
        child: AnimatedBuilder(
          animation: _shine,
          builder: (context, _) => CustomPaint(
            painter: _FoilSealPainter(_shine.value),
          ),
        ),
      ),
    );
  }
}

class _FoilSealPainter extends CustomPainter {
  _FoilSealPainter(this.progress);

  final double progress;

  static const _teeth = 26;

  static Path _edge() {
    const center = Offset(60, 60);
    final path = Path();
    for (var i = 0; i < _teeth * 2; i++) {
      final a = (i / (_teeth * 2)) * 2 * math.pi - math.pi / 2;
      final r = i.isEven ? 57.0 : 51.0;
      final p = Offset(
        center.dx + math.cos(a) * r,
        center.dy + math.sin(a) * r,
      );
      if (i == 0) {
        path.moveTo(p.dx, p.dy);
      } else {
        path.lineTo(p.dx, p.dy);
      }
    }
    return path..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.shortestSide / 120;
    if (scale <= 0) return;
    canvas.save();
    canvas.scale(scale);

    const center = Offset(60, 60);
    final edge = _edge();

    canvas.drawPath(
      edge,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0xFFFDF3D8),
            Color(0xFFC9A15A),
            Color(0xFFF7E6BB),
            Color(0xFFA37C3B),
            Color(0xFFF0D9A5),
            Color(0xFFB18B4C),
            Color(0xFF86642F),
          ],
          stops: [0, .16, .33, .5, .67, .84, 1],
        ).createShader(const Rect.fromLTWH(0, 0, 120, 120)),
    );

    canvas.drawCircle(
      center,
      48,
      Paint()
        ..color = const Color(0x996F5227)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
    canvas.drawCircle(
      center,
      45.5,
      Paint()
        ..color = const Color(0x73FFFAF0)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.7,
    );

    _arcText(canvas, 'DOCLINK', center, 34, 10.5, const Color(0xFF7A5A28),
        overTop: true, spacing: 2.4);
    _arcText(canvas, 'OFFICIAL', center, 32, 8, const Color(0xFF7A5A28),
        overTop: false, spacing: 2);

    // DocLink's green cross, struck through the middle.
    final cross = Path()
      ..moveTo(55.5, 45)
      ..lineTo(64.5, 45)
      ..lineTo(64.5, 55.5)
      ..lineTo(75, 55.5)
      ..lineTo(75, 64.5)
      ..lineTo(64.5, 64.5)
      ..lineTo(64.5, 75)
      ..lineTo(55.5, 75)
      ..lineTo(55.5, 64.5)
      ..lineTo(45, 64.5)
      ..lineTo(45, 55.5)
      ..lineTo(55.5, 55.5)
      ..close();
    canvas.drawPath(cross, Paint()..color = const Color(0xFF5FBF3A));
    canvas.drawPath(
      cross,
      Paint()
        ..color = const Color(0xFF2F7D21)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.9
        ..strokeJoin = StrokeJoin.round,
    );

    // The shine that sweeps across the foil every few seconds.
    final x = progress < 0.08
        ? -46.0
        : progress < 0.46
            ? -46 + ((progress - 0.08) / 0.38) * 196
            : 150.0;
    if (x < 150) {
      canvas.save();
      canvas.clipPath(edge);
      canvas.drawRect(
        Rect.fromLTWH(x, -20, 30, 160),
        Paint()
          ..shader = const LinearGradient(
            colors: [
              Color(0x00FFFFFF),
              Color(0xE6FFFFFF),
              Color(0x00FFFFFF),
            ],
          ).createShader(Rect.fromLTWH(x, -20, 30, 160)),
      );
      canvas.restore();
    }

    canvas.restore();
  }

  /// Lettering curved around the seal — glyphs placed one by one along the
  /// arc, each rotated so its baseline follows the ring.
  void _arcText(
    Canvas canvas,
    String text,
    Offset center,
    double radius,
    double fontSize,
    Color color, {
    required bool overTop,
    double spacing = 2,
  }) {
    final painters = <TextPainter>[];
    var total = 0.0;
    for (final ch in text.split('')) {
      final tp = TextPainter(
        text: TextSpan(
          text: ch,
          style: TextStyle(
            fontFamily: 'serif',
            fontSize: fontSize,
            fontWeight: FontWeight.w900,
            color: color,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      painters.add(tp);
      total += tp.width + spacing;
    }
    if (painters.isEmpty || radius <= 0) return;
    total -= spacing;

    final sweep = total / radius;
    final mid = overTop ? -math.pi / 2 : math.pi / 2;
    final dir = overTop ? 1.0 : -1.0;
    var a = mid - dir * sweep / 2;

    for (final tp in painters) {
      final step = (tp.width + spacing) / radius;
      final at = a + dir * step / 2;
      final pos = Offset(
        center.dx + math.cos(at) * radius,
        center.dy + math.sin(at) * radius,
      );
      final theta = overTop ? at + math.pi / 2 : at - math.pi / 2;
      canvas.save();
      canvas.translate(pos.dx, pos.dy);
      canvas.rotate(theta);
      tp.paint(canvas, Offset(-tp.width / 2, -tp.height / 2));
      canvas.restore();
      a += dir * step;
    }
  }

  @override
  bool shouldRepaint(covariant _FoilSealPainter oldDelegate) =>
      oldDelegate.progress != progress;
}

/// The DocLink mark, watermarked faintly into the centre of the paper.
class _WatermarkPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final r = math.min(size.width, size.height) * 0.32;
    final ink = Paint()..color = const Color(0xFF0F3527).withValues(alpha: 0.05);
    canvas.drawCircle(center, r, ink..style = PaintingStyle.stroke..strokeWidth = 3);
    canvas.drawCircle(
      center,
      r * 0.85,
      ink..style = PaintingStyle.stroke..strokeWidth = 1.5,
    );
    final arm = r * 0.36;
    final bar = r * 0.16;
    final cross = Path()
      ..moveTo(center.dx - bar / 2, center.dy - arm)
      ..lineTo(center.dx + bar / 2, center.dy - arm)
      ..lineTo(center.dx + bar / 2, center.dy - bar / 2)
      ..lineTo(center.dx + arm, center.dy - bar / 2)
      ..lineTo(center.dx + arm, center.dy + bar / 2)
      ..lineTo(center.dx + bar / 2, center.dy + bar / 2)
      ..lineTo(center.dx + bar / 2, center.dy + arm)
      ..lineTo(center.dx - bar / 2, center.dy + arm)
      ..lineTo(center.dx - bar / 2, center.dy + bar / 2)
      ..lineTo(center.dx - arm, center.dy + bar / 2)
      ..lineTo(center.dx - arm, center.dy - bar / 2)
      ..lineTo(center.dx - bar / 2, center.dy - bar / 2)
      ..close();
    canvas.drawPath(
      cross,
      Paint()
        ..color = const Color(0xFF0F3527).withValues(alpha: 0.05)
        ..style = PaintingStyle.fill,
    );
  }

  @override
  bool shouldRepaint(covariant _WatermarkPainter oldDelegate) => false;
}

/// Printed paper grain — scattered fibres multiplied into the cream so the
/// stock reads as paper rather than flat colour.
class _GrainPainter extends CustomPainter {
  _GrainPainter(this.isDark);

  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    var seed = 97;
    double next() {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    }

    final paint = Paint();
    final count = (size.width * size.height / 260).clamp(300, 4000).round();
    for (var i = 0; i < count; i++) {
      final a = (0.03 + next() * 0.05) * 255;
      paint.color = isDark
          ? Color.fromARGB(a.round(), 255, 255, 255)
          : Color.fromARGB(a.round(), 0, 0, 0);
      canvas.drawCircle(
        Offset(next() * size.width, next() * size.height),
        0.5 + next() * 0.7,
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _GrainPainter oldDelegate) =>
      oldDelegate.isDark != isDark;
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
