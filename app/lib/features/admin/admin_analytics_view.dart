import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_repository.dart';

/// Platform Analytics (web: AdminAnalytics.jsx) — three bar charts, the
/// top-specializations ranking and the appointment status donut.
class AdminAnalyticsView extends ConsumerStatefulWidget {
  const AdminAnalyticsView({super.key});

  @override
  ConsumerState<AdminAnalyticsView> createState() => _AdminAnalyticsViewState();
}

class _AdminAnalyticsViewState extends ConsumerState<AdminAnalyticsView> {
  Map<String, dynamic>? _data;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await ref.read(adminRepositoryProvider).analytics();
      if (!mounted) return;
      setState(() {
        _data = data;
        _loading = false;
      });
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = e.message;
        });
      }
    }
  }

  List<num> _series(String key) => (_data?[key] as List? ?? const [])
      .whereType<num>()
      .toList();

  List<Map<String, dynamic>> _rows(String key) =>
      (_data?[key] as List? ?? const [])
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();

  @override
  Widget build(BuildContext context) {
    if (_loading && _data == null) return const Center(child: _GridSkeleton());
    if (_data == null) {
      if (_error != null) {
        return Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: PortalError(message: _error!, onRetry: _load),
          ),
        );
      }
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(LucideIcons.info, size: 62, color: PortalColors.muted),
            const SizedBox(height: 16),
            Text('NO ANALYTICS DATA AVAILABLE'.tr,
                style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.6,
                    color: PortalColors.muted)),
          ],
        ),
      );
    }

    final labels = (_data?['labels'] as List? ?? const [])
        .map((e) => '$e')
        .toList();
    final topSpecs = _rows('topSpecializations');
    final breakdown = _rows('appointmentStatusBreakdown');
    final totalAppts =
        breakdown.fold<int>(0, (sum, s) => sum + ((s['count'] as num?) ?? 0).toInt());
    final totalSpecs =
        topSpecs.fold<int>(0, (sum, s) => sum + ((s['count'] as num?) ?? 0).toInt());

    return LayoutBuilder(
      builder: (context, c) {
        final w = c.maxWidth;
        final pad = w >= 1024 ? 32.0 : 16.0;
        final twoCol = w >= 860;
        return SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(pad, 26, pad, 44),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1280),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      RichText(
                        text: const TextSpan(children: [
                          TextSpan(
                            text: 'Platform ',
                            style: TextStyle(
                                fontSize: 34,
                                fontWeight: FontWeight.w900,
                                color: PortalColors.ink,
                                letterSpacing: -0.5),
                          ),
                          TextSpan(
                            text: 'Analytics',
                            style: TextStyle(
                                fontSize: 34, fontWeight: FontWeight.w900, color: PortalColors.blue),
                          ),
                        ]),
                      ),
                      const SizedBox(height: 5),
                      Text('LIVE INSIGHTS — LAST 6 MONTHS'.tr,
                          style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2.4,
                              color: PortalColors.muted)),
                    ],
                  ),
                  const SizedBox(height: 26),
                  _pair(
                    twoCol,
                    _ChartCard(
                      title: 'Doctor Registrations'.tr,
                      subtitle: 'New doctors per month'.tr,
                      icon: LucideIcons.trendingUp,
                      accent: const Color(0xFF38B6FF),
                      tint: const Color(0x1A38B6FF),
                      child: _Bars(
                          data: _series('doctorRegistrations'),
                          labels: labels,
                          color: const Color(0xFF38B6FF)),
                    ),
                    _ChartCard(
                      title: 'Patient Registrations'.tr,
                      subtitle: 'New patients per month'.tr,
                      icon: LucideIcons.users,
                      accent: const Color(0xFF7ED957),
                      tint: const Color(0x1A7ED957),
                      child: _Bars(
                          data: _series('patientRegistrations'),
                          labels: labels,
                          color: const Color(0xFF7ED957)),
                    ),
                  ),
                  const SizedBox(height: 24),
                  _pair(
                    twoCol,
                    _ChartCard(
                      title: 'Appointments Per Month'.tr,
                      subtitle: 'Total bookings monthly'.tr,
                      icon: LucideIcons.calendarDays,
                      accent: const Color(0xFF6366F1),
                      tint: const Color(0x1A6366F1),
                      child: _Bars(
                          data: _series('appointmentsPerMonth'),
                          labels: labels,
                          color: const Color(0xFF6366F1)),
                    ),
                    _ChartCard(
                      title: 'Top Specializations'.tr,
                      subtitle: 'Most common doctor specialties'.tr,
                      icon: LucideIcons.stethoscope,
                      accent: PortalColors.amber,
                      tint: const Color(0x1AF59E0B),
                      child: topSpecs.isEmpty
                          ? Text('No data'.tr,
                              style: const TextStyle(color: PortalColors.muted))
                          : _Ranking(rows: topSpecs.take(6).toList(), total: totalSpecs),
                    ),
                  ),
                  const SizedBox(height: 24),
                  _ChartCard(
                    title: 'Appointment Status Breakdown'.tr,
                    subtitle: 'All-time breakdown by status'.tr,
                    icon: LucideIcons.pieChart,
                    accent: const Color(0xFFF43F5E),
                    tint: const Color(0x1AF43F5E),
                    child: breakdown.isEmpty
                        ? Text('No data'.tr,
                            style: const TextStyle(color: PortalColors.muted))
                        : _Donut(rows: breakdown, total: totalAppts),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _pair(bool twoCol, Widget a, Widget b) {
    if (twoCol) {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: a),
          const SizedBox(width: 24),
          Expanded(child: b),
        ],
      );
    }
    return Column(children: [a, const SizedBox(height: 24), b]);
  }
}

