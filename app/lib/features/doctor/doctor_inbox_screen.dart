import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../core/realtime/realtime.dart';
import '../../core/utils/app_dates.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import 'widgets/doctor_page.dart';

/// Intelligent Inbox — one prioritized feed for the doctor: unread chats,
/// unanswered questions, pending appointments and pending record-access
/// requests, plus the status of the access requests this doctor sent.
class DoctorInboxScreen extends ConsumerStatefulWidget {
  const DoctorInboxScreen({super.key});

  @override
  ConsumerState<DoctorInboxScreen> createState() => _DoctorInboxScreenState();
}

class _DoctorInboxScreenState extends ConsumerState<DoctorInboxScreen> {
  static const _blue = Color(0xFF38B6FF);

  static const _kinds = [
    ('all', 'All', LucideIcons.inbox),
    ('chat', 'Chats', LucideIcons.messageSquare),
    ('question', 'Questions', LucideIcons.circleHelp),
    ('appointment', 'Appointments', LucideIcons.calendar),
    ('access', 'Record Access', LucideIcons.shieldCheck),
  ];

  List<InboxItem> _items = const [];
  List<DoctorAccessRequest> _requests = const [];
  InboxCounts _counts =
      const InboxCounts(chats: 0, questions: 0, appointments: 0, access: 0, total: 0);
  bool _loading = true;
  String? _error;
  String _filter = 'all';
  Timer? _debounce;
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
            ?.on({'chat:message', 'chat:threadUpdated', 'queue:updated', 'board:answer'})
            .listen((_) {
          // Soft refresh, debounced so a burst of events is one reload.
          _debounce?.cancel();
          _debounce = Timer(const Duration(milliseconds: 800), () {
            if (mounted) _load(quiet: true);
          });
        });
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    _debounce?.cancel();
    super.dispose();
  }

  Future<void> _load({bool quiet = false}) async {
    if (!quiet) {
      setState(() {
        _loading = _items.isEmpty;
        _error = null;
      });
    }
    try {
      final results = await Future.wait([
        _repo.fetchInbox(),
        _repo.fetchDoctorAccessRequests(),
      ]);
      if (!mounted) return;
      final (items, counts) = results[0] as (List<InboxItem>, InboxCounts);
      setState(() {
        _items = items;
        _counts = counts;
        _requests = results[1] as List<DoctorAccessRequest>;
        _loading = false;
        _error = null;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        if (!quiet) _error = e is ApiException ? e.message : e.toString();
        _loading = false;
      });
      if (quiet) portalToast(context, e.toString(), error: true);
    }
  }

  // ---------------------------------------------------------------- view

  List<InboxItem> get _visible =>
      _filter == 'all' ? _items : _items.where((i) => i.kind == _filter).toList();

  bool get _showAccessPanel => _filter == 'all' || _filter == 'access';

  List<DoctorAccessRequest> get _pendingRequests =>
      _requests.where((r) => r.status == 'pending').toList();

  List<DoctorAccessRequest> get _otherRequests =>
      _requests.where((r) => r.status != 'pending').toList();

  int _chipCount(String key) =>
      key == 'all' ? _counts.total : switch (key) {
            'chat' => _counts.chats,
            'question' => _counts.questions,
            'appointment' => _counts.appointments,
            _ => _counts.access,
          };

  void _open(InboxItem item) {
    if (item.kind == 'access') {
      // The row lands on the inbox itself — show the access panel.
      setState(() => _filter = 'access');
      return;
    }
    context.go(item.route);
  }

  static String _timeAgo(DateTime? date) {
    if (date == null) return '';
    final diff = DateTime.now().difference(date);
    final mins = diff.inMinutes;
    if (mins < 1) return 'Just now'.tr;
    if (mins < 60) return '{n}m ago'.trf({'n': '$mins'});
    final hours = mins ~/ 60;
    if (hours < 24) return '{n}h ago'.trf({'n': '$hours'});
    final days = hours ~/ 24;
    if (days < 7) return '{n}d ago'.trf({'n': '$days'});
    return fmtDayMonth(date);
  }

  (IconData icon, Color fg, Color bg, Color border) _kindMeta(String kind) => switch (kind) {
        'question' => (
            LucideIcons.circleHelp,
            const Color(0xFFD97706),
            const Color(0xFFFFFBEB),
            const Color(0xFFFDE68A),
          ),
        'appointment' => (
            LucideIcons.calendar,
            const Color(0xFF4E9E2F),
            const Color(0x267ED957),
            const Color(0x4D7ED957),
          ),
        'access' => (
            LucideIcons.shieldCheck,
            const Color(0xFF64748B),
            const Color(0xFFF1F5F9),
            const Color(0xFFE2E8F0),
          ),
        _ => (
            LucideIcons.messageSquare,
            const Color(0xFF1A8FD4),
            const Color(0x1A38B6FF),
            const Color(0x3338B6FF),
          ),
      };

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Intelligent Inbox'.tr,
      caption: 'Everything waiting on you — prioritized'.tr,
      tab: DoctorNavTab.inbox,
      body: _error != null && _items.isEmpty
          ? PortalError(message: _error!, onRetry: _load)
          : RefreshIndicator(
              onRefresh: () => _load(quiet: true),
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                children: [
                  _hero(),
                  const SizedBox(height: 14),
                  _chips(),
                  const SizedBox(height: 14),
                  if (_loading)
                    _skeletons()
                  else if (_visible.isEmpty)
                    _inboxZero()
                  else
                    _feed(),
                  if (!_loading && _showAccessPanel && _requests.isNotEmpty) ...[
                    const SizedBox(height: 14),
                    _accessPanel(),
                  ],
                ],
              ),
            ),
    );
  }

  // ------------------------------------------------------------- header

  Widget _hero() {
    Widget stat(int value, String label) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
          ),
          child: Column(children: [
            Text('$value',
                style: const TextStyle(
                    fontSize: 18, fontWeight: FontWeight.w900, color: Colors.white, height: 1)),
            const SizedBox(height: 2),
            Text(label.toUpperCase(),
                style: TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: Colors.white.withValues(alpha: 0.7))),
          ]),
        );

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: _blue, borderRadius: BorderRadius.circular(20)),
      clipBehavior: Clip.antiAlias,
      child: Stack(children: [
        Positioned(
          top: -64,
          right: -64,
          child: Container(
            width: 180,
            height: 180,
            decoration:
                BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.1)),
          ),
        ),
        Positioned(
          bottom: -80,
          left: -40,
          child: Container(
            width: 180,
            height: 180,
            decoration:
                BoxDecoration(shape: BoxShape.circle, color: const Color(0xFF7ED957).withValues(alpha: 0.25)),
          ),
        ),
        Row(children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withValues(alpha: 0.25)),
            ),
            child: const Icon(LucideIcons.inbox, size: 24, color: Colors.white),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Wrap(
              alignment: WrapAlignment.end,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 8,
              children: [
                stat(_counts.total, 'Waiting'.tr),
                stat(_pendingRequests.length, 'Access pending'.tr),
                GestureDetector(
                  key: const Key('inbox-refresh'),
                  onTap: () => _load(quiet: true),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      color: const Color(0xFF7ED957),
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: [
                        BoxShadow(
                            color: const Color(0xFF7ED957).withValues(alpha: 0.35), blurRadius: 12),
                      ],
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(LucideIcons.refreshCw, size: 15, color: Colors.white),
                      const SizedBox(width: 6),
                      Text('Refresh'.tr,
                          style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.7,
                              color: Colors.white)),
                    ]),
                  ),
                ),
              ],
            ),
          ),
        ]),
      ]),
    );
  }

  // -------------------------------------------------------------- chips

  Widget _chips() {
    return SizedBox(
      height: 42,
      child: ListView(scrollDirection: Axis.horizontal, children: [
        for (final (key, label, icon) in _kinds)
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: _chip(key, label, icon),
          ),
      ]),
    );
  }

  Widget _chip(String key, String label, IconData icon) {
    final active = _filter == key;
    final n = _chipCount(key);
    return GestureDetector(
      onTap: () => setState(() => _filter = key),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: active ? PortalColors.ink : Colors.white,
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: active ? PortalColors.ink : const Color(0xFFE2E8F0)),
          boxShadow: active
              ? [BoxShadow(color: PortalColors.ink.withValues(alpha: 0.25), blurRadius: 8)]
              : null,
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 14, color: active ? Colors.white : const Color(0xFF64748B)),
          const SizedBox(width: 6),
          Text(label.tr.toUpperCase(),
              style: TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.7,
                  color: active ? Colors.white : const Color(0xFF64748B))),
          const SizedBox(width: 7),
          Container(
            constraints: const BoxConstraints(minWidth: 17),
            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
            decoration: BoxDecoration(
              color: active
                  ? Colors.white.withValues(alpha: 0.2)
                  : n > 0
                      ? const Color(0x1A38B6FF)
                      : const Color(0xFFF1F5F9),
              borderRadius: BorderRadius.circular(99),
            ),
            child: Text('$n',
                textAlign: TextAlign.center,
                style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    color: active
                        ? Colors.white
                        : n > 0
                            ? const Color(0xFF1A8FD4)
                            : const Color(0xFF94A3B8))),
          ),
        ]),
      ),
    );
  }

  // --------------------------------------------------------------- feed

  Widget _skeletons() => Column(children: [
        for (var i = 0; i < 4; i++) ...[
          Container(
            height: 80,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: PortalColors.line),
            ),
          ),
          const SizedBox(height: 12),
        ],
      ]);

  Widget _inboxZero() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 40),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0x807ED957), style: BorderStyle.solid),
      ),
      child: Column(children: [
        Container(
          width: 56,
          height: 56,
          decoration:
              BoxDecoration(color: const Color(0x267ED957), borderRadius: BorderRadius.circular(16)),
          child: const Icon(LucideIcons.checkCircle2, size: 26, color: Color(0xFF4E9E2F)),
        ),
        const SizedBox(height: 14),
        Text('Inbox zero'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF334155))),
        const SizedBox(height: 7),
        Text(
          'No unread chats, unanswered questions or pending requests right now.'.tr,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8), height: 1.45),
        ),
      ]),
    );
  }

  Widget _feed() {
    final visible = _visible;
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(children: [
        for (var i = 0; i < visible.length; i++) ...[
          if (i > 0) const Divider(height: 1, thickness: 1, color: Color(0xFFF8FAFC)),
          _feedRow(visible[i]),
        ],
      ]),
    );
  }

  Widget _feedRow(InboxItem item) {
    final (icon, fg, bg, border) = _kindMeta(item.kind);
    final kindLabel = item.kind.isEmpty
        ? ''
        : '${item.kind[0].toUpperCase()}${item.kind.substring(1)}';

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => _open(item),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(
            width: 40,
            height: 40,
            child: Stack(children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: bg,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: border),
                ),
                child: Icon(icon, size: 18, color: fg),
              ),
              if (item.unread > 0)
                Positioned(
                  top: -5,
                  right: -5,
                  child: Container(
                    constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    decoration: BoxDecoration(
                      color: _blue,
                      borderRadius: BorderRadius.circular(99),
                      border: Border.all(color: Colors.white, width: 2),
                    ),
                    child: Text('${item.unread}',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                            fontSize: 9, fontWeight: FontWeight.w900, color: Colors.white, height: 1.3)),
                  ),
                ),
            ]),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Text(kindLabel.tr.toUpperCase(),
                    style: const TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1,
                        color: Color(0xFF94A3B8))),
                if (item.urgent) ...[
                  const SizedBox(width: 7),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF2F2),
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: const Color(0xFFFECACA)),
                    ),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(LucideIcons.triangleAlert, size: 9, color: Color(0xFFEF4444)),
                      const SizedBox(width: 3),
                      Text('Urgent'.tr.toUpperCase(),
                          style: const TextStyle(
                              fontSize: 8,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.8,
                              color: Color(0xFFEF4444))),
                    ]),
                  ),
                ],
                const Spacer(),
                Text(_timeAgo(item.at),
                    style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
              ]),
              const SizedBox(height: 4),
              Text(item.title,
                  style: const TextStyle(
                      fontSize: 13.5, fontWeight: FontWeight.w900, height: 1.3, color: Color(0xFF1E293B))),
              if (item.detail.isNotEmpty) ...[
                const SizedBox(height: 3),
                Text(item.detail,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                        fontSize: 12, fontWeight: FontWeight.w600, height: 1.35, color: Color(0xFF64748B))),
              ],
              if (item.mask != null) ...[
                const SizedBox(height: 5),
                Text(_maskLine(item.mask!),
                    style: const TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.9,
                        color: Color(0xFF94A3B8))),
              ],
            ]),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(
              color: const Color(0x1A38B6FF),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: const Color(0x3338B6FF)),
            ),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Text((item.action.isEmpty ? 'Open' : item.action).tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                      color: Color(0xFF1A8FD4))),
              const SizedBox(width: 4),
              const Icon(LucideIcons.chevronRight, size: 13, color: Color(0xFF1A8FD4)),
            ]),
          ),
        ]),
      ),
    );
  }

  static String _maskLine(PatientMask m) {
    final gender = switch (m.gender) {
      'male' => 'Male',
      'female' => 'Female',
      _ => 'Other',
    };
    final age = m.age == null ? '?' : '${m.age}';
    return 'Patient · ${age}y · $gender';
  }

  // ------------------------------------------------------- access panel

  Widget _accessPanel() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.all(14),
          child: Row(children: [
            const Icon(LucideIcons.shieldCheck, size: 16, color: Color(0xFF4E9E2F)),
            const SizedBox(width: 7),
            Text('My record access requests'.tr.toUpperCase(),
                style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1,
                    color: Color(0xFF475569))),
            const Spacer(),
            Flexible(
              child: Text('Patients control who sees their records'.tr,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.right,
                  style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
            ),
          ]),
        ),
        const Divider(height: 1, thickness: 1, color: Color(0xFFF8FAFC)),
        for (final req in [..._pendingRequests, ..._otherRequests.take(5)]) ...[
          _accessRow(req),
          const Divider(height: 1, thickness: 1, color: Color(0xFFF8FAFC)),
        ],
        GestureDetector(
          onTap: () => context.go('/doctor/patients'),
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            color: const Color(0xFFFAFAFA),
            child: Row(children: [
              const Icon(LucideIcons.search, size: 13, color: Color(0xFF1A8FD4)),
              const SizedBox(width: 6),
              Text('Open patient records'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.9,
                      color: Color(0xFF1A8FD4))),
            ]),
          ),
        ),
      ]),
    );
  }

  Widget _accessRow(DoctorAccessRequest req) {
    final (fg, bg, border) = switch (req.status) {
      'pending' => (const Color(0xFFB45309), const Color(0xFFFFFBE8), const Color(0xFFFDE68A)),
      'approved' => (const Color(0xFF047857), const Color(0xFFD1FAE5), const Color(0xFFA7F3D0)),
      'denied' => (const Color(0xFFDC2626), const Color(0xFFFEF2F2), const Color(0xFFFECACA)),
      _ => (const Color(0xFF64748B), const Color(0xFFF1F5F9), const Color(0xFFE2E8F0)),
    };
    final name = req.patientName.isEmpty ? 'Patient' : req.patientName;

    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      child: Row(children: [
        Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: const Color(0x267ED957),
            shape: BoxShape.circle,
            border: Border.all(color: const Color(0x4D7ED957)),
          ),
          child: Text(name[0].toUpperCase(),
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFF4E9E2F))),
        ),
        const SizedBox(width: 11),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: Color(0xFF1E293B))),
            const SizedBox(height: 2),
            Text(
              '${req.wantsAll ? 'All records'.tr : req.scopes.map((s) => s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}').join(', ')} · ${_timeAgo(req.shownAt)}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
            ),
          ]),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(99),
            border: Border.all(color: border),
          ),
          child: Text(req.status.toUpperCase(),
              style: TextStyle(fontSize: 8.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: fg)),
        ),
      ]),
    );
  }
}
