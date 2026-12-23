import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/realtime/realtime.dart';
import '../../core/utils/app_dates.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';

/// Emergency Response Network — doctor-to-doctor consultations over
/// anonymized cases: browse & bid, post a case, run the masked call and
/// document the outcome.
class DoctorEmergencyScreen extends ConsumerStatefulWidget {
  const DoctorEmergencyScreen({super.key});

  @override
  ConsumerState<DoctorEmergencyScreen> createState() => _DoctorEmergencyScreenState();
}

class _DoctorEmergencyScreenState extends ConsumerState<DoctorEmergencyScreen> {
  String _tab = 'browse';
  bool _loading = true;

  List<EmergencyCase> _openCases = const [];
  List<EmergencyCase> _myCases = const [];
  List<MyEmergencyBid> _myBids = const [];
  List<EmergencyCase> _assigned = const [];
  List<EmergencyCase> _resolutions = const [];

  // Inline bid form on an open case.
  String? _bidPanelCaseId;
  final _bidFee = TextEditingController();
  final _bidMessage = TextEditingController();
  bool _bidding = false;

  // The masked call in progress (case id → running).
  String? _callCaseId;
  final _callNotes = TextEditingController();
  bool _callEnding = false;

  StreamSubscription<RealtimeEvent>? _sub;

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _loadAll();
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client?.on(const {
          'emergency:caseOpened',
          'emergency:bidAdded',
          'emergency:bidAccepted',
          'emergency:caseResolved',
          'emergency:caseCancelled',
        }).listen(_onRealtime);
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    _bidFee.dispose();
    _bidMessage.dispose();
    _callNotes.dispose();
    super.dispose();
  }

  void _onRealtime(RealtimeEvent event) {
    if (!mounted) return;
    switch (event.name) {
      case 'emergency:caseOpened':
        portalToast(context, 'A new emergency case was just posted.'.tr);
        _loadOpen();
      case 'emergency:bidAdded':
        portalToast(context, 'A specialist placed a bid on your case.'.tr);
      case 'emergency:bidAccepted':
        portalToast(context, 'Your bid was accepted!'.tr);
      case 'emergency:caseResolved':
        portalToast(context, 'Your case outcome was documented.'.tr);
      case 'emergency:caseCancelled':
        portalToast(context, 'A case you were assigned to was cancelled.'.tr, error: true);
    }
  }

  Future<void> _loadOpen() async {
    try {
      final list = await _repo.fetchOpenEmergencyCases();
      if (mounted) setState(() => _openCases = list);
    } catch (e) {
      if (mounted) portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _loadMy() async {
    try {
      final results = await Future.wait([
        _repo.fetchMyEmergencyCases(),
        _repo.fetchMyEmergencyBids(),
        _repo.fetchMyAssignedCases(),
        _repo.fetchMyResolutions(),
      ]);
      if (!mounted) return;
      setState(() {
        _myCases = results[0] as List<EmergencyCase>;
        _myBids = results[1] as List<MyEmergencyBid>;
        _assigned = results[2] as List<EmergencyCase>;
        _resolutions = results[3] as List<EmergencyCase>;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _loadAll() async {
    setState(() => _loading = true);
    await Future.wait([_loadOpen(), _loadMy()]);
  }

  // ---------------------------------------------------------- actions

  Future<void> _submitBid(String caseId) async {
    final raw = _bidFee.text.trim();
    final fee = raw.isEmpty ? 0.0 : double.tryParse(raw);
    if (fee == null || fee < 0) {
      portalToast(context, 'Enter a valid fee.'.tr, error: true);
      return;
    }
    setState(() => _bidding = true);
    try {
      final message = await _repo.placeEmergencyBid(
        caseId,
        fee: fee == fee.roundToDouble() ? fee.toInt() : fee,
        message: _bidMessage.text,
      );
      if (!mounted) return;
      portalToast(context, message);
      setState(() {
        _bidPanelCaseId = null;
        _bidFee.clear();
        _bidMessage.clear();
        _bidding = false;
      });
      await Future.wait([_loadOpen(), _loadMy()]);
    } catch (e) {
      if (!mounted) return;
      setState(() => _bidding = false);
      portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _cancelCase(String caseId) async {
    try {
      final message = await _repo.cancelEmergencyCase(caseId);
      if (!mounted) return;
      portalToast(context, message);
      await Future.wait([_loadOpen(), _loadMy()]);
    } catch (e) {
      if (mounted) portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _startCall(String caseId) async {
    try {
      await _repo.startEmergencyCall(caseId);
      if (!mounted) return;
      setState(() {
        _callCaseId = caseId;
        _callNotes.clear();
      });
      portalToast(context, 'Call started. Document when you finish.'.tr);
    } catch (e) {
      if (mounted) portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _endCall(String caseId) async {
    setState(() => _callEnding = true);
    try {
      final message = await _repo.endEmergencyCall(caseId, notes: _callNotes.text);
      if (!mounted) return;
      setState(() {
        _callCaseId = null;
        _callEnding = false;
      });
      portalToast(context, message);
      await Future.wait([_loadOpen(), _loadMy()]);
    } catch (e) {
      if (!mounted) return;
      setState(() => _callEnding = false);
      portalToast(context, e.toString(), error: true);
    }
  }

  Future<void> _openPostSheet() async {
    final posted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _PostCaseSheet(),
    );
    if (posted == true) await Future.wait([_loadOpen(), _loadMy()]);
  }

  Future<void> _openBidsSheet(String caseId) async {
    final changed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _BidsSheet(caseId: caseId),
    );
    if (changed == true) await Future.wait([_loadOpen(), _loadMy()]);
  }

  Future<void> _openOutcomeSheet(String caseId) async {
    final done = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _OutcomeSheet(caseId: caseId),
    );
    if (done == true) await Future.wait([_loadOpen(), _loadMy()]);
  }

  // ------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Emergency Response Network'.tr,
      caption: 'Doctor-to-doctor consultations · patients fully anonymized'.tr,
      backTo: '/doctor/more',
      body: RefreshIndicator(
        onRefresh: _loadAll,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            _heading(),
            const SizedBox(height: 14),
            _tabs(),
            const SizedBox(height: 14),
            _content(),
          ],
        ),
      ),
    );
  }

  Widget _heading() {
    return Row(children: [
      Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          color: const Color(0x2638B6FF),
          borderRadius: BorderRadius.circular(14),
        ),
        child: const Icon(LucideIcons.lifeBuoy, size: 22, color: Color(0xFF38B6FF)),
      ),
      const Spacer(),
      SizedBox(
        height: 44,
        child: FilledButton(
          key: const Key('emergency-post'),
          style: FilledButton.styleFrom(
            backgroundColor: const Color(0xFF38B6FF),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            padding: const EdgeInsets.symmetric(horizontal: 16),
          ),
          onPressed: _openPostSheet,
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            const Icon(LucideIcons.plus, size: 18, color: Colors.white),
            const SizedBox(width: 7),
            Text('Post Emergency Case'.tr,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 0.6)),
          ]),
        ),
      ),
    ]);
  }

  Widget _tabs() {
    const tabs = [
      ('browse', 'Browse Cases'),
      ('my', 'My Cases'),
      ('mybids', 'My Bids'),
      ('assigned', 'Assigned to Me'),
      ('resolved', 'Resolutions'),
    ];
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(16)),
      child: Row(children: [
        for (final (key, label) in tabs)
          Expanded(
            child: GestureDetector(
              onTap: () => setState(() => _tab = key),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
                decoration: BoxDecoration(
                  color: _tab == key ? Colors.white : Colors.transparent,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: _tab == key
                      ? const [BoxShadow(color: Color(0xFFF1F5F9), blurRadius: 6, offset: Offset(0, 2))]
                      : null,
                ),
                child: Text(
                  label.tr,
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.5,
                    color: _tab == key ? const Color(0xFF38B6FF) : const Color(0xFF64748B),
                  ),
                ),
              ),
            ),
          ),
      ]),
    );
  }

  Widget _content() {
    if (_loading) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 60),
        child: Center(child: CircularProgressIndicator(color: Color(0xFF38B6FF))),
      );
    }
    return switch (_tab) {
      'my' => _grid(_myCases.isEmpty
          ? [
              _empty(
                LucideIcons.fileText,
                "You haven't posted any cases.".tr,
                'Rural GPs can post anonymized urgent cases for specialist bids.'.tr,
              )
            ]
          : [for (final c in _myCases) _caseCard(c, role: 'my')]),
      'mybids' => _grid(_myBids.isEmpty
          ? [
              _empty(LucideIcons.gavel, 'No bids placed yet.'.tr,
                  'Browse open cases and place a bid to help a GP.'.tr)
            ]
          : [for (final entry in _myBids) _myBidCard(entry)]),
      'assigned' => _grid(_assigned.isEmpty
          ? [
              _empty(
                LucideIcons.activity,
                'No active assignments.'.tr,
                'When a GP accepts your bid, the case shows up here for the masked call + outcome.'.tr,
              )
            ]
          : [for (final c in _assigned) _caseCard(c, role: 'assigned')]),
      'resolved' => _grid(_resolutions.isEmpty
          ? [
              _empty(LucideIcons.checkCircle2, 'No resolutions yet.'.tr,
                  'Documented outcomes build your professional record.'.tr)
            ]
          : [for (final c in _resolutions) _resolutionCard(c)]),
      _ => _grid(_openCases.isEmpty
          ? [
              _empty(
                LucideIcons.lifeBuoy,
                'No open cases right now.'.tr,
                'New urgent cases from GPs will appear here in real time.'.tr,
              )
            ]
          : [for (final c in _openCases) _caseCard(c, role: 'browse')]),
    };
  }

  Widget _grid(List<Widget> children) {
    return LayoutBuilder(builder: (context, constraints) {
      final width = constraints.maxWidth;
      final cols = width >= 1100 ? 3 : width >= 720 ? 2 : 1;
      const spacing = 14.0;
      final itemWidth = cols == 1 ? width : (width - spacing * (cols - 1)) / cols;
      return Wrap(
        spacing: spacing,
        runSpacing: spacing,
        children: [for (final child in children) SizedBox(width: itemWidth, child: child)],
      );
    });
  }

  Widget _empty(IconData icon, String text, String sub) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 44),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(children: [
        Icon(icon, size: 40, color: const Color(0xFFCBD5E1)),
        const SizedBox(height: 14),
        Text(text,
            textAlign: TextAlign.center,
            style: const TextStyle(
                fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF64748B))),
        const SizedBox(height: 6),
        Text(sub,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8), height: 1.4)),
      ]),
    );
  }

  // -------------------------------------------------------- case cards

  (Color fg, Color bg, Color border) _urgencyColors(String urgency) => switch (urgency) {
        'critical' => (const Color(0xFFEF4444), const Color(0x1AEF4444), const Color(0x4DEF4444)),
        'high' => (const Color(0xFFF97316), const Color(0x1AF97316), const Color(0x4DF97316)),
        'low' => (const Color(0xFF059669), const Color(0x1A059669), const Color(0x4D059669)),
        _ => (const Color(0xFFD97706), const Color(0x1AF59E0B), const Color(0x4DF59E0B)),
      };

  String _statusLabel(String status) => switch (status) {
        'active' => 'Open',
        'assigned' => 'Assigned',
        'resolved' => 'Resolved',
        'cancelled' => 'Cancelled',
        _ => status,
      };

  Widget _pill(String label, {required Color fg, required Color bg, required Color border, IconData? icon}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(99),
        border: Border.all(color: border),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[Icon(icon, size: 10, color: fg), const SizedBox(width: 4)],
        Text(label.toUpperCase(),
            style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: fg)),
      ]),
    );
  }

  Widget _vitalsChips(EmergencyCase c) {
    final items = c.filledVitals;
    if (items.isEmpty) return const SizedBox.shrink();
    return Wrap(spacing: 6, runSpacing: 6, children: [
      for (final e in items)
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(8)),
          child: Text.rich(
            TextSpan(children: [
              TextSpan(
                text: '${e.key}: ',
                style: const TextStyle(
                    fontSize: 9.5, fontWeight: FontWeight.w800, letterSpacing: 0.5, color: Color(0xFF64748B)),
              ),
              TextSpan(
                text: e.value,
                style: const TextStyle(
                    fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.5, color: Color(0xFF0F172A)),
              ),
            ]),
          ),
        ),
    ]);
  }

  Widget _metaLine(EmergencyCase c) {
    final age = c.patientMask.age;
    return Row(children: [
      Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(color: const Color(0x1A38B6FF), borderRadius: BorderRadius.circular(9)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          const Icon(LucideIcons.userRound, size: 12, color: Color(0xFF38B6FF)),
          const SizedBox(width: 4),
          Text(age == null ? '?' : '$age yr',
              style: const TextStyle(
                  fontSize: 11.5, fontWeight: FontWeight.w900, color: Color(0xFF1A8FD4))),
        ]),
      ),
      const SizedBox(width: 8),
      Text(_capitalize(c.patientMask.gender),
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF64748B))),
    ]);
  }

  static String _capitalize(String s) =>
      s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}';

  Widget _postedBy(EmergencyCase c) {
    final poster = c.postedBy;
    final label = poster == null
        ? 'Posted by GP'.tr
        : '${'Posted by'.tr} Dr. ${poster.name}${poster.city.isEmpty ? '' : ' (${poster.city})'}';
    return Container(
      padding: const EdgeInsets.only(top: 10),
      decoration: const BoxDecoration(border: Border(top: BorderSide(color: Color(0xFFF8FAFC)))),
      child: Row(children: [
        const Icon(LucideIcons.badgeCheck, size: 13, color: Color(0xFF10B981)),
        const SizedBox(width: 5),
        Expanded(
          child: Text(label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
        ),
      ]),
    );
  }

  Widget _caseCard(EmergencyCase c, {required String role}) {
    final (ufg, ubg, uborder) = _urgencyColors(c.urgency);

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: PortalColors.line),
        boxShadow: const [BoxShadow(color: Color(0xFFF8FAFC), blurRadius: 6, offset: Offset(0, 2))],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(
            child: Wrap(spacing: 6, runSpacing: 6, crossAxisAlignment: WrapCrossAlignment.center, children: [
              _pill(c.urgency, fg: ufg, bg: ubg, border: uborder),
              _pill(
                _statusLabel(c.status),
                fg: const Color(0xFF64748B),
                bg: const Color(0xFFF1F5F9),
                border: const Color(0xFFE2E8F0),
              ),
              Row(mainAxisSize: MainAxisSize.min, children: [
                const Icon(LucideIcons.mapPin, size: 11, color: Color(0xFF94A3B8)),
                const SizedBox(width: 3),
                Text(c.region,
                    style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
              ]),
            ]),
          ),
          const SizedBox(width: 6),
          Row(mainAxisSize: MainAxisSize.min, children: [
            const Icon(LucideIcons.clock, size: 11, color: Color(0xFF94A3B8)),
            const SizedBox(width: 3),
            Text(fmtShortStamp(c.createdAt),
                style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
          ]),
        ]),
        const SizedBox(height: 10),
        _metaLine(c),
        const SizedBox(height: 8),
        Text(c.complaint,
            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, height: 1.3, color: Color(0xFF1E293B))),
        if (c.symptoms.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text(c.symptoms,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500, height: 1.4, color: Color(0xFF64748B))),
        ],
        if (c.filledVitals.isNotEmpty) ...[const SizedBox(height: 9), _vitalsChips(c)],
        if (c.priorHistory.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(
            '${'History'.tr}: ${c.priorHistory}',
            style: const TextStyle(
                fontSize: 11, fontStyle: FontStyle.italic, color: Color(0xFF94A3B8), height: 1.35),
          ),
        ],
        const SizedBox(height: 10),
        _postedBy(c),
        const SizedBox(height: 10),
        ..._cardActions(c, role: role),
      ]),
    );
  }

  List<Widget> _cardActions(EmergencyCase c, {required String role}) {
    if (role == 'browse' && c.status == 'active') {
      final panelOpen = _bidPanelCaseId == c.caseId;
      if (!panelOpen) {
        return [
          SizedBox(
            width: double.infinity,
            height: 42,
            child: FilledButton(
              key: Key('emergency-bid-${c.caseId}'),
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFFF59E0B),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              onPressed: () => setState(() {
                _bidPanelCaseId = c.caseId;
                _bidFee.clear();
                _bidMessage.clear();
              }),
              child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                const Icon(LucideIcons.gavel, size: 15, color: Colors.white),
                const SizedBox(width: 7),
                Text('Place Bid'.tr,
                    style: const TextStyle(
                        fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white)),
              ]),
            ),
          ),
        ];
      }
      return [
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFFFFFBEB),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFFDE68A)),
          ),
          child: Column(children: [
            TextField(
              controller: _bidFee,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: portalInput('Consultation fee (PKR) *'.tr),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _bidMessage,
              minLines: 2,
              maxLines: 3,
              maxLength: 2000,
              textCapitalization: TextCapitalization.sentences,
              decoration: portalInput('Short message to the GP (why you can help)'.tr),
            ),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(
                child: SizedBox(
                  height: 40,
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFFF59E0B),
                      disabledBackgroundColor: const Color(0xFFF59E0B).withValues(alpha: 0.6),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    onPressed: _bidding ? null : () => _submitBid(c.caseId),
                    child: _bidding
                        ? const SizedBox(
                            width: 15,
                            height: 15,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                            const Icon(LucideIcons.send, size: 13, color: Colors.white),
                            const SizedBox(width: 6),
                            Text('Submit Bid'.tr,
                                style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 0.7,
                                    color: Colors.white)),
                          ]),
                ),
              ),
              ),
              const SizedBox(width: 8),
              TextButton(
                onPressed: _bidding
                    ? null
                    : () => setState(() {
                          _bidPanelCaseId = null;
                          _bidFee.clear();
                          _bidMessage.clear();
                        }),
                child: Text('Cancel'.tr,
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF64748B))),
              ),
            ]),
          ]),
        ),
      ];
    }

    if (role == 'my') {
      return [
        Row(children: [
          Expanded(
            child: SizedBox(
              height: 42,
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF38B6FF),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onPressed: () => _openBidsSheet(c.caseId),
                child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  const Icon(LucideIcons.gavel, size: 14, color: Colors.white),
                  const SizedBox(width: 6),
                  Text('Bids ({n})'.trf({'n': '${c.bidsCount}'}),
                      style: const TextStyle(
                          fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.6, color: Colors.white)),
                ]),
              ),
            ),
          ),
          if (c.status == 'active') ...[
            const SizedBox(width: 8),
            SizedBox(
              height: 42,
              child: OutlinedButton(
                style: OutlinedButton.styleFrom(
                  foregroundColor: PortalColors.red,
                  side: const BorderSide(color: Color(0xFFFECACA)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                ),
                onPressed: () => _cancelCase(c.caseId),
                child: Text('Cancel'.tr,
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.6)),
              ),
            ),
          ],
        ]),
      ];
    }

    if (role == 'assigned') {
      final running = _callCaseId == c.caseId;
      final minutes = c.callMinutes;
      final showLastCall = !running && minutes != null;
      return [
        SizedBox(
          width: double.infinity,
          height: 42,
          child: FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: running ? PortalColors.red : const Color(0xFF10B981),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: _callEnding ? null : () => running ? _endCall(c.caseId) : _startCall(c.caseId),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              if (_callEnding && running)
                const SizedBox(
                    width: 15, height: 15, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              else ...[
                Icon(running ? LucideIcons.phoneOff : LucideIcons.phone, size: 14, color: Colors.white),
                const SizedBox(width: 6),
                Text(
                  (running ? 'End Call' : 'Start Call').tr,
                  style: const TextStyle(
                      fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white),
                ),
              ],
            ]),
          ),
        ),
        if (running) ...[
          const SizedBox(height: 8),
          TextField(
            controller: _callNotes,
            minLines: 2,
            maxLines: 3,
            maxLength: 2000,
            textCapitalization: TextCapitalization.sentences,
            decoration: portalInput('Call notes (advice given, referrals...)'.tr),
          ),
        ],
        if (showLastCall) ...[
          const SizedBox(height: 8),
          Row(children: [
            const Icon(LucideIcons.activity, size: 12, color: Color(0xFF94A3B8)),
            const SizedBox(width: 5),
            Expanded(
              child: Text(
                '${'Last call'.tr}: $minutes min${c.callLog['notes'] == null || c.callLog['notes'].toString().isEmpty ? '' : ' — ${c.callLog['notes']}'}',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
              ),
            ),
          ]),
        ],
        const SizedBox(height: 10),
        SizedBox(
          width: double.infinity,
          height: 42,
          child: FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFF10B981),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: () => _openOutcomeSheet(c.caseId),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              const Icon(LucideIcons.fileText, size: 14, color: Colors.white),
              const SizedBox(width: 6),
              Text('Document Outcome'.tr,
                  style: const TextStyle(
                      fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white)),
            ]),
          ),
        ),
      ];
    }

    return const [];
  }

  Widget _myBidCard(MyEmergencyBid entry) {
    final bid = entry.bid;
    final c = entry.caseInfo;
    final (sfg, sbg, sborder) = switch (bid.status) {
      'selected' => (const Color(0xFF059669), const Color(0x1A059669), const Color(0x4D059669)),
      'declined' => (const Color(0xFFEF4444), const Color(0x1AEF4444), const Color(0x4DEF4444)),
      _ => (const Color(0xFF64748B), const Color(0xFFF1F5F9), const Color(0xFFE2E8F0)),
    };

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: PortalColors.line),
        boxShadow: const [BoxShadow(color: Color(0xFFF8FAFC), blurRadius: 6, offset: Offset(0, 2))],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: const Color(0x1AF59E0B),
              borderRadius: BorderRadius.circular(99),
              border: Border.all(color: const Color(0x4DF59E0B)),
            ),
            child: Text(bid.feeLabel,
                style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: Color(0xFFD97706))),
          ),
          const Spacer(),
          _pill(bid.status, fg: sfg, bg: sbg, border: sborder),
        ]),
        const SizedBox(height: 9),
        if (c == null)
          Text('Case no longer available.'.tr,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8)))
        else ...[
          Text(c.complaint,
              style: const TextStyle(
                  fontSize: 13.5, fontWeight: FontWeight.w900, height: 1.3, color: Color(0xFF1E293B))),
          const SizedBox(height: 5),
          Row(children: [
            const Icon(LucideIcons.mapPin, size: 11, color: Color(0xFF94A3B8)),
            const SizedBox(width: 3),
            Expanded(
              child: Text(
                '${c.region} · ${c.patientMask.age == null ? '?' : '${c.patientMask.age} yr'} ${c.patientMask.gender}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
              ),
            ),
          ]),
        ],
        if (bid.message.isNotEmpty) ...[
          const SizedBox(height: 7),
          Text(bid.message,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: Color(0xFF64748B), height: 1.4)),
        ],
      ]),
    );
  }

  Widget _resolutionCard(EmergencyCase c) {
    final summary = c.outcome['summary']?.toString() ?? '';
    final followUp = c.outcome['suggestedFollowUp']?.toString() ?? '';
    final when = c.outcome['documentedAt'] ?? c.updatedAt;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xA610B981)),
        boxShadow: const [BoxShadow(color: Color(0xFFF8FAFC), blurRadius: 6, offset: Offset(0, 2))],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(LucideIcons.checkCircle2, size: 13, color: Color(0xFF059669)),
          const SizedBox(width: 5),
          Text('Resolved'.tr.toUpperCase(),
              style: const TextStyle(
                  fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF059669))),
          const Spacer(),
          Text(fmtDate(when),
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8))),
        ]),
        const SizedBox(height: 8),
        Text(c.complaint,
            style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, height: 1.3, color: Color(0xFF1E293B))),
        const SizedBox(height: 5),
        Row(children: [
          const Icon(LucideIcons.mapPin, size: 11, color: Color(0xFF94A3B8)),
          const SizedBox(width: 3),
          Expanded(
            child: Text(
              '${c.region} · ${c.patientMask.age == null ? '?' : '${c.patientMask.age} yr'} ${c.patientMask.gender}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
            ),
          ),
        ]),
        if (summary.isNotEmpty) ...[
          const SizedBox(height: 7),
          Text(summary,
              maxLines: 4,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500, height: 1.4, color: Color(0xFF475569))),
        ],
        if (followUp.isNotEmpty) ...[
          const SizedBox(height: 5),
          Text(
            '${'Follow-up'.tr}: $followUp',
            style: const TextStyle(fontSize: 11, fontStyle: FontStyle.italic, color: Color(0xFF94A3B8)),
          ),
        ],
      ]),
    );
  }
}

