import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_doctor_modals.dart';
import 'admin_repository.dart';

/// Master-panel home (web: AdminDashboard.jsx): stats, quick links, latest
/// signups, system health and the doctor verification table.
class AdminDashboardView extends ConsumerStatefulWidget {
  const AdminDashboardView({super.key});

  @override
  ConsumerState<AdminDashboardView> createState() => _AdminDashboardViewState();
}

class _AdminDashboardViewState extends ConsumerState<AdminDashboardView> {
  Map<String, dynamic>? _stats;
  List<Map<String, dynamic>> _pending = [];
  bool _loading = true;
  String? _error;
  String? _message;
  bool _messageError = false;
  String? _downloadingId;
  Timer? _messageTimer;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _messageTimer?.cancel();
    super.dispose();
  }

  void _flash(String text, {bool error = false}) {
    _messageTimer?.cancel();
    setState(() {
      _message = text;
      _messageError = error;
    });
    _messageTimer = Timer(const Duration(seconds: 3), () {
      if (mounted) setState(() => _message = null);
    });
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final repo = ref.read(adminRepositoryProvider);
      final statsF = repo.dashboardStats();
      final pendingF = repo.pendingDoctors();
      final stats = await statsF;
      final pending = await pendingF;
      if (!mounted) return;
      setState(() {
        _stats = stats;
        _pending = pending;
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

  int _num(String key) {
    final v = _stats?[key];
    return v is num ? v.toInt() : 0;
  }

  Future<void> _verify(Map<String, dynamic> doc) async {
    try {
      await ref.read(adminRepositoryProvider).verifyDoctor('${doc['_id']}');
      _flash('Doctor verified successfully!');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  Future<void> _reject(Map<String, dynamic> doc, String reason) async {
    try {
      await ref.read(adminRepositoryProvider).rejectDoctor('${doc['_id']}', reason);
      _flash('Doctor rejected! Email notification sent.');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  /// Table "Reject" button: reason prompt first (web: the reject modal).
  Future<void> _rejectFlow(Map<String, dynamic> doc) async {
    final reason = await promptAdminReject(context);
    if (reason == null || !mounted) return;
    await _reject(doc, reason.trim().isEmpty ? 'Rejected by admin' : reason.trim());
  }

  Future<void> _details(Map<String, dynamic> doc) async {
    Map<String, dynamic> full = doc;
    try {
      final got = await ref.read(adminRepositoryProvider).doctorDetails('${doc['_id']}');
      if (got.isNotEmpty) full = {...doc, ...got};
    } catch (_) {
      // The row already carries everything the modal shows.
    }
    if (!mounted) return;
    await showAdminDoctorDetails(
      context,
      ref,
      doctor: full,
      onVerify: () => _verify(full),
      onReject: (reason) => _reject(full, reason),
    );
  }

  Future<void> _viewLicense(Map<String, dynamic> doc) =>
      viewAdminLicense(context, ref, doc);

  Future<void> _getLicense(Map<String, dynamic> doc) async {
    setState(() => _downloadingId = '${doc['_id']}');
    await downloadAdminLicense(context, ref, doc);
    if (mounted) setState(() => _downloadingId = null);
  }

  @override
  Widget build(BuildContext context) {
    if (_stats == null && _loading) return const Center(child: _Skeleton());
    if (_stats == null && _error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: PortalError(message: _error!, onRetry: _load),
        ),
      );
    }

    return LayoutBuilder(
      builder: (context, c) {
        final w = c.maxWidth;
        final pad = w >= 1024 ? 32.0 : 16.0;
        return SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(pad, 26, pad, 44),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1280),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_message != null) ...[
                    _MessageBox(text: _message!, error: _messageError),
                    const SizedBox(height: 14),
                  ],
                  _header(),
                  const SizedBox(height: 24),
                  _statsGrid(w),
                  const SizedBox(height: 20),
                  _quickGrid(w),
                  const SizedBox(height: 24),
                  _midSection(w),
                  const SizedBox(height: 24),
                  _requestsCard(w),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  // ── Header ──────────────────────────────────────────────────

  Widget _header() => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          RichText(
            text: const TextSpan(children: [
              TextSpan(
                text: 'Admin ',
                style: TextStyle(
                    fontSize: 34, fontWeight: FontWeight.w900, color: Color(0xFF0F172A), letterSpacing: -0.5),
              ),
              TextSpan(
                text: 'Dashboard',
                style: TextStyle(fontSize: 34, fontWeight: FontWeight.w900, color: PortalColors.blue),
              ),
            ]),
          ),
          const SizedBox(height: 4),
          Text(
            'CONTROL CENTER'.tr,
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              letterSpacing: 2.4,
              color: PortalColors.muted,
            ),
          ),
        ],
      );

  // ── Stats ───────────────────────────────────────────────────

  Widget _statsGrid(double w) {
    final items = <(String, String, IconData, Color, bool)>[
      ('Doctors', '${_num('totalDoctors')}', LucideIcons.stethoscope, PortalColors.blue, false),
      ('Pending', '${_num('pendingDoctors')}', LucideIcons.clock, PortalColors.green, true),
      ('Patients', '${_num('totalPatients')}', LucideIcons.users, PortalColors.blue, false),
      ('Verified', '${_num('verifiedDoctors')}', LucideIcons.circleCheck, const Color(0xFF6366F1), false),
    ];
    final four = w >= 1024;
    final rows = four ? [items] : [items.sublist(0, 2), items.sublist(2)];
    return Column(
      children: [
        for (final row in rows)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Row(
              children: [
                for (var i = 0; i < row.length; i++)
                  Expanded(
                    child: Container(
                      margin: EdgeInsets.only(right: i == row.length - 1 ? 0 : 16),
                      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 20),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(24),
                        border: row[i].$5
                            ? Border(
                                left: const BorderSide(width: 4, color: PortalColors.green),
                                top: BorderSide(color: PortalColors.line),
                                right: BorderSide(color: PortalColors.line),
                                bottom: BorderSide(color: PortalColors.line),
                              )
                            : Border.all(color: PortalColors.line),
                        boxShadow: [
                          BoxShadow(
                            color: PortalColors.ink.withValues(alpha: 0.04),
                            blurRadius: 18,
                            offset: const Offset(0, 8),
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(11),
                            decoration: BoxDecoration(
                              color: row[i].$4.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(15),
                            ),
                            child: Icon(row[i].$3, size: 23, color: row[i].$4),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  row[i].$1.tr.toUpperCase(),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 1.6,
                                    color: PortalColors.muted,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  row[i].$2,
                                  style: const TextStyle(
                                      fontSize: 25, fontWeight: FontWeight.w900, color: PortalColors.ink),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
      ],
    );
  }

  // ── Quick tiles ─────────────────────────────────────────────

  Widget _quickGrid(double w) {
    final tiles = <(String, String, IconData, List<Color>, String)>[
      ('Doctors', 'Verified', LucideIcons.stethoscope,
          const [Color(0xFF38B6FF), Color(0xFF3888FF)], '/master-panel/doctors'),
      ('Patients', 'Users', LucideIcons.users,
          const [Color(0xFF7ED957), Color(0xFF68B548)], '/master-panel/patients'),
      ('Analytics', 'Insights', LucideIcons.chartBar,
          const [Color(0xFF6366F1), Color(0xFF9333EA)], '/master-panel/analytics'),
      ('Broadcast', 'Alerts', LucideIcons.megaphone,
          const [Color(0xFFFBBF24), Color(0xFFF97316)], '/master-panel/broadcast'),
    ];
    final four = w >= 1024;
    final rows = four ? [tiles] : [tiles.sublist(0, 2), tiles.sublist(2)];
    return Column(
      children: [
        for (final row in rows)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Row(
              children: [
                for (var i = 0; i < row.length; i++)
                  Expanded(
                    child: Container(
                      margin: EdgeInsets.only(right: i == row.length - 1 ? 0 : 16),
                      child: _QuickTile(tile: row[i]),
                    ),
                  ),
              ],
            ),
          ),
      ],
    );
  }

  // ── Middle: reviews/status/signups + system health ─────────

  Widget _midSection(double w) {
    final left = Column(
      children: [
        Row(
          children: [
            Expanded(
              child: _QuickTile(tile: (
                'Reviews',
                'Manage',
                LucideIcons.star,
                const [Color(0xFFF43F5E), Color(0xFFDB2777)],
                '/master-panel/reviews',
              )),
            ),
            const SizedBox(width: 16),
            Expanded(child: _statusCard()),
          ],
        ),
        const SizedBox(height: 20),
        _signupsCard(),
      ],
    );
    if (w >= 1024) {
      return Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(flex: 2, child: left),
          const SizedBox(width: 24),
          Expanded(child: _systemHealth()),
        ],
      );
    }
    return Column(
      children: [
        left,
        const SizedBox(height: 20),
        _systemHealth(),
      ],
    );
  }

  Widget _statusCard() => Container(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 22),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: PortalColors.line),
        ),
        child: Row(
          children: [
            const Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('STATUS',
                      style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1,
                          color: PortalColors.ink)),
                  SizedBox(height: 4),
                  Row(children: [
                    _PulseDot(),
                    SizedBox(width: 6),
                    Text('OK',
                        style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.4,
                            color: PortalColors.green)),
                  ]),
                ],
              ),
            ),
            const Icon(LucideIcons.circleCheck, size: 34, color: PortalColors.green),
          ],
        ),
      );

  Widget _signupsCard() {
    final recent = (_stats?['recentDoctors'] as List? ?? const [])
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(LucideIcons.clock, size: 18, color: PortalColors.blue),
              const SizedBox(width: 9),
              Expanded(
                child: Text('Latest Signups'.tr.toUpperCase(),
                    style: const TextStyle(
                        fontSize: 15.5, fontWeight: FontWeight.w900, letterSpacing: 0.5, color: PortalColors.ink)),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                decoration: BoxDecoration(
                  color: PortalColors.page,
                  borderRadius: BorderRadius.circular(99),
                ),
                child: Text('WEEKLY'.tr,
                    style: const TextStyle(
                        fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1.4, color: PortalColors.muted)),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (recent.isEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 40),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: PortalColors.page,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: PortalColors.border, style: BorderStyle.solid),
              ),
              child: Text('No recent data'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 12, fontWeight: FontWeight.w800, letterSpacing: 1.6, color: PortalColors.muted)),
            )
          else
            for (final doc in recent) _signupRow(doc),
        ],
      ),
    );
  }

  Widget _signupRow(Map<String, dynamic> doc) {
    final name = '${doc['name'] ?? ''}';
    final approved = '${doc['verificationStatus']}' == 'approved';
    final d = DateTime.tryParse('${doc['createdAt']}');
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final date = d == null ? '—' : '${months[d.month - 1]} ${d.day}';
    return Container(
      margin: const EdgeInsets.only(bottom: 11),
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: PortalColors.page,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: PortalColors.line),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: PortalColors.line),
            ),
            child: Text(
              name.isEmpty ? '?' : name.characters.first.toUpperCase(),
              style: const TextStyle(color: PortalColors.blue, fontWeight: FontWeight.w900, fontSize: 15),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                const SizedBox(height: 2),
                Text('${doc['specialization'] ?? ''}'.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                        fontSize: 9.5, fontWeight: FontWeight.w800, letterSpacing: 0.8, color: PortalColors.muted)),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(date,
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: PortalColors.body)),
              const SizedBox(height: 4),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: (approved ? PortalColors.green : PortalColors.amber).withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(7),
                ),
                child: Text(
                  '${doc['verificationStatus'] ?? 'pending'}'.toUpperCase(),
                  style: TextStyle(
                    fontSize: 8.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1,
                    color: approved ? const Color(0xFF16A34A) : const Color(0xFFD97706),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _systemHealth() {
    final total = _num('totalDoctors');
    final verified = _num('verifiedDoctors');
    final rate = total > 0 ? verified / total : 0.0;
    return Container(
      padding: const EdgeInsets.all(26),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
        ),
        borderRadius: BorderRadius.circular(32),
        boxShadow: [
          BoxShadow(color: PortalColors.ink.withValues(alpha: 0.25), blurRadius: 26, offset: const Offset(0, 12)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('System Health'.tr.toUpperCase(),
              style: const TextStyle(
                  fontSize: 17, fontWeight: FontWeight.w900, letterSpacing: 0.5, color: Colors.white)),
          const SizedBox(height: 5),
          Text('REAL-TIME STATUS MONITOR'.tr,
              style: const TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.8,
                  color: Color(0xFF93C5FD))),
          const SizedBox(height: 24),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Verification Rate'.tr.toUpperCase(),
                      style: const TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.4,
                          color: Color(0xFF94A3B8))),
                  Text('${(rate * 100).round()}%',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Colors.white)),
                ],
              ),
              const SizedBox(height: 8),
              ClipRRect(
                borderRadius: BorderRadius.circular(99),
                child: Container(
                  height: 7,
                  color: const Color(0xFF1E293B),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: FractionallySizedBox(
                      widthFactor: rate.clamp(0, 1),
                      child: Container(color: PortalColors.green),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(child: _healthBox('Pending', '${_num('pendingDoctors')}', PortalColors.amber)),
              const SizedBox(width: 14),
              Expanded(
                child: _healthBox(
                    'Active Users', '${_num('totalPatients') + verified}', PortalColors.blue),
              ),
            ],
          ),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            height: 50,
            child: FilledButton(
              onPressed: () => context.go('/master-panel/analytics'),
              style: FilledButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: PortalColors.ink,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text('View Analytics'.tr.toUpperCase(),
                      style: const TextStyle(
                          fontSize: 11.5, fontWeight: FontWeight.w900, letterSpacing: 1.4)),
                  const SizedBox(width: 8),
                  const Icon(LucideIcons.chevronRight, size: 16),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _healthBox(String label, String value, Color color) => Container(
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.05),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label.tr.toUpperCase(),
                style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.4,
                    color: Color(0xFF94A3B8))),
            const SizedBox(height: 5),
            Text(value,
                style: TextStyle(fontSize: 21, fontWeight: FontWeight.w900, color: color)),
          ],
        ),
      );

  // ── Verification requests ───────────────────────────────────

  Widget _requestsCard(double w) => Container(
        padding: EdgeInsets.all(w >= 1024 ? 28 : 18),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: PortalColors.line),
          boxShadow: [
            BoxShadow(color: PortalColors.ink.withValues(alpha: 0.04), blurRadius: 20, offset: const Offset(0, 10)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(
                    color: PortalColors.green.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(13),
                  ),
                  child: const Icon(LucideIcons.circleCheck, size: 20, color: PortalColors.green),
                ),
                const SizedBox(width: 12),
                Text('Doctor Verification Requests'.tr,
                    style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
              ],
            ),
            const SizedBox(height: 20),
            if (_loading)
              const _TableSkeleton()
            else if (_pending.isEmpty)
              Column(
                children: [
                  const Icon(LucideIcons.users, size: 62, color: Color(0xFFE2E8F0)),
                  const SizedBox(height: 14),
                  Text('No pending doctor verification requests'.tr,
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: PortalColors.body)),
                ],
              )
            else if (w >= 1080)
              _table()
            else
              _cards(),
          ],
        ),
      );

  static const _flex = [3.0, 1.7, 1.5, 2.0, 2.0, 1.5, 2.6];

  Widget _table() => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minWidth: 1040),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                decoration: const BoxDecoration(
                  color: PortalColors.ink,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                ),
                padding: const EdgeInsets.symmetric(vertical: 13),
                child: Row(
                  children: [
                    for (var i = 0; i < _headers.length; i++)
                      Expanded(
                        flex: _flex[i].round(),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Text(
                            _headers[i].tr.toUpperCase(),
                            style: const TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1.3,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              for (final doc in _pending) _tableRow(doc),
            ],
          ),
        ),
      );

  static const _headers = [
    'Medical Professional',
    'Specialization',
    'PMDC #',
    'Location',
    'License',
    'Requested',
    'Actions',
  ];

  Widget _tableRow(Map<String, dynamic> doc) {
    final hasFile = doc['hasLicenseFile'] == true;
    final pmdc = '${doc['pmdcNumber'] ?? ''}';
    return Container(
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: PortalColors.line))),
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _cell(0, Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${doc['name'] ?? ''}',
                  style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: PortalColors.ink)),
              const SizedBox(height: 3),
              Text('${doc['email'] ?? ''}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 11, color: PortalColors.body)),
            ],
          )),
          _cell(1, _specPill('${doc['specialization'] ?? 'General'}')),
          _cell(2, Text(
            pmdc.isNotEmpty ? pmdc.toUpperCase() : (hasFile ? 'LICENSE' : '—'),
            style: const TextStyle(
                fontSize: 12.5, fontWeight: FontWeight.w800, color: PortalColors.ink, letterSpacing: -0.3),
          )),
          _cell(3, Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${doc['clinicName'] ?? ''}'.isEmpty ? 'Not Set'.tr : '${doc['clinicName']}',
                  style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: PortalColors.ink)),
              const SizedBox(height: 3),
              Text('${doc['city'] ?? ''}'.isEmpty ? 'Unknown City'.tr : '${doc['city']}',
                  style: const TextStyle(fontSize: 11, color: PortalColors.muted)),
            ],
          )),
          _cell(4, _licenseCell(doc, hasFile, pmdc)),
          _cell(5, Text(fmtAdminDate(doc['createdAt']),
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.body))),
          _cell(6, _actions(doc, compact: true)),
        ],
      ),
    );
  }

  Widget _cell(int i, Widget child) => Expanded(
        flex: _flex[i].round(),
        child: Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: child),
      );

  Widget _specPill(String spec) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: PortalColors.blue.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(7),
          border: Border.all(color: PortalColors.blue.withValues(alpha: 0.25)),
        ),
        child: Text(spec.toUpperCase(),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
                fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 0.6, color: PortalColors.blue)),
      );

  Widget _licenseCell(Map<String, dynamic> doc, bool hasFile, String pmdc) {
    if (hasFile) {
      return Row(
        children: [
          _LicenseBtn(
            icon: LucideIcons.eye,
            label: 'View'.tr,
            onTap: () => _viewLicense(doc),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 6),
            child: Text('|', style: TextStyle(color: PortalColors.border)),
          ),
          _LicenseBtn(
            icon: LucideIcons.download,
            label: _downloadingId == '${doc['_id']}' ? '...' : 'Get'.tr,
            onTap: _downloadingId == '${doc['_id']}' ? null : () => _getLicense(doc),
          ),
        ],
      );
    }
    if (pmdc.isNotEmpty) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
        decoration: BoxDecoration(
          color: PortalColors.green.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(99),
        ),
        child: Text('PMDC Verified'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: Color(0xFF16A34A))),
      );
    }
    return Text('NO DOCUMENT'.tr,
        style: const TextStyle(
            fontSize: 9.5, fontWeight: FontWeight.w800, letterSpacing: 0.8, color: PortalColors.muted));
  }

  Widget _actions(Map<String, dynamic> doc, {required bool compact}) => Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          _ActionBtn(
            label: 'Details'.tr,
            color: PortalColors.blue,
            onTap: () => _details(doc),
          ),
          _ActionBtn(
            label: 'Verify'.tr,
            color: PortalColors.green,
            onTap: () => _verify(doc),
          ),
          _ActionBtn(
            label: 'Reject'.tr,
            color: PortalColors.red,
            onTap: () => _rejectFlow(doc),
          ),
        ],
      );

  Widget _cards() => Column(
        children: [
          for (final doc in _pending)
            Container(
              margin: const EdgeInsets.only(bottom: 14),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: PortalColors.page,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: PortalColors.line),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${doc['name'] ?? ''}',
                                style: const TextStyle(
                                    fontSize: 15, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                            const SizedBox(height: 2),
                            Text('${doc['email'] ?? ''}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 11.5, color: PortalColors.body)),
                          ],
                        ),
                      ),
                      _specPill('${doc['specialization'] ?? 'General'}'),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _metaRow(
                    LucideIcons.shieldCheck,
                    '${doc['pmdcNumber'] ?? ''}'.isEmpty
                        ? (doc['hasLicenseFile'] == true ? 'LICENSE' : '—')
                        : '${doc['pmdcNumber']}'.toUpperCase(),
                  ),
                  _metaRow(
                    LucideIcons.mapPin,
                    '${doc['clinicName'] ?? ''}'.isEmpty
                        ? 'Not Set'.tr
                        : '${doc['clinicName']}, ${doc['city'] ?? ''}',
                  ),
                  _metaRow(LucideIcons.calendarDays, fmtAdminDate(doc['createdAt'])),
                  const SizedBox(height: 6),
                  _licenseCell(doc, doc['hasLicenseFile'] == true, '${doc['pmdcNumber'] ?? ''}'),
                  const SizedBox(height: 14),
                  _actions(doc, compact: false),
                ],
              ),
            ),
        ],
      );

  Widget _metaRow(IconData icon, String text) => Padding(
        padding: const EdgeInsets.only(bottom: 7),
        child: Row(
          children: [
            Icon(icon, size: 13, color: PortalColors.muted),
            const SizedBox(width: 7),
            Expanded(
              child: Text(text,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
            ),
          ],
        ),
      );
}