// ── Chart card shell ─────────────────────────────────────────────

class _ChartCard extends StatelessWidget {
  const _ChartCard({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.accent,
    required this.tint,
    required this.child,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final Color accent;
  final Color tint;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: PortalColors.line),
        boxShadow: [
          BoxShadow(color: PortalColors.ink.withValues(alpha: 0.05), blurRadius: 20, offset: const Offset(0, 10)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: tint,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(icon, size: 20, color: accent),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title.toUpperCase(),
                        style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.4,
                            color: PortalColors.ink)),
                    const SizedBox(height: 2),
                    Text(subtitle.toUpperCase(),
                        style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.8,
                            color: PortalColors.muted)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 22),
          child,
        ],
      ),
    );
  }
}

// ── Bar chart ────────────────────────────────────────────────────

class _Bars extends StatelessWidget {
  const _Bars({required this.data, required this.labels, required this.color});

  final List<num> data;
  final List<String> labels;
  final Color color;

  @override
  Widget build(BuildContext context) {
    if (data.isEmpty) {
      return const SizedBox(height: 160, child: Center(child: Text('No data')));
    }
    final max = data.reduce(math.max).toDouble();
    final maxVal = max > 0 ? max : 1.0;
    return SizedBox(
      height: 160,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          for (var i = 0; i < data.length; i++)
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Text('${data[i]}',
                        style: const TextStyle(
                            fontSize: 9, fontWeight: FontWeight.w700, color: PortalColors.muted)),
                    const SizedBox(height: 4),
                    Container(
                      height: data[i] > 0 ? math.max((data[i] / maxVal) * 120, 4.0) : 0,
                      decoration: BoxDecoration(
                        color: color.withValues(alpha: 0.85),
                        borderRadius: const BorderRadius.vertical(top: Radius.circular(8)),
                      ),
                    ),
                    const SizedBox(height: 6),
                    SizedBox(
                      height: 26,
                      child: Text(
                        i < labels.length ? labels[i].split(' ').first : '',
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                            fontSize: 8.5, fontWeight: FontWeight.w500, color: Color(0xFF64748B), height: 1.15),
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ── Specializations ranking ──────────────────────────────────────

class _Ranking extends StatelessWidget {
  const _Ranking({required this.rows, required this.total});

  final List<Map<String, dynamic>> rows;
  final int total;

  static const _colors = <Color>[
    Color(0xFF38B6FF),
    Color(0xFF7ED957),
    Color(0xFFF59E0B),
    Color(0xFFEF4444),
    Color(0xFFA855F7),
    Color(0xFF06B6D4),
    Color(0xFFF97316),
    Color(0xFFEC4899),
  ];

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        for (var i = 0; i < rows.length; i++)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Row(
              children: [
                SizedBox(
                  width: 18,
                  child: Text('${i + 1}',
                      style: const TextStyle(
                          fontSize: 10, fontWeight: FontWeight.w900, color: PortalColors.muted)),
                ),
                Expanded(
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('${rows[i]['name'] ?? ''}',
                              style: const TextStyle(
                                  fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF334155))),
                          Text('${rows[i]['count'] ?? 0}',
                              style: const TextStyle(
                                  fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFF64748B))),
                        ],
                      ),
                      const SizedBox(height: 5),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(99),
                        child: Container(
                          height: 8,
                          color: const Color(0xFFF1F5F9),
                          child: Align(
                            alignment: Alignment.centerLeft,
                            child: FractionallySizedBox(
                              widthFactor: total > 0
                                  ? (((rows[i]['count'] as num?) ?? 0) / total).clamp(0.0, 1.0)
                                  : 0,
                              child: Container(color: _colors[i % _colors.length]),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

// ── Donut chart ──────────────────────────────────────────────────

class _Donut extends StatelessWidget {
  const _Donut({required this.rows, required this.total});

  final List<Map<String, dynamic>> rows;
  final int total;

  static const _colors = <Color>[
    Color(0xFF38B6FF),
    Color(0xFF7ED957),
    Color(0xFFF59E0B),
    Color(0xFFEF4444),
    Color(0xFFA855F7),
    Color(0xFF06B6D4),
    Color(0xFFF97316),
    Color(0xFFEC4899),
  ];

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 28,
      runSpacing: 20,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        SizedBox(
          width: 160,
          height: 160,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Positioned.fill(
                child: CustomPaint(painter: _DonutPainter(rows: rows, total: total)),
              ),
              Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text('$total',
                      style: const TextStyle(
                          fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                  Text('TOTAL'.tr,
                      style: const TextStyle(
                          fontSize: 8,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1,
                          color: PortalColors.muted)),
                ],
              ),
            ],
          ),
        ),
        SizedBox(
          width: 240,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i < rows.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 9),
                  child: Row(
                    children: [
                      Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                            color: _colors[i % _colors.length], shape: BoxShape.circle),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          '${rows[i]['name'] ?? rows[i]['status'] ?? ''}'.toUpperCase(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.8,
                              color: Color(0xFF475569)),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '${rows[i]['count'] ?? 0} (${total > 0 ? (((rows[i]['count'] as num?) ?? 0) / total * 100).round() : 0}%)',
                        style: const TextStyle(
                            fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFF1E293B)),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _DonutPainter extends CustomPainter {
  const _DonutPainter({required this.rows, required this.total});

  final List<Map<String, dynamic>> rows;
  final int total;

  static const _colors = <Color>[
    Color(0xFF38B6FF),
    Color(0xFF7ED957),
    Color(0xFFF59E0B),
    Color(0xFFEF4444),
    Color(0xFFA855F7),
    Color(0xFF06B6D4),
    Color(0xFFF97316),
    Color(0xFFEC4899),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    // Outer guide ring (web: the slate-100 circle behind the slices).
    canvas.drawCircle(
      center,
      size.width / 2 - 1,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = const Color(0xFFF1F5F9),
    );

    final radius = size.width / 2 - 10;
    final rect = Rect.fromCircle(center: center, radius: radius);
    var angle = -math.pi / 2;
    for (var i = 0; i < rows.length; i++) {
      final count = ((rows[i]['count'] as num?) ?? 0).toDouble();
      if (total <= 0 || count <= 0) continue;
      final sweep = (count / total) * 2 * math.pi;
      canvas.drawArc(
        rect,
        angle,
        sweep,
        true,
        Paint()
          ..color = _colors[i % _colors.length].withValues(alpha: 0.85)
          ..style = PaintingStyle.fill,
      );
      angle += sweep;
    }
    // Inner hole.
    canvas.drawCircle(center, radius * 0.55, Paint()..color = Colors.white);
  }

  @override
  bool shouldRepaint(_DonutPainter old) =>
      old.rows != rows || old.total != total;
}

// ── Skeleton ─────────────────────────────────────────────────────

class _GridSkeleton extends StatelessWidget {
  const _GridSkeleton();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var r = 0; r < 2; r++)
            Row(
              children: [
                for (var c = 0; c < 2; c++)
                  Expanded(
                    child: Container(
                      height: 240,
                      margin: EdgeInsets.only(
                          right: c == 0 ? 24 : 0, bottom: r == 0 ? 24 : 0),
                      decoration: BoxDecoration(
                        color: PortalColors.line,
                        borderRadius: BorderRadius.circular(28),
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