// ---------------------------------------------------------------- sheets

/// The shared sheet frame: a titled, scrollable modal with a footer row.
class _SheetFrame extends StatelessWidget {
  const _SheetFrame({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.child,
    required this.footer,
  });

  final IconData icon;
  final Color iconColor;
  final String title;
  final Widget child;
  final Widget footer;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.9),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 16, 8, 12),
          child: Row(children: [
            Icon(icon, size: 19, color: iconColor),
            const SizedBox(width: 9),
            Expanded(
              child: Text(title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
            ),
            IconButton(
              onPressed: () => Navigator.of(context).maybePop(),
              icon: const Icon(LucideIcons.x, size: 19, color: Color(0xFF94A3B8)),
              tooltip: 'Close'.tr,
            ),
          ]),
        ),
        const Divider(height: 1, thickness: 1, color: Color(0xFFF1F5F9)),
        Flexible(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
            child: child,
          ),
        ),
        const Divider(height: 1, thickness: 1, color: Color(0xFFF1F5F9)),
        Padding(padding: const EdgeInsets.fromLTRB(18, 12, 18, 16), child: footer),
      ]),
    );
  }
}

/// Post an anonymized emergency case (the web's Post Case modal).
class _PostCaseSheet extends ConsumerStatefulWidget {
  const _PostCaseSheet();

