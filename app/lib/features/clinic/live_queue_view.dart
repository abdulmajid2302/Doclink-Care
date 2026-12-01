import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/constants/app_colors.dart';
import '../../core/network/api_exception.dart';
import '../../core/realtime/realtime.dart';
import '../../core/theme/web_type.dart';
import 'data/clinic_models.dart';
import 'data/clinic_repository.dart';
import '../../core/l10n/app_lang.dart';

/// The live smart queue, shared by the doctor and the clinic assistant.
///
/// Mirrors the web's `LiveQueueBoard.jsx`: a dark "Now serving" panel with the
/// "Call next patient" button, summary tiles, search, the line itself (with
/// Start / Finish / Urgent / No-show) and the patients booked today who have
/// not arrived yet ("Arrived — give token"). Refreshes the moment the server
/// says the queue changed, with a 30-second fallback.
class LiveQueueView extends ConsumerStatefulWidget {
  const LiveQueueView({super.key, this.clinics = const []});

  /// Clinic names of a multi-clinic doctor; shows a clinic filter when > 1.
  final List<String> clinics;

  @override
  ConsumerState<LiveQueueView> createState() => _LiveQueueViewState();
}

class _LiveQueueViewState extends ConsumerState<LiveQueueView> {
  static const Color _blue = AppColors.primary;
  static const Color _navy = Color(0xFF0F172A);
  static const Color _green = Color(0xFF7ED957);

  QueueSnapshot? _data;
  bool _loading = true;
  ApiException? _error;
  String? _busyId;
  bool _calling = false;
  String _clinic = '';
  String _search = '';
  bool _showFinished = false;
  StreamSubscription<RealtimeEvent>? _sub;
  Timer? _poll;
  DateTime _lastLoad = DateTime.fromMillisecondsSinceEpoch(0);