// ── Small widgets ────────────────────────────────────────────────

class _QuickTile extends StatelessWidget {
  const _QuickTile({required this.tile});

  final (String, String, IconData, List<Color>, String) tile;

  @override
  Widget build(BuildContext context) {
    final (label, sub, icon, colors, path) = tile;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(24),
        onTap: () => context.go(path),
        child: Ink(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 22),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: colors),
            borderRadius: BorderRadius.circular(24),
            boxShadow: [
              BoxShadow(color: colors.first.withValues(alpha: 0.28), blurRadius: 18, offset: const Offset(0, 9)),
            ],
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(label.tr.toUpperCase(),
                        style: const TextStyle(
                            fontSize: 14, fontWeight: FontWeight.w900, letterSpacing: 0.4, color: Colors.white)),
                    const SizedBox(height: 3),
                    Text(sub.tr.toUpperCase(),
                        style: TextStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1,
                            color: Colors.white.withValues(alpha: 0.8))),
                  ],
                ),
              ),
              Icon(icon, size: 30, color: Colors.white.withValues(alpha: 0.4)),
            ],
          ),
        ),
      ),
    );
  }
}

class _ActionBtn extends StatelessWidget {
  const _ActionBtn({required this.label, required this.color, required this.onTap});

  final String label;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color,
      borderRadius: BorderRadius.circular(11),
      child: InkWell(
        borderRadius: BorderRadius.circular(11),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 9),
          child: Text(label.toUpperCase(),
              style: const TextStyle(
                  fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1.2, color: Colors.white)),
        ),
      ),
    );
  }
}