  @override
  ConsumerState<_PostCaseSheet> createState() => _PostCaseSheetState();
}

class _PostCaseSheetState extends ConsumerState<_PostCaseSheet> {
  static const _urgencyStyles = {
    'critical': (Color(0xFFEF4444), Color(0x1AEF4444), Color(0x4DEF4444)),
    'high': (Color(0xFFF97316), Color(0x1AF97316), Color(0x4DF97316)),
    'medium': (Color(0xFFD97706), Color(0x1AF59E0B), Color(0x4DF59E0B)),
    'low': (Color(0xFF059669), Color(0x1A059669), Color(0x4D059669)),
  };

  final _age = TextEditingController();
  final _region = TextEditingController();
  final _complaint = TextEditingController();
  final _symptoms = TextEditingController();
  final _history = TextEditingController();
  final _bp = TextEditingController();
  final _hr = TextEditingController();
  final _temp = TextEditingController();
  final _spo2 = TextEditingController();

  String _gender = 'male';
  String _urgency = 'medium';
  bool _posting = false;

  @override
  void dispose() {
    for (final c in [_age, _region, _complaint, _symptoms, _history, _bp, _hr, _temp, _spo2]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (_complaint.text.trim().isEmpty) {
      portalToast(context, 'Complaint is required.'.tr, error: true);
      return;
    }
    if (_region.text.trim().isEmpty) {
      portalToast(context, 'Region is required.'.tr, error: true);
      return;
    }
    if (_age.text.trim().isEmpty) {
      portalToast(context, 'Patient age is required (masked).'.tr, error: true);
      return;
    }
    final age = int.tryParse(_age.text.trim());
    if (age == null || age < 0 || age > 120) {
      portalToast(context, 'Patient age is required (masked).'.tr, error: true);
      return;
    }
    setState(() => _posting = true);
    try {
      final message = await ref.read(doctorRepositoryProvider).postEmergencyCase(
            age: age,
            gender: _gender,
            region: _region.text,
            urgency: _urgency,
            complaint: _complaint.text,
            symptoms: _symptoms.text,
            priorHistory: _history.text,
            vitals: {
              'bloodPressure': _bp.text,
              'heartRate': _hr.text,
              'temperature': _temp.text,
              'spo2': _spo2.text,
            },
          );
      if (!mounted) return;
      portalToast(context, message);
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _posting = false);
      portalToast(context, e.toString(), error: true);
    }
  }