  ClinicRepository get _repo => ref.read(clinicRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
    _poll = Timer.periodic(const Duration(seconds: 30), (_) => _load(quiet: true));
    // (Re)subscribe whenever the realtime connection changes.
    ref.listenManual<RealtimeClient?>(
      realtimeProvider,
      (_, client) {
        _sub?.cancel();
        _sub = client?.on({'queue:updated'}).listen((_) {
          if (DateTime.now().difference(_lastLoad) > const Duration(milliseconds: 400)) {
            _load(quiet: true);
          }
        });
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    _poll?.cancel();
    super.dispose();
  }

  Future<void> _load({bool quiet = false}) async {
    if (!quiet && mounted) setState(() => _loading = true);
    try {
      final snapshot = await _repo.fetchQueue(clinicName: _clinic);
      _lastLoad = DateTime.now();
      if (mounted) {
        setState(() {
          _data = snapshot;
          _error = null;
        });
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _toast(String message, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message, style: const TextStyle(fontWeight: FontWeight.w700)),
          backgroundColor: error ? const Color(0xFFEF4444) : const Color(0xFF10B981),
          behavior: SnackBarBehavior.floating,
        ),
      );
  }

  Future<void> _run(String id, Future<Object?> Function() call, {String? success}) async {
    setState(() => _busyId = id);
    try {
      final result = await call();
      _toast(success ?? (result is String ? result : 'Done'.tr));
      await _load(quiet: true);
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  Future<void> _callNext() async {
    setState(() => _calling = true);
    try {
      _toast(await _repo.callNext(clinicName: _clinic));
      await _load(quiet: true);
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } finally {
      if (mounted) setState(() => _calling = false);
    }
  }

  bool _matches(String name, String phone, int? token) {
    final q = _search.trim().toLowerCase();
    if (q.isEmpty) return true;
    return name.toLowerCase().contains(q) || phone.contains(q) || '${token ?? ''}' == q;
  }

  static String _clock(DateTime? t) {
    if (t == null) return '';
    final h = t.hour % 12 == 0 ? 12 : t.hour % 12;
    return '$h:${t.minute.toString().padLeft(2, '0')} ${t.hour >= 12 ? 'PM' : 'AM'}';
  }

  // -------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final data = _data;

    if (_loading && data == null) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(48),
          child: CircularProgressIndicator(color: _blue),
        ),
      );
    }

    if (_error != null && data == null) {
      return _buildError(_error!);
    }

    final active = data!.active
        .where((e) => _matches(e.patientName, e.patientPhone, e.token))
        .toList();
    final finished = data.finished
        .where((e) => _matches(e.patientName, e.patientPhone, e.token))
        .toList();
    final booked = data.notCheckedIn
        .where((b) => _matches(b.patientName, b.patientPhone, null))
        .toList();

    return RefreshIndicator(
      color: _blue,
      onRefresh: () => _load(quiet: true),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(13.6, 13.6, 13.6, 110),
        children: [
          _buildHero(data),
          const SizedBox(height: 13.6),
          _buildStats(data),
          const SizedBox(height: 13.6),
          _buildFilters(),
          const SizedBox(height: 17),
          _sectionTitle(LucideIcons.ticket, _blue, 'In the queue ({n})'.trf({'n': active.length})),
          const SizedBox(height: 8.5),
          if (active.isEmpty)
            _emptyBox(
              LucideIcons.users,
              'Queue is empty',
              'Check patients in as they arrive to give them a token.',
            )
          else
            for (final e in active) _buildEntry(e),
          if (finished.isNotEmpty) ...[
            const SizedBox(height: 6.8),
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton(
                onPressed: () => setState(() => _showFinished = !_showFinished),
                child: Text(
                  (_showFinished ? 'HIDE FINISHED ({n})' : 'SHOW FINISHED ({n})').trf({'n': finished.length}),
                  style: const TextStyle(
                    fontSize: 10.2,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.0,
                    color: AppColors.slate500,
                  ),
                ),
              ),
            ),
            if (_showFinished) for (final e in finished) _buildFinished(e),
          ],
          const SizedBox(height: 20.4),
          _sectionTitle(LucideIcons.clock, const Color(0xFF8B5CF6), 'Booked, not arrived ({n})'.trf({'n': booked.length})),
          const SizedBox(height: 8.5),
          if (booked.isEmpty)
            _emptyBox(null, 'Everyone booked for today has arrived.', null)
          else
            for (final b in booked) _buildBooked(b),
        ],
      ),
    );
  }

  Widget _buildError(ApiException error) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(27.2),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(LucideIcons.alertCircle, size: 40, color: Color(0xFFF43F5E)),
            const SizedBox(height: 10.2),
            Text(
              'Queue unavailable'.tr,
              style: WebType.heading(size: 15.3, color: AppColors.slate900),
            ),
            const SizedBox(height: 3.4),
            Text(
              error.message,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 11.9, color: AppColors.slate500),
            ),
            const SizedBox(height: 17),
            ElevatedButton(
              onPressed: _load,
              style: ElevatedButton.styleFrom(backgroundColor: _blue, foregroundColor: Colors.white),
              child: Text('TRY AGAIN'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            ),
          ],
        ),
      ),
    );
  }

  /// `rounded-[2rem] bg-[#0f172a] p-6`: now serving + call next.
  Widget _buildHero(QueueSnapshot data) {
    final serving = data.serving;
    final subtitle = serving == null
        ? '{n} waiting · average {m} min per patient'.trf({'n': data.waiting, 'm': data.averageConsultMinutes})
        : '${(serving.status == 'called' ? 'Called' : 'With doctor').tr}'
            '${serving.startedAt != null ? ' ${'since {time}'.trf({'time': _clock(serving.startedAt)})}' : ''}';

    return Container(
      padding: const EdgeInsets.all(20.4),
      decoration: BoxDecoration(
        color: _navy,
        borderRadius: BorderRadius.circular(27.2),
        boxShadow: AppColors.shadowElevated,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 81.6,
                height: 81.6,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(20.4),
                  border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      'NOW SERVING'.tr,
                      style: TextStyle(
                        fontSize: 8,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.6,
                        color: _green,
                      ),
                    ),
                    const SizedBox(height: 3.4),
                    Text(
                      data.nowServingToken?.toString() ?? '—',
                      style: const TextStyle(
                        fontSize: 30.6,
                        fontWeight: FontWeight.w900,
                        height: 1,
                        color: Colors.white,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 13.6),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'LIVE QUEUE · {date}'.trf({'date': data.date}),
                      style: const TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.9,
                        color: AppColors.slate400,
                      ),
                    ),
                    const SizedBox(height: 3.4),
                    Text(
                      serving?.patientName ?? 'No one with the doctor',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: WebType.heading(size: 17, letterSpacing: -0.425, color: Colors.white),
                    ),
                    const SizedBox(height: 3.4),
                    Text(
                      subtitle.tr,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: AppColors.slate400,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 17),
          Row(
            children: [
              Expanded(
                child: Opacity(
                  opacity: (_calling || data.waiting == 0) ? 0.4 : 1,
                  child: Material(
                    color: _blue,
                    borderRadius: BorderRadius.circular(13.6),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(13.6),
                      onTap: (_calling || data.waiting == 0) ? null : _callNext,
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 13.6),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            _calling
                                ? const SizedBox(
                                    width: 13.6,
                                    height: 13.6,
                                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                  )
                                : const Icon(LucideIcons.megaphone, size: 13.6, color: Colors.white),
                            const SizedBox(width: 6.8),
                            Text(
                              'CALL NEXT PATIENT'.tr,
                              style: TextStyle(
                                fontSize: 10.2,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.0,
                                color: Colors.white,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 10.2),
              Material(
                color: Colors.white.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(13.6),
                child: InkWell(
                  borderRadius: BorderRadius.circular(13.6),
                  onTap: _load,
                  child: const Padding(
                    padding: EdgeInsets.all(13.6),
                    child: Icon(LucideIcons.refreshCw, size: 13.6, color: Colors.white),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStats(QueueSnapshot d) {
    final tiles = [
      (LucideIcons.hourglass, 'Waiting', '${d.waiting}', const Color(0xFFFFFBEB), const Color(0xFFD97706)),
      (LucideIcons.stethoscope, 'With doctor', '${d.inConsultation + d.called}', const Color(0xFFECFDF5), const Color(0xFF059669)),
      (LucideIcons.checkCircle2, 'Seen today'.tr, '${d.done}', const Color(0xFFF0F9FF), const Color(0xFF0284C7)),
      (LucideIcons.logIn, 'Not arrived'.tr, '${d.notArrived}', const Color(0xFFF5F3FF), const Color(0xFF7C3AED)),
    ];
    return Column(
      children: [
        for (var row = 0; row < 2; row++) ...[
          if (row > 0) const SizedBox(height: 8.5),
          Row(
            children: [
              for (var col = 0; col < 2; col++) ...[
                if (col > 0) const SizedBox(width: 8.5),
                Expanded(child: _statTile(tiles[row * 2 + col])),
              ],
            ],
          ),
        ],
        const SizedBox(height: 8.5),
        _statTile((LucideIcons.timerReset, 'Queue clears in'.tr, formatWait(d.estimatedClearMinutes),
            AppColors.slate100, AppColors.slate600)),
      ],
    );
  }

  Widget _statTile((IconData, String, String, Color, Color) t) {
    return Container(
      padding: const EdgeInsets.all(11.9),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13.6),
        border: Border.all(color: AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(color: t.$4, borderRadius: BorderRadius.circular(10.2)),
            child: Icon(t.$1, size: 17, color: t.$5),
          ),
          const SizedBox(width: 10.2),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  t.$3.tr,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    height: 1,
                    color: AppColors.slate900,
                  ),
                ),
                const SizedBox(height: 3.4),
                Text(
                  t.$2.tr.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.9,
                    color: AppColors.slate400,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilters() {
    return Column(
      children: [
        TextField(
          onChanged: (v) => setState(() => _search = v),
          style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
          decoration: InputDecoration(
            isDense: true,
            hintText: 'Search name, phone or token'.tr,
            hintStyle: const TextStyle(fontSize: 12.5, color: AppColors.slate400),
            prefixIcon: const Icon(LucideIcons.search, size: 15, color: AppColors.slate400),
            filled: true,
            fillColor: Colors.white,
            contentPadding: const EdgeInsets.symmetric(vertical: 11.9),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(13.6),
              borderSide: const BorderSide(color: AppColors.slate200),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(13.6),
              borderSide: const BorderSide(color: AppColors.slate200),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(13.6),
              borderSide: const BorderSide(color: _blue, width: 1.5),
            ),
          ),
        ),
        if (widget.clinics.length > 1) ...[
          const SizedBox(height: 8.5),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 13.6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(13.6),
              border: Border.all(color: AppColors.slate200),
            ),
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                value: _clinic,
                isExpanded: true,
                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: AppColors.slate800),
                items: [
                  DropdownMenuItem(value: '', child: Text('All clinics'.tr)),
                  for (final c in widget.clinics) DropdownMenuItem(value: c, child: Text(c.tr)),
                ],
                onChanged: (v) {
                  setState(() => _clinic = v ?? '');
                  _load();
                },
              ),
            ),
          ),
        ],
      ],
    );
  }

  static Widget _sectionTitle(IconData icon, Color color, String text) {
    return Row(
      children: [
        Icon(icon, size: 13.6, color: color),
        const SizedBox(width: 6.8),
        Text(
          text.tr.toUpperCase(),
          style: const TextStyle(
            fontSize: 10.2,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.0,
            color: AppColors.slate500,
          ),
        ),
      ],
    );
  }

  static Widget _emptyBox(IconData? icon, String title, String? subtitle) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 27.2, horizontal: 17),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20.4),
        border: Border.all(color: AppColors.slate200, width: 1.5),
      ),
      child: Column(
        children: [
          if (icon != null) ...[
            Icon(icon, size: 27.2, color: AppColors.slate300),
            const SizedBox(height: 6.8),
          ],
          Text(
            icon != null ? title.toUpperCase() : title,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: icon != null ? 11.9 : 10.2,
              fontWeight: icon != null ? FontWeight.w900 : FontWeight.w700,
              letterSpacing: icon != null ? 1.0 : 0,
              color: AppColors.slate400,
            ),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 3.4),
            Text(
              subtitle.tr,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 10.2, color: AppColors.slate400),
            ),
          ],
        ],
      ),
    );
  }

  static const Map<String, (String, Color, Color, Color)> _statusStyle = {
    'in_consultation': ('With doctor', Color(0xFFECFDF5), Color(0xFF047857), Color(0xFFA7F3D0)),
    'called': ('Called', Color(0xFFF0F9FF), Color(0xFF0369A1), Color(0xFFBAE6FD)),
    'waiting': ('Waiting', Color(0xFFFFFBEB), Color(0xFFB45309), Color(0xFFFDE68A)),
    'done': ('Done', AppColors.slate50, AppColors.slate500, AppColors.slate200),
    'no_show': ('No-show', Color(0xFFFFF1F2), Color(0xFFE11D48), Color(0xFFFECDD3)),
    'skipped': ('Removed', AppColors.slate50, AppColors.slate400, AppColors.slate200),
  };

  Widget _statusChip(String status) {
    final s = _statusStyle[status] ?? _statusStyle['waiting']!;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 3.4),
      decoration: BoxDecoration(
        color: s.$2,
        borderRadius: BorderRadius.circular(6.8),
        border: Border.all(color: s.$4),
      ),
      child: Text(
        s.$1.tr.toUpperCase(),
        style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 0.9, color: s.$3),
      ),
    );
  }

  Widget _buildEntry(QueueEntry e) {
    final busy = _busyId == e.appointmentId;
    final highlight = e.status == 'in_consultation'
        ? const Color(0xFF6EE7B7)
        : e.status == 'called'
            ? const Color(0xFF7DD3FC)
            : AppColors.slate100;

    return Container(
      margin: const EdgeInsets.only(bottom: 8.5),
      padding: const EdgeInsets.all(13.6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13.6),
        border: Border.all(color: highlight, width: e.status == 'waiting' ? 1 : 2),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 47.6,
                height: 47.6,
                decoration: BoxDecoration(
                  color: AppColors.slate50,
                  borderRadius: BorderRadius.circular(13.6),
                  border: Border.all(color: AppColors.slate100),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      'TOKEN'.tr,
                      style: TextStyle(fontSize: 7, fontWeight: FontWeight.w900, color: AppColors.slate400),
                    ),
                    Text(
                      '${e.token}',
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                        height: 1,
                        color: AppColors.slate900,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10.2),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 5.1,
                      runSpacing: 3.4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(
                          e.patientName.tr,
                          style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w900,
                            color: AppColors.slate900,
                          ),
                        ),
                        if (e.isUrgent)
                          _pill('URGENT', const Color(0xFFFFF1F2), const Color(0xFFE11D48), icon: LucideIcons.zap),
                        if (e.bookedVia == 'patient')
                          _pill('ONLINE'.tr, const Color(0xFFF0F9FF), const Color(0xFF0284C7)),
                      ],
                    ),
                    const SizedBox(height: 1.7),
                    Text(
                      [
                        e.patientPhone,
                        if (e.preferredTime.isNotEmpty) 'Booked {time}'.trf({'time': e.preferredTime}),
                        if (e.checkedInAt != null) 'In {time}'.trf({'time': _clock(e.checkedInAt)}),
                      ].where((s) => s.isNotEmpty).join(' · '),
                      style: const TextStyle(fontSize: 10.2, fontWeight: FontWeight.w600, color: AppColors.slate500),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10.2),
          Wrap(
            spacing: 6.8,
            runSpacing: 6.8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              _statusChip(e.status),
              if (e.status == 'waiting')
                _pill(
                  '#${e.position ?? '-'} · ${formatWait(e.estimatedWaitMinutes)}',
                  AppColors.slate50,
                  AppColors.slate500,
                ),
              if (busy)
                const SizedBox(
                  width: 17,
                  height: 17,
                  child: CircularProgressIndicator(strokeWidth: 2, color: _blue),
                )
              else ...[
                if (e.status == 'waiting' || e.status == 'called')
                  _actionButton(LucideIcons.playCircle, 'Start'.tr, 'emerald',
                      () => _run(e.appointmentId, () => _repo.updateEntry(e.appointmentId, 'start'.tr),
                          success: 'Token {n} is with the doctor'.trf({'n': e.token}))),
                if (e.status == 'in_consultation')
                  _actionButton(LucideIcons.checkCircle2, 'Finish'.tr, 'sky',
                      () => _run(e.appointmentId, () => _repo.updateEntry(e.appointmentId, 'finish'.tr),
                          success: 'Token {n} finished'.trf({'n': e.token}))),
                if (e.status == 'waiting')
                  _actionButton(LucideIcons.arrowUpCircle, e.isUrgent ? 'Normal' : 'Urgent', 'rose',
                      () => _run(e.appointmentId,
                          () => _repo.updateEntry(e.appointmentId, e.isUrgent ? 'normal' : 'urgent'),
                          success: e.isUrgent ? 'Back to normal priority' : 'Moved up as urgent')),
                if (e.status == 'waiting' || e.status == 'called')
                  _actionButton(LucideIcons.userX, 'No-show', 'slate',
                      () => _run(e.appointmentId, () => _repo.updateEntry(e.appointmentId, 'no_show'),
                          success: 'Token {n} marked no-show'.trf({'n': e.token}))),
              ],
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildFinished(QueueEntry e) {
    return Container(
      margin: const EdgeInsets.only(bottom: 6.8),
      padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 8.5),
      decoration: BoxDecoration(
        color: AppColors.slate50,
        borderRadius: BorderRadius.circular(10.2),
        border: Border.all(color: AppColors.slate100),
      ),
      child: Row(
        children: [
          SizedBox(
            width: 34,
            child: Text(
              '${e.token}',
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: AppColors.slate500),
            ),
          ),
          Expanded(
            child: Text(
              e.patientName.tr,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: AppColors.slate600),
            ),
          ),
          _statusChip(e.status),
          if (e.status == 'no_show' || e.status == 'skipped')
            IconButton(
              tooltip: 'Put back in the queue'.tr,
              visualDensity: VisualDensity.compact,
              onPressed: () => _run(e.appointmentId, () => _repo.updateEntry(e.appointmentId, 'requeue'),
                  success: 'Token {n} back in the queue'.trf({'n': e.token})),
              icon: const Icon(LucideIcons.rotateCcw, size: 15, color: AppColors.slate400),
            ),
        ],
      ),
    );
  }

  Widget _buildBooked(BookedToday b) {
    final busy = _busyId == b.appointmentId;
    return Container(
      margin: const EdgeInsets.only(bottom: 8.5),
      padding: const EdgeInsets.all(13.6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13.6),
        border: Border.all(color: AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      b.patientName.tr,
                      style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: AppColors.slate900),
                    ),
                    Text(
                      [b.preferredTime, b.patientPhone].where((s) => s.isNotEmpty).join(' · '),
                      style: const TextStyle(fontSize: 10.2, fontWeight: FontWeight.w600, color: AppColors.slate500),
                    ),
                  ],
                ),
              ),
              _pill(
                b.status.toUpperCase(),
                b.isPending ? const Color(0xFFFFFBEB) : const Color(0xFFF0F9FF),
                b.isPending ? const Color(0xFFD97706) : const Color(0xFF0284C7),
              ),
            ],
          ),
          const SizedBox(height: 10.2),
          Material(
            color: _navy,
            borderRadius: BorderRadius.circular(10.2),
            child: InkWell(
              borderRadius: BorderRadius.circular(10.2),
              onTap: busy
                  ? null
                  : () => _run(
                        b.appointmentId,
                        () => b.isPending
                            ? _repo.confirmAndCheckIn(b.appointmentId)
                            : _repo.checkIn(b.appointmentId),
                      ),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 10.2),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    busy
                        ? const SizedBox(
                            width: 12,
                            height: 12,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : const Icon(LucideIcons.bellRing, size: 12, color: Colors.white),
                    const SizedBox(width: 6.8),
                    Text(
                      b.isPending ? 'CONFIRM & CHECK IN' : 'ARRIVED — GIVE TOKEN'.tr,
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.0,
                        color: Colors.white,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  static Widget _pill(String text, Color bg, Color fg, {IconData? icon}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 1.7),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(999)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 10, color: fg),
            const SizedBox(width: 3.4),
          ],
          Text(
            text.tr,
            style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 0.9, color: fg),
          ),
        ],
      ),
    );
  }

  static const Map<String, (Color, Color, Color?)> _tones = {
    'emerald': (Color(0xFF10B981), Colors.white, null),
    'sky': (AppColors.primary, Colors.white, null),
    'rose': (Color(0xFFFFF1F2), Color(0xFFE11D48), Color(0xFFFECDD3)),
    'slate': (AppColors.slate100, AppColors.slate600, null),
  };

  static Widget _actionButton(IconData icon, String label, String tone, VoidCallback onTap) {
    final t = _tones[tone]!;
    return Material(
      color: t.$1,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10.2),
        side: t.$3 == null ? BorderSide.none : BorderSide(color: t.$3!),
      ),
      child: InkWell(
        customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.2)),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 6.8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 12, color: t.$2),
              const SizedBox(width: 5.1),
              Text(
                label.tr.toUpperCase(),
                style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: t.$2),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
