import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import '../clinic/data/clinic_repository.dart';
import '../doctor/data/doctor_models.dart';

/// The assistant's dashboard (web `/assistant/home`): greeting, four stat
/// cards, recent activity, revenue, today's queue and quick actions.
class AssistantDashboardView extends ConsumerStatefulWidget {
  const AssistantDashboardView({
    super.key,
    required this.onOpenWalkIn,
    required this.onOpenSlots,
    required this.onOpenAppointments,
  });

  final VoidCallback onOpenWalkIn;
  final VoidCallback onOpenSlots;
  final VoidCallback onOpenAppointments;

  @override
  ConsumerState<AssistantDashboardView> createState() => _AssistantDashboardViewState();
}

class _AssistantDashboardViewState extends ConsumerState<AssistantDashboardView> {
  Map<String, dynamic> _stats = const {};
  List<DoctorAppointment> _recent = const [];
  String _doctorName = '';
  String _clinicName = '';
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
      final data = await ref.read(clinicRepositoryProvider).fetchAssistantDashboard();
      if (!mounted) return;
      setState(() {
        _stats = data['stats'] is Map ? Map<String, dynamic>.from(data['stats'] as Map) : const {};
        _recent = [
          if (data['recentAppointments'] is List)
            for (final a in data['recentAppointments'] as List)
              if (a is Map) DoctorAppointment.fromJson(Map<String, dynamic>.from(a)),
        ];
        _doctorName = (data['doctorName'] ?? '').toString();
        _clinicName = (data['clinicName'] ?? '').toString();
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = e.message;
      });
    }
  }

  int _stat(String key) {
    final v = _stats[key];
    return v is num ? v.toInt() : 0;
  }

  String get _greeting {
    final h = DateTime.now().hour;
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  List<DoctorAppointment> get _todayAppointments {
    final now = DateTime.now();
    return [
      for (final a in _recent)
        if (_isToday(a.appointment.date, now)) a,
    ];
  }

  static bool _isToday(String date, DateTime now) {
    final d = DateTime.tryParse(date);
    if (d == null) return false;
    final local = d.toLocal();
    return local.year == now.year && local.month == now.month && local.day == now.day;
  }

  static String _money(int n) {
    final s = '$n';
    final b = StringBuffer();
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
      b.write(s[i]);
    }
    return b.toString();
  }

  /// pending / confirmed / completed / cancelled → (tint, text, dot).
  static (Color, Color, Color) _statusStyle(String raw) {
    final s = raw.toLowerCase();
    return switch (s) {
      'confirmed' => (const Color(0xFFEFF6FF), const Color(0xFF2563EB), const Color(0xFF60A5FA)),
      'completed' => (const Color(0xFFF0FDF4), const Color(0xFF16A34A), const Color(0xFF4ADE80)),
      'cancelled' => (const Color(0xFFFEF2F2), const Color(0xFFEF4444), const Color(0xFFF87171)),
      _ => (const Color(0xFFFFFBEB), const Color(0xFFD97706), const Color(0xFFFBBF24)),
    };
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null) {
      return _errorState();
    }

    final userName = (ref.watch(sessionProvider).user['name'] ?? '').toString();
    final firstName = userName.split(' ').where((w) => w.isNotEmpty).firstOrNull ?? 'Assistant';

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          _header(firstName),
          const SizedBox(height: 20),
          _statsGrid(),
          const SizedBox(height: 20),
          LayoutBuilder(builder: (context, c) {
            final recent = _recentCard();
            final side = Column(children: [
              _revenueCard(),
              const SizedBox(height: 14),
              _todayQueueCard(),
              const SizedBox(height: 14),
              _quickActions(),
            ]);
            if (c.maxWidth >= 900) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(flex: 2, child: recent),
                  const SizedBox(width: 14),
                  Expanded(flex: 1, child: side),
                ],
              );
            }
            return Column(children: [recent, const SizedBox(height: 14), side]);
          }),
        ],
      ),
    );
  }

  Widget _errorState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(LucideIcons.circleAlert, size: 48, color: Color(0xFFFBBF24)),
            const SizedBox(height: 14),
            Text('Unable to load dashboard'.tr,
                style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: PortalColors.ink)),
            const SizedBox(height: 6),
            Text('Please check your connection and try again.'.tr,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 13, color: PortalColors.muted)),
            const SizedBox(height: 18),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF7ED957),
                padding: const EdgeInsets.symmetric(horizontal: 26, vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              onPressed: _load,
              child: Text('Retry'.tr,
                  style: const TextStyle(
                      fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 1, color: Colors.white)),
            ),
          ],
        ),
      ),
    );
  }

  // -------------------------------------------------------------- header

  Widget _header(String firstName) {
    Widget button({required IconData icon, required String label, required VoidCallback onTap, required bool solid}) =>
        GestureDetector(
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
            decoration: BoxDecoration(
              gradient: solid
                  ? const LinearGradient(colors: [Color(0xFF7ED957), Color(0xFF6BC84A)])
                  : null,
              color: solid ? null : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: solid ? null : Border.all(color: PortalColors.line),
              boxShadow: solid
                  ? [BoxShadow(color: const Color(0xFF7ED957).withValues(alpha: 0.3), blurRadius: 14)]
                  : null,
            ),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(icon, size: 15, color: solid ? Colors.white : PortalColors.ink),
              const SizedBox(width: 7),
              Text(label.tr.toUpperCase(),
                  style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1,
                      color: solid ? Colors.white : PortalColors.ink)),
            ]),
          ),
        );

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(_greeting.tr.toUpperCase(),
                style: const TextStyle(
                    fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1.2, color: Color(0xFF7ED957))),
            const SizedBox(height: 5),
            Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 6, children: [
              Text(firstName, style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w900, color: PortalColors.ink)),
              const Text('·', style: TextStyle(fontSize: 17, color: Color(0xFFD1D5DB))),
              Text('Clinic Desk'.tr,
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF9CA3AF))),
            ]),
            const SizedBox(height: 4),
            Text(
              'Dr. {doctor} · {clinic}'.trf({'doctor': _doctorName, 'clinic': _clinicName}),
              style: const TextStyle(fontSize: 12.5, color: PortalColors.muted),
            ),
          ]),
        ),
        const SizedBox(width: 10),
        Wrap(spacing: 8, runSpacing: 8, children: [
          button(icon: LucideIcons.sparkles, label: 'Walk-in', solid: true, onTap: widget.onOpenWalkIn),
          button(icon: LucideIcons.layoutGrid, label: 'Book Slot', solid: false, onTap: widget.onOpenSlots),
        ]),
      ],
    );
  }

  // --------------------------------------------------------------- stats

  Widget _statsGrid() {
    final entries = <(IconData, Color, String, int, String?)>[
      (LucideIcons.calendar, const Color(0xFF38B6FF), 'Total Appointments'.tr, _stat('totalAppointments'), null),
      (LucideIcons.circleAlert, const Color(0xFFF59E0B), 'Pending'.tr, _stat('pendingAppointments'),
          'Awaiting action'.tr),
      (LucideIcons.checkCircle2, const Color(0xFF7ED957), 'Completed'.tr, _stat('completedAppointments'), null),
      (LucideIcons.users, const Color(0xFF8B5CF6), 'Total Patients'.tr, _stat('clinicPatients'),
          'Registered at desk'.tr),
    ];
    return LayoutBuilder(builder: (context, c) {
      final n = c.maxWidth >= 900 ? 4 : 2;
      final w = (c.maxWidth - 12 * (n - 1)) / n;
      return Wrap(
        spacing: 12,
        runSpacing: 12,
        children: [
          for (final (icon, color, label, value, subtitle) in entries)
            SizedBox(width: w, child: _statCard(icon, color, label, value, subtitle)),
        ],
      );
    });
  }

  Widget _statCard(IconData icon, Color color, String label, int value, String? subtitle) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Icon(icon, size: 21, color: color),
        ),
        const SizedBox(height: 14),
        Text('$value',
            style: const TextStyle(
                fontSize: 28, fontWeight: FontWeight.w900, color: PortalColors.ink, height: 1, fontFeatures: [])),
        const SizedBox(height: 5),
        Text(label, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Color(0xFF6B7280))),
        if (subtitle != null) ...[
          const SizedBox(height: 2),
          Text(subtitle, style: const TextStyle(fontSize: 11, color: Color(0xFF9CA3AF))),
        ],
      ]),
    );
  }

  // ----------------------------------------------------------- recent

  Widget _recentCard() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: PortalColors.line),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: Row(children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(LucideIcons.activity, size: 16, color: Color(0xFF38B6FF)),
            ),
            const SizedBox(width: 9),
            Text('Recent Activity'.tr.toUpperCase(),
                style: const TextStyle(
                    fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 1, color: PortalColors.ink)),
            const Spacer(),
            GestureDetector(
              onTap: widget.onOpenAppointments,
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Text('View All'.tr.toUpperCase(),
                    style: const TextStyle(
                        fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.9, color: Color(0xFF38B6FF))),
                const SizedBox(width: 4),
                const Icon(LucideIcons.arrowRight, size: 13, color: Color(0xFF38B6FF)),
              ]),
            ),
          ]),
        ),
        const Divider(height: 1, thickness: 1, color: PortalColors.line),
        if (_recent.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 40),
            child: Column(children: [
              const Icon(LucideIcons.calendar, size: 40, color: Color(0xFFE5E7EB)),
              const SizedBox(height: 10),
              Text('No appointments yet'.tr,
                  style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: PortalColors.muted)),
            ]),
          )
        else
          for (var i = 0; i < _recent.length && i < 6; i++) ...[
            if (i > 0) const Divider(height: 1, thickness: 1, color: Color(0xFFF8FAFC)),
            _recentRow(_recent[i]),
          ],
      ]),
    );
  }

  Widget _recentRow(DoctorAppointment a) {
    final (tint, fg, _) = _statusStyle(a.status);
    final time = a.appointment.timeSlot.isEmpty ? '—' : a.appointment.displayTime;
    final name = a.patientName;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      child: Row(children: [
        Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: tint, borderRadius: BorderRadius.circular(12)),
          child: Text(name.isEmpty ? '?' : name[0].toUpperCase(),
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: fg)),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
            const SizedBox(height: 2),
            Text(
              [if (a.appointment.doctorSpecialty.isNotEmpty) a.appointment.doctorSpecialty, time].join(' · '),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11.5, color: PortalColors.muted),
            ),
          ]),
        ),
        const SizedBox(width: 8),
        Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2.5),
            decoration: BoxDecoration(color: tint, borderRadius: BorderRadius.circular(99)),
            child: Text(a.status.toUpperCase(),
                style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: fg)),
          ),
          const SizedBox(height: 4),
          Text('PKR ${a.appointment.fee}',
              style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: PortalColors.muted)),
        ]),
      ]),
    );
  }

  // ----------------------------------------------------------- revenue

  Widget _revenueCard() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: const Color(0xFF0F172A),
        borderRadius: BorderRadius.circular(20),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(children: [
        Positioned(
          top: -40,
          right: -40,
          child: Container(
            width: 140,
            height: 140,
            decoration:
                BoxDecoration(shape: BoxShape.circle, color: const Color(0xFF7ED957).withValues(alpha: 0.1)),
          ),
        ),
        Positioned(
          bottom: -40,
          left: -30,
          child: Container(
            width: 120,
            height: 120,
            decoration:
                BoxDecoration(shape: BoxShape.circle, color: const Color(0xFF38B6FF).withValues(alpha: 0.1)),
          ),
        ),
        Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            const Icon(LucideIcons.trendingUp, size: 15, color: Color(0xFF7ED957)),
            const SizedBox(width: 7),
            Text('Total Revenue'.tr.toUpperCase(),
                style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.1,
                    color: Colors.white.withValues(alpha: 0.5))),
          ]),
          const SizedBox(height: 10),
          Text('PKR ${_money(_stat('totalEarnings'))}',
              style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: Colors.white, height: 1)),
          const SizedBox(height: 6),
          Text('From completed appointments'.tr,
              style: TextStyle(fontSize: 11.5, color: Colors.white.withValues(alpha: 0.4))),
        ]),
      ]),
    );
  }

  // ------------------------------------------------------ today's queue

  Widget _todayQueueCard() {
    final today = _todayAppointments;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(LucideIcons.clock, size: 15, color: Color(0xFF38B6FF)),
          const SizedBox(width: 7),
          Text("Today's Queue".tr.toUpperCase(),
              style: const TextStyle(
                  fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF6B7280))),
          const Spacer(),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2.5),
            decoration: BoxDecoration(
              color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(99),
            ),
            child: Text('${today.length} apts',
                style: const TextStyle(
                    fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFF38B6FF))),
          ),
        ]),
        const SizedBox(height: 12),
        if (today.isEmpty)
          Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text('No appointments today'.tr,
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.muted)),
            ),
          )
        else
          for (var i = 0; i < today.length && i < 4; i++) ...[
            if (i > 0) const SizedBox(height: 8),
            _queueRow(today[i]),
          ],
      ]),
    );
  }

  Widget _queueRow(DoctorAppointment a) {
    final (_, fg, dot) = _statusStyle(a.status);
    final time = a.appointment.timeSlot.isEmpty ? 'Time TBD'.tr : a.appointment.displayTime;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(color: dot, shape: BoxShape.circle),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(a.patientName,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: Color(0xFF334155))),
            const SizedBox(height: 1),
            Text(time, style: const TextStyle(fontSize: 10, color: PortalColors.muted)),
          ]),
        ),
        const SizedBox(width: 8),
        Text(a.status.toUpperCase(),
            style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 0.6, color: fg)),
      ]),
    );
  }

  // ----------------------------------------------------- quick actions

  Widget _quickActions() {
    Widget action(IconData icon, Color color, String label, String desc, VoidCallback onTap) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: PortalCard(
            onTap: onTap,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Row(children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(12)),
                child: Icon(icon, size: 20, color: color),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(label.tr,
                      style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                  Text(desc.tr,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 11.5, color: PortalColors.muted)),
                ]),
              ),
              Icon(LucideIcons.chevronRight, size: 17, color: color),
            ]),
          ),
        );

    return Column(children: [
      action(LucideIcons.sparkles, const Color(0xFF7ED957), 'Walk-in Desk',
          'Register new patient & book slot', widget.onOpenWalkIn),
      action(LucideIcons.layoutGrid, const Color(0xFF38B6FF), 'Fixed Slots',
          'Book existing patients into schedule', widget.onOpenSlots),
      action(LucideIcons.calendar, const Color(0xFF8B5CF6), 'Appointments',
          "Manage today's clinic queue", widget.onOpenAppointments),
    ]);
  }
}