  Widget _field(TextEditingController controller, String label,
      {String? hint, int minLines = 1, int maxLines = 3, int? maxLength, TextInputType? keyboardType}) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(label.tr.toUpperCase(),
          style: const TextStyle(
              fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF64748B))),
      const SizedBox(height: 5),
      TextField(
        controller: controller,
        minLines: minLines,
        maxLines: maxLines,
        maxLength: maxLength,
        keyboardType: keyboardType,
        textCapitalization: TextCapitalization.sentences,
        decoration: portalInput(hint ?? ''),
      ),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    return _SheetFrame(
      icon: LucideIcons.lifeBuoy,
      iconColor: const Color(0xFF38B6FF),
      title: 'Post Emergency Case'.tr,
      footer: Row(children: [
        TextButton(
          onPressed: _posting ? null : () => Navigator.of(context).maybePop(),
          child: Text('Cancel'.tr,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF64748B))),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: SizedBox(
            height: 44,
            child: FilledButton(
              key: const Key('emergency-post-submit'),
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF38B6FF),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              onPressed: _posting ? null : _submit,
              child: _posting
                  ? const SizedBox(
                      width: 17, height: 17, child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.white))
                  : Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                      const Icon(LucideIcons.send, size: 15, color: Colors.white),
                      const SizedBox(width: 7),
                      Text('Post Case'.tr,
                          style: const TextStyle(
                              fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white)),
                    ]),
            ),
          ),
        ),
      ]),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFFFFFBEB),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFFDE68A)),
          ),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Icon(LucideIcons.triangleAlert, size: 16, color: Color(0xFFD97706)),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                'Patient identity is never stored. Only age and gender are shared. Do not include any name, phone, or address.'.tr,
                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, height: 1.4, color: Color(0xFFB45309)),
              ),
            ),
          ]),
        ),
        const SizedBox(height: 14),
        Row(children: [
          Expanded(child: _field(_age, 'Patient Age (masked) *', keyboardType: TextInputType.number, maxLength: 3)),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Gender (masked)'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF64748B))),
              const SizedBox(height: 5),
              DropdownButtonFormField<String>(
                initialValue: _gender,
                decoration: portalInput(''),
                items: [
                  for (final g in ['male', 'female', 'other'])
                    DropdownMenuItem(
                      value: g,
                      child: Text(g.tr.toUpperCase(),
                          style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800)),
                    ),
                ],
                onChanged: (v) => setState(() => _gender = v ?? 'male'),
              ),
            ]),
          ),
        ]),
        const SizedBox(height: 12),
        _field(_region, 'Region *', hint: 'e.g. Jhelum, Punjab'),
        const SizedBox(height: 14),
        Text('Urgency'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF64748B))),
        const SizedBox(height: 6),
        Row(children: [
          for (final u in ['low', 'medium', 'high', 'critical']) ...[
            Expanded(
              child: GestureDetector(
                onTap: () => setState(() => _urgency = u),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 140),
                  padding: const EdgeInsets.symmetric(vertical: 9),
                  decoration: BoxDecoration(
                    color: _urgency == u ? _urgencyStyles[u]!.$2 : Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: _urgency == u ? _urgencyStyles[u]!.$3 : const Color(0xFFE2E8F0),
                    ),
                  ),
                  child: Text(
                    u.tr.toUpperCase(),
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.6,
                      color: _urgency == u ? _urgencyStyles[u]!.$1 : const Color(0xFF94A3B8),
                    ),
                  ),
                ),
              ),
            ),
            if (u != 'critical') const SizedBox(width: 6),
          ],
        ]),
        const SizedBox(height: 14),
        _field(_complaint, 'Complaint *', hint: 'Main reason for the urgent consultation', minLines: 2),
        const SizedBox(height: 12),
        _field(_symptoms, 'Symptoms & Findings', minLines: 3, maxLength: 5000),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: _field(_bp, 'BP', hint: 'e.g. 140/90')),
          const SizedBox(width: 8),
          Expanded(child: _field(_hr, 'HR', hint: 'e.g. 110 bpm')),
        ]),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: _field(_temp, 'Temp', hint: 'e.g. 102 F')),
          const SizedBox(width: 8),
          Expanded(child: _field(_spo2, 'SpO2', hint: 'e.g. 94%')),
        ]),
        const SizedBox(height: 12),
        _field(_history, 'Relevant History', hint: 'No names — only conditions, meds, allergies', minLines: 2),
      ]),
    );
  }
}