class _LicenseBtn extends StatelessWidget {
  const _LicenseBtn({required this.icon, required this.label, required this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 3),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(5),
              decoration: BoxDecoration(
                color: PortalColors.blue.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, size: 12, color: PortalColors.blue),
            ),
            const SizedBox(width: 5),
            Text(label,
                style: const TextStyle(
                    fontSize: 11.5, fontWeight: FontWeight.w800, color: PortalColors.blue)),
          ],
        ),
      ),
    );
  }
}

class _PulseDot extends StatefulWidget {
  const _PulseDot();

  @override
  State<_PulseDot> createState() => _PulseDotState();
}

class _PulseDotState extends State<_PulseDot> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  )..repeat(reverse: true);

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: Tween(begin: 0.35, end: 1.0).animate(_c),
      child: Container(
        width: 7,
        height: 7,
        decoration: const BoxDecoration(color: PortalColors.green, shape: BoxShape.circle),
      ),
    );
  }
}

class _MessageBox extends StatelessWidget {
  const _MessageBox({required this.text, required this.error});

  final String text;
  final bool error;

  @override
  Widget build(BuildContext context) {
    final color = error ? PortalColors.red : PortalColors.green;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withValues(alpha: 0.25)),
      ),
      child: Row(
        children: [
          Icon(error ? LucideIcons.circleX : LucideIcons.circleCheck, size: 19, color: color),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text,
                style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: color)),
          ),
        ],
      ),
    );
  }
}

/// Static skeleton rows (no shimmer — matches the app's other screens).
class _Skeleton extends StatelessWidget {
  const _Skeleton();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < 3; i++)
            Container(
              height: 92,
              margin: const EdgeInsets.only(bottom: 14),
              decoration: BoxDecoration(
                color: PortalColors.line,
                borderRadius: BorderRadius.circular(24),
              ),
            ),
        ],
      ),
    );
  }
}

class _TableSkeleton extends StatelessWidget {
  const _TableSkeleton();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          height: 44,
          margin: const EdgeInsets.only(bottom: 10),
          decoration: BoxDecoration(color: PortalColors.ink, borderRadius: BorderRadius.circular(16)),
        ),
        for (var i = 0; i < 5; i++)
          Container(
            height: 54,
            margin: const EdgeInsets.only(bottom: 8),
            decoration: BoxDecoration(
              color: PortalColors.line,
              borderRadius: BorderRadius.circular(12),
            ),
          ),
      ],
    );
  }
}
