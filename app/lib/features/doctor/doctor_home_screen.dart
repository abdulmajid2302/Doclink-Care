import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import '../../core/realtime/realtime.dart';
import '../../shared/widgets/portal_ui.dart';
import '../clinic/data/clinic_models.dart';
import '../clinic/data/clinic_repository.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/appointment_actions.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// Doctor home — the day at a glance: duty switch, live queue, requests
/// waiting for a decision, today's schedule, inbox and practice numbers.
class DoctorHomeScreen extends ConsumerStatefulWidget {
  const DoctorHomeScreen({super.key});

  @override
  ConsumerState<DoctorHomeScreen> createState() => _DoctorHomeScreenState();
}

class _DoctorHomeScreenState extends ConsumerState<DoctorHomeScreen> {
  DoctorSelf? _self;
  DoctorStats? _stats;
  List<DoctorAppointment> _appointments = const [];
  QueueSnapshot? _queue;
  int _unreadChats = 0;
  int _openQuestions = 0;

  bool _loading = true;
  String? _error;
  bool _savingDuty = false;
  final Set<String> _busy = {};
  StreamSubscription<RealtimeEvent>? _sub;

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client
            ?.on({'queue:updated', 'chat:message', 'chat:threadUpdated'})
            .listen((_) => _loadSide());
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _stats == null;
      _error = null;
    });
    try {
      final results = await Future.wait([
        _repo.fetchProfile(),
        _repo.fetchStats(),
        _repo.fetchAppointments(),
      ]);
      if (!mounted) return;
      setState(() {
        _self = results[0] as DoctorSelf;
        _stats = results[1] as DoctorStats;
        _appointments = results[2] as List<DoctorAppointment>;
        _loading = false;
      });
      _loadSide();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    }
  }

  /// Queue and inbox numbers. A failure here only hides that card.
  Future<void> _loadSide() async {
    try {
      final q = await ref.read(clinicRepositoryProvider).fetchQueue();
      if (mounted) setState(() => _queue = q);
    } on ApiException catch (_) {}
    try {
      final threads = await _repo.fetchThreads();
      final questions = await _repo.fetchOpenQuestions();
      if (!mounted) return;
      setState(() {
        _unreadChats = threads.fold(0, (s, t) => s + t.unreadCount);
        _openQuestions = questions.length;
      });
    } on ApiException catch (_) {}
  }

  Future<void> _toggleDuty(bool on) async {
    setState(() => _savingDuty = true);
    try {
      final now = await _repo.setEmergencyAvailable(on);
      if (!mounted) return;
      setState(() {
        _self = _self == null
            ? null
            : DoctorSelf(
                id: _self!.id,
                name: _self!.name,
                specialization: _self!.specialization,
                profileImage: _self!.profileImage,
                emergencyAvailableNow: now,
                raw: _self!.raw,
              );
      });
      portalToast(context, now ? 'You are now available for emergency bookings.' : 'Emergency availability turned off.');
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _savingDuty = false);
    }
  }

  Future<void> _act(DoctorAppointment a, AppointmentAction action) async {
    setState(() => _busy.add(a.id));
    final message = await runAppointmentAction(context, ref, a, action);
    if (!mounted) return;
    setState(() => _busy.remove(a.id));
    if (message != null) {
      portalToast(context, message);
      _load();
    }
  }

  String get _greeting {
    final h = DateTime.now().hour;
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening'.tr;
  }

  @override
  Widget build(BuildContext context) {
    final name = _self?.displayName ??
        (ref.watch(sessionProvider).user['name']?.toString().isNotEmpty == true
            ? 'Dr. ${ref.watch(sessionProvider).user['name'].toString().replaceFirst(RegExp(r'^(dr\.?\s*)+', caseSensitive: false), '')}'
            : 'Doctor');
    return DoctorPage(
      title: 'Dashboard'.tr,
      caption: _todayLabel(),
      tab: DoctorNavTab.home,
      actions: [
        IconButton(
          tooltip: 'Refresh'.tr,
          icon: const Icon(LucideIcons.refreshCw, size: 18, color: PortalColors.body),
          onPressed: _load,
        ),
      ],
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null && _stats == null
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                    children: [
                      _heroCard(name),
                      const SizedBox(height: 14),
                      _queueCard(),
                      const SizedBox(height: 14),
                      _statsGrid(),
                      const SizedBox(height: 20),
                      _pendingSection(),
                      _todaySection(),
                      _inboxCard(),
                      const SizedBox(height: 20),
                      _analytics(),
                    ],
                  ),
                ),
    );
  }

  static String _todayLabel() {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    final n = DateTime.now();
    return '${days[n.weekday - 1]}, ${n.day} ${months[n.month - 1]}';
  }

  Widget _heroCard(String name) {
    final on = _self?.emergencyAvailableNow ?? false;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(26),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(_greeting.tr.toUpperCase(),
              style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1.5, color: PortalColors.green)),
          const SizedBox(height: 4),
          Text(name.tr,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: Colors.white, letterSpacing: -0.4)),
          if ((_self?.specialization ?? '').isNotEmpty)
            Text(_self!.specialization,
                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8))),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.fromLTRB(14, 6, 6, 6),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.07),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              children: [
                Icon(LucideIcons.siren, size: 18, color: on ? PortalColors.red : const Color(0xFF94A3B8)),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(on ? 'On emergency duty' : 'Emergency duty off'.tr,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: Colors.white)),
                      Text(on ? 'Patients can book you urgently now.' : 'Turn on to accept urgent bookings.'.tr,
                          style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8))),
                    ],
                  ),
                ),
                _savingDuty
                    ? const Padding(
                        padding: EdgeInsets.all(12),
                        child: SizedBox(
                            width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)),
                      )
                    : Switch(
                        key: const Key('duty-switch'),
                        value: on,
                        activeThumbColor: Colors.white,
                        activeTrackColor: PortalColors.red,
                        onChanged: _self == null ? null : _toggleDuty,
                      ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _queueCard() {
    final q = _queue;
    return PortalCard(
      onTap: () => context.go('/doctor/queue'),
      child: Row(
        children: [
          Container(
            width: 58,
            height: 58,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: PortalColors.green.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(18),
            ),
            child: q?.nowServingToken == null
                ? const Icon(LucideIcons.listOrdered, color: Color(0xFF4D7C0F))
                : Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text('NOW'.tr, style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, color: Color(0xFF4D7C0F))),
                      Text('#${q!.nowServingToken}',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF365314))),
                    ],
                  ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Live Queue'.tr, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                const SizedBox(height: 2),
                Text(
                  q == null
                      ? 'Open to see who is waiting today'
                      : q.waiting == 0 && q.inConsultation == 0
                          ? (q.notArrived > 0 ? '{n} booked, not arrived yet'.trf({'n': q.notArrived}) : 'Nobody waiting right now'.tr)
                          : '${'{n} waiting · {m} seen'.trf({'n': q.waiting, 'm': q.done})}'
                              '${q.estimatedClearMinutes > 0 ? ' · ${'~{n} min left'.trf({'n': q.estimatedClearMinutes})}' : ''}',
                  style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: PortalColors.body),
                ),
              ],
            ),
          ),
          const Icon(LucideIcons.chevronRight, size: 18, color: PortalColors.muted),
        ],
      ),
    );
  }

  Widget _statsGrid() {
    final s = _stats!;
    final today = _appointments.where((a) => a.isToday && a.status == 'Confirmed').length;
    final tiles = [
      PortalStat(
          icon: LucideIcons.hourglass,
          value: '${s.pending}',
          label: 'Pending requests'.tr,
          color: PortalColors.amber,
          onTap: () => context.go('/doctor/appointments?status=pending')),
      PortalStat(
          icon: LucideIcons.calendarClock,
          value: '$today',
          label: 'Confirmed today'.tr,
          color: PortalColors.blue,
          onTap: () => context.go('/doctor/appointments?status=confirmed')),
      PortalStat(
          icon: LucideIcons.circleCheck,
          value: '${s.completed}',
          label: 'Completed'.tr,
          color: PortalColors.emerald,
          onTap: () => context.go('/doctor/appointments?status=completed')),
      PortalStat(
          icon: LucideIcons.users,
          value: '${s.patients}',
          label: 'Patients'.tr,
          color: PortalColors.violet,
          onTap: () => context.push('/doctor/patients')),
    ];
    return Column(
      children: [
        Row(children: [Expanded(child: tiles[0]), const SizedBox(width: 10), Expanded(child: tiles[1])]),
        const SizedBox(height: 10),
        Row(children: [Expanded(child: tiles[2]), const SizedBox(width: 10), Expanded(child: tiles[3])]),
        const SizedBox(height: 10),
        PortalCard(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          child: Row(
            children: [
              const Icon(LucideIcons.wallet, size: 18, color: PortalColors.emerald),
              const SizedBox(width: 10),
              Expanded(
                child: Text('Earnings from completed visits'.tr,
                    style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
              ),
              Text(formatRupees(s.earnings),
                  style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: PortalColors.ink)),
            ],
          ),
        ),
      ],
    );
  }

  Widget _pendingSection() {
    final pending = _appointments.where((a) => a.status == 'Pending').toList();
    if (pending.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          PortalLabel(
            'Waiting for your decision ({n})'.trf({'n': pending.length}),
            trailing: pending.length > 3
                ? GestureDetector(
                    onTap: () => context.go('/doctor/appointments?status=pending'),
                    child: Text('VIEW ALL'.tr,
                        style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: PortalColors.blue)),
                  )
                : null,
          ),
          for (final a in pending.take(3))
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: AppointmentCard(
                appointment: a,
                busy: _busy.contains(a.id),
                onAction: (action) => _act(a, action),
              ),
            ),
        ],
      ),
    );
  }

  Widget _todaySection() {
    final today = _appointments.where((a) => a.isToday && a.status == 'Confirmed').toList()
      ..sort((a, b) => minutesOfDay(a.appointment.timeSlot).compareTo(minutesOfDay(b.appointment.timeSlot)));
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          PortalLabel("Today's schedule ({n})".trf({'n': today.length})),
          if (today.isEmpty)
            PortalCard(
              child: PortalNotice(
                icon: LucideIcons.calendar,
                title: 'No confirmed visits today'.tr,
                message: 'Confirmed appointments for today appear here in time order.'.tr,
                compact: true,
              ),
            )
          else
            PortalCard(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Column(
                children: [
                  for (var i = 0; i < today.length; i++) ...[
                    if (i > 0) const Divider(height: 1, indent: 16, endIndent: 16, color: PortalColors.line),
                    _scheduleRow(today[i]),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _scheduleRow(DoctorAppointment a) {
    return ListTile(
      dense: true,
      onTap: () => showAppointmentDetails(context, ref, a, onChanged: _load),
      leading: Container(
        width: 62,
        padding: const EdgeInsets.symmetric(vertical: 6),
        alignment: Alignment.center,
        decoration: BoxDecoration(color: PortalColors.line, borderRadius: BorderRadius.circular(10)),
        child: Text(a.appointment.displayTime.isEmpty ? '—' : a.appointment.displayTime,
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: PortalColors.ink)),
      ),
      title: Text(a.patientName.tr,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: PortalColors.ink)),
      subtitle: Text(
        [
          if (a.appointment.isUrgent) 'Urgent',
          if (a.appointment.bookedAtClinic) 'Clinic booking',
          if (a.appointment.clinicName.isNotEmpty) a.appointment.clinicName,
        ].join(' · '),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(
          fontSize: 11.5,
          color: a.appointment.isUrgent ? PortalColors.red : PortalColors.body,
          fontWeight: FontWeight.w600,
        ),
      ),
      trailing: const Icon(LucideIcons.chevronRight, size: 16, color: PortalColors.muted),
    );
  }

  Widget _inboxCard() {
    Widget item(IconData icon, String label, int count, Color color, String tab) => Expanded(
          child: PortalCard(
            onTap: () => context.go('/doctor/inbox?tab=$tab'),
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Icon(icon, size: 18, color: color),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(label.tr,
                      maxLines: 2,
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: PortalColors.ink)),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: count > 0 ? color : PortalColors.line,
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text('$count',
                      style: TextStyle(
                          fontSize: 11, fontWeight: FontWeight.w900, color: count > 0 ? Colors.white : PortalColors.muted)),
                ),
              ],
            ),
          ),
        );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PortalLabel('Inbox'.tr),
        Row(children: [
          item(LucideIcons.messageCircle, 'Unread chat messages'.tr, _unreadChats, PortalColors.blue, 'chats'.tr),
          const SizedBox(width: 10),
          item(LucideIcons.circleHelp, 'Open patient questions'.tr, _openQuestions, PortalColors.violet, 'questions'.tr),
        ]),
      ],
    );
  }

  Widget _analytics() {
    final s = _stats!;
    final maxVisits = s.monthly.fold<int>(0, (m, p) => p.visits > m ? p.visits : m);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PortalLabel('Completed visits · last 6 months'.tr),
        PortalCard(
          child: Column(
            children: [
              SizedBox(
                height: 130,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    for (final p in s.monthly)
                      Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 5),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              Text('${p.visits}',
                                  style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: PortalColors.body)),
                              const SizedBox(height: 4),
                              Container(
                                height: maxVisits == 0 ? 4 : 4 + 86 * p.visits / maxVisits,
                                decoration: BoxDecoration(
                                  gradient: const LinearGradient(
                                    colors: [PortalColors.blue, PortalColors.green],
                                    begin: Alignment.bottomCenter,
                                    end: Alignment.topCenter,
                                  ),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(p.month.tr,
                                  style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: PortalColors.muted)),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              if (s.popularSlots.isNotEmpty) ...[
                const SizedBox(height: 14),
                const Divider(height: 1, color: PortalColors.line),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Text('Busiest times'.tr,
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: PortalColors.body)),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          for (final (slot, count) in s.popularSlots.take(3))
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(color: PortalColors.line, borderRadius: BorderRadius.circular(8)),
                              child: Text('$slot · $count',
                                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: PortalColors.ink)),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}