/// The bids placed on one of the doctor's own cases (accept / decline).
class _BidsSheet extends ConsumerStatefulWidget {
  const _BidsSheet({required this.caseId});

  final String caseId;

  @override
  ConsumerState<_BidsSheet> createState() => _BidsSheetState();
}

class _BidsSheetState extends ConsumerState<_BidsSheet> {
  EmergencyCase? _case;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final c = await ref.read(doctorRepositoryProvider).fetchEmergencyCase(widget.caseId);
      if (mounted) setState(() => _case = c);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
  }

  Future<void> _accept(String bidId) async {
    setState(() => _busy = true);
    try {
      final message =
          await ref.read(doctorRepositoryProvider).acceptEmergencyBid(widget.caseId, bidId);
      if (!mounted) return;
      portalToast(context, message);
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      portalToast(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = _case;
    final statusLabel = switch (c?.status) {
      'active' => 'Open'.tr,
      'assigned' => 'Assigned'.tr,
      'resolved' => 'Resolved'.tr,
      _ => 'Cancelled'.tr,
    };
    return _SheetFrame(
      icon: LucideIcons.gavel,
      iconColor: const Color(0xFFF59E0B),
      title: 'Bids on your case'.tr,
      footer: SizedBox(
        width: double.infinity,
        height: 44,
        child: FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: PortalColors.ink,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
          onPressed: () => Navigator.of(context).maybePop(),
          child: Text('Close'.tr, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
        ),
      ),
      child: _error != null
          ? PortalError(message: _error!, onRetry: _load, compact: true)
          : c == null
              ? const Padding(
                  padding: EdgeInsets.symmetric(vertical: 40),
                  child: Center(child: CircularProgressIndicator(color: Color(0xFF38B6FF))),
                )
              : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(c.complaint,
                      style: const TextStyle(
                          fontSize: 14.5, fontWeight: FontWeight.w900, height: 1.3, color: Color(0xFF0F172A))),
                  const SizedBox(height: 5),
                  Text(
                    '${c.region} · ${c.patientMask.age == null ? '?' : '${c.patientMask.age} yr'} ${c.patientMask.gender} · $statusLabel',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
                  ),
                  const SizedBox(height: 14),
                  if (c.bids.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 26),
                      child: Center(
                        child: Text(
                          'No bids yet. Specialists will be notified of your case.'.tr,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                              fontSize: 12.5, fontWeight: FontWeight.w600, color: Color(0xFF94A3B8)),
                        ),
                      ),
                    )
                  else
                    for (final b in c.bids) ...[
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Row(children: [
                            Expanded(
                              child: Text('Dr. ${b.doctor?.name ?? ''}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 13.5, fontWeight: FontWeight.w900, color: Color(0xFF0F172A))),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: const Color(0x1AF59E0B),
                                borderRadius: BorderRadius.circular(99),
                              ),
                              child: Text(b.feeLabel,
                                  style: const TextStyle(
                                      fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFFD97706))),
                            ),
                          ]),
                          const SizedBox(height: 4),
                          Text(
                            [b.doctor?.specialization, b.doctor?.city]
                                .where((s) => s != null && s.isNotEmpty)
                                .join(' · '),
                            style: const TextStyle(
                                fontSize: 10.5, fontWeight: FontWeight.w700, color: Color(0xFF94A3B8)),
                          ),
                          if (b.message.isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Text(b.message,
                                style: const TextStyle(
                                    fontSize: 12, fontWeight: FontWeight.w500, height: 1.4, color: Color(0xFF64748B))),
                          ],
                          if (b.status == 'pending' && c.status == 'active') ...[
                            const SizedBox(height: 10),
                            SizedBox(
                              width: double.infinity,
                              height: 40,
                              child: FilledButton(
                                style: FilledButton.styleFrom(
                                  backgroundColor: const Color(0xFF10B981),
                                  disabledBackgroundColor: const Color(0xFF10B981).withValues(alpha: 0.6),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
                                ),
                                onPressed: _busy ? null : () => _accept(b.id),
                                child: _busy
                                    ? const SizedBox(
                                        width: 15,
                                        height: 15,
                                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                                    : Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                                        const Icon(LucideIcons.checkCircle2, size: 13, color: Colors.white),
                                        const SizedBox(width: 6),
                                        Text('Accept This Bid'.tr,
                                            style: const TextStyle(
                                                fontSize: 10.5,
                                                fontWeight: FontWeight.w900,
                                                letterSpacing: 0.7,
                                                color: Colors.white)),
                                      ]),
                              ),
                            ),
                          ],
                          if (b.status == 'selected')
                            Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: Text('ACCEPTED'.tr.toUpperCase(),
                                  style: const TextStyle(
                                      fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFF059669))),
                            ),
                          if (b.status == 'declined')
                            Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: Text('DECLINED'.tr.toUpperCase(),
                                  style: const TextStyle(
                                      fontSize: 10.5, fontWeight: FontWeight.w900, color: Color(0xFFEF4444))),
                            ),
                        ]),
                      ),
                      const SizedBox(height: 10),
                    ],
                ]),
    );
  }
}

/// Document the outcome of an assigned case (the web's Outcome modal).
class _OutcomeSheet extends ConsumerStatefulWidget {
  const _OutcomeSheet({required this.caseId});

  final String caseId;

  @override
  ConsumerState<_OutcomeSheet> createState() => _OutcomeSheetState();
}

class _OutcomeSheetState extends ConsumerState<_OutcomeSheet> {
  final _summary = TextEditingController();
  final _followUp = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _summary.dispose();
    _followUp.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_summary.text.trim().isEmpty) {
      portalToast(context, 'Outcome summary is required.'.tr, error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      final message = await ref.read(doctorRepositoryProvider).documentEmergencyOutcome(
            widget.caseId,
            summary: _summary.text,
            suggestedFollowUp: _followUp.text,
          );
      if (!mounted) return;
      portalToast(context, message);
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _saving = false);
      portalToast(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return _SheetFrame(
      icon: LucideIcons.fileText,
      iconColor: const Color(0xFF10B981),
      title: 'Document Outcome'.tr,
      footer: Row(children: [
        TextButton(
          onPressed: _saving ? null : () => Navigator.of(context).maybePop(),
          child: Text('Cancel'.tr,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF64748B))),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: SizedBox(
            height: 44,
            child: FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF10B981),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              onPressed: _saving ? null : _save,
              child: _saving
                  ? const SizedBox(
                      width: 17, height: 17, child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.white))
                  : Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                      const Icon(LucideIcons.checkCircle2, size: 15, color: Colors.white),
                      const SizedBox(width: 7),
                      Text('Save Outcome'.tr,
                          style: const TextStyle(
                              fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 0.7, color: Colors.white)),
                    ]),
            ),
          ),
        ),
      ]),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(
          'This outcome becomes part of your professional record and is shared with the posting GP.'.tr,
          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, height: 1.45, color: Color(0xFF64748B)),
        ),
        const SizedBox(height: 14),
        Text('Outcome Summary *'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF64748B))),
        const SizedBox(height: 5),
        TextField(
          controller: _summary,
          minLines: 4,
          maxLines: 6,
          maxLength: 5000,
          textCapitalization: TextCapitalization.sentences,
          decoration: portalInput('Diagnosis reached, guidance given, treatment recommended...'.tr),
        ),
        const SizedBox(height: 12),
        Text('Suggested Follow-up'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF64748B))),
        const SizedBox(height: 5),
        TextField(
          controller: _followUp,
          minLines: 2,
          maxLines: 4,
          maxLength: 2000,
          textCapitalization: TextCapitalization.sentences,
          decoration: portalInput(''),
        ),
      ]),
    );
  }
}
