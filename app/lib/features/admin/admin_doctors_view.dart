import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_doctor_modals.dart';
import 'admin_repository.dart';
import 'admin_shell.dart';

/// The Professional Network page (web: AdminDoctors.jsx): every doctor
/// with search, status filter, edit, suspend, elite and delete.
class AdminDoctorsView extends ConsumerStatefulWidget {
  const AdminDoctorsView({super.key});

  @override
  ConsumerState<AdminDoctorsView> createState() => _AdminDoctorsViewState();
}

class _AdminDoctorsViewState extends ConsumerState<AdminDoctorsView> {
  List<Map<String, dynamic>> _doctors = [];
  bool _loading = true;
  String? _error;
  String? _message;
  bool _messageError = false;
  String _search = '';
  String _status = 'all';
  String? _suspendingId;
  Timer? _debounce;
  Timer? _messageTimer;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _debounce?.cancel();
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
      final rows = await ref
          .read(adminRepositoryProvider)
          .allDoctors(status: _status == 'all' ? '' : _status, search: _search);
      if (!mounted) return;
      setState(() {
        _doctors = rows;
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

  void _onSearch(String value) {
    _search = value;
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      if (mounted) _load();
    });
  }

  void _onStatus(String value) {
    setState(() => _status = value);
    _load();
  }

  // ── Actions ────────────────────────────────────────────────

  Future<void> _toggleSuspend(Map<String, dynamic> doc) async {
    setState(() => _suspendingId = '${doc['_id']}');
    final action = doc['isSuspended'] == true ? 'unsuspend' : 'suspend';
    try {
      await ref.read(adminRepositoryProvider).suspendDoctor('${doc['_id']}');
      _flash('Doctor ${doc['name']} ${action}ed successfully');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    } finally {
      if (mounted) setState(() => _suspendingId = null);
    }
  }

  Future<void> _toggleElite(Map<String, dynamic> doc) async {
    final action = doc['isElite'] == true ? 'removed from' : 'promoted to';
    try {
      await ref.read(adminRepositoryProvider).toggleEliteDoctor('${doc['_id']}');
      _flash('Doctor ${doc['name']} $action Highly Recommended');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  Future<void> _viewDetails(String id) async {
    try {
      final full = await ref.read(adminRepositoryProvider).doctorDetails(id);
      if (full.isEmpty || !mounted) return;
      await showAdminDoctorFullDetails(
        context,
        ref,
        doctor: full,
        onElite: () => _toggleElite(full),
        onDelete: () {
          Navigator.pop(context);
          _deleteFlow(full);
        },
      );
    } on ApiException catch (e) {
      if (mounted) _flash(e.message, error: true);
    }
  }

  Future<void> _deleteFlow(Map<String, dynamic> doc) async {
    final code = await showAdminDeleteDialog(context, name: '${doc['name']}');
    if (code == null || code.isEmpty || !mounted) {
      if (code != null && code.isEmpty) _flash('Please enter the admin security code.', error: true);
      return;
    }
    try {
      await ref.read(adminRepositoryProvider).deleteDoctor('${doc['_id']}', adminCode: code);
      _flash('Doctor removed successfully!');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  Future<void> _edit(Map<String, dynamic> doc) async {
    final updated = await showAdminEditDoctor(context, doctor: doc);
    if (updated == null || !mounted) return;
    try {
      await ref.read(adminRepositoryProvider).updateDoctor('${doc['_id']}', updated);
      _flash('Doctor updated successfully!');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  // ── Build ──────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    if (_doctors.isEmpty && _loading) return const Center(child: _Skeleton());
    if (_error != null && _doctors.isEmpty) {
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
                    AdminMessage(text: _message!, error: _messageError),
                    const SizedBox(height: 14),
                  ],
                  _header(),
                  const SizedBox(height: 24),
                  _filters(),
                  const SizedBox(height: 22),
                  if (_loading)
                    const _TableSkeleton()
                  else if (_doctors.isEmpty)
                    _empty()
                  else if (w >= 1240)
                    _table()
                  else
                    _cards(),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _header() => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Professional Network'.tr,
              style: const TextStyle(
                  fontSize: 34, fontWeight: FontWeight.w900, color: PortalColors.ink, letterSpacing: -0.5)),
          const SizedBox(height: 5),
          Text('MANAGEMENT PORTAL FOR VERIFIED DOCTORS'.tr,
              style: const TextStyle(
                  fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 2.4, color: PortalColors.muted)),
        ],
      );

  Widget _filters() => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: PortalColors.line),
        ),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                onChanged: _onSearch,
                decoration: InputDecoration(
                  hintText: 'Search by name, email, or PMDC number...'.tr,
                  hintStyle: const TextStyle(fontSize: 13.5, color: PortalColors.muted),
                  prefixIcon: const Icon(LucideIcons.search, size: 18, color: PortalColors.muted),
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                  filled: true,
                  fillColor: PortalColors.page,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: PortalColors.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: PortalColors.border),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: PortalColors.blue, width: 1.6),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Container(
              padding: const EdgeInsets.only(left: 12, right: 8),
              decoration: BoxDecoration(
                color: PortalColors.page,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: PortalColors.border),
              ),
              child: DropdownButton<String>(
                value: _status,
                underline: const SizedBox.shrink(),
                icon: const Icon(LucideIcons.chevronDown, size: 16, color: PortalColors.body),
                style: const TextStyle(
                    fontSize: 13.5, fontWeight: FontWeight.w700, color: PortalColors.ink),
                items: [
                  DropdownMenuItem(value: 'all', child: Text('All Status'.tr)),
                  DropdownMenuItem(value: 'pending', child: Text('Pending'.tr)),
                  DropdownMenuItem(value: 'approved', child: Text('Approved'.tr)),
                  DropdownMenuItem(value: 'rejected', child: Text('Rejected'.tr)),
                ],
                onChanged: (v) {
                  if (v != null) _onStatus(v);
                },
              ),
            ),
          ],
        ),
      );

  Widget _empty() => Container(
        padding: const EdgeInsets.symmetric(vertical: 56),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: PortalColors.line),
        ),
        child: Column(
          children: [
            const Icon(LucideIcons.userX, size: 48, color: PortalColors.muted),
            const SizedBox(height: 14),
            Text('No doctors found'.tr,
                style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
          ],
        ),
      );

  // ── Table ──────────────────────────────────────────────────

  static const _headers = [
    'Medical Professional',
    'Specialization',
    'Verification',
    'Email Contact',
    'Joined Date',
    'Consultation Fee',
    'Actions',
  ];
  static const _flex = [3.2, 2.0, 1.7, 2.4, 1.5, 1.5, 5.0];

  Widget _table() => Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: PortalColors.line),
        ),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 1240),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  color: PortalColors.page,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  child: Row(
                    children: [
                      for (var i = 0; i < _headers.length; i++)
                        Expanded(
                          flex: _flex[i].round(),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 14),
                            child: Text(
                              _headers[i].tr.toUpperCase(),
                              style: const TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.3,
                                color: Color(0x990F172A),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
                const Divider(height: 1, color: PortalColors.line),
                for (final doc in _doctors) _tableRow(doc),
              ],
            ),
          ),
        ),
      );

  Widget _tableRow(Map<String, dynamic> doc) {
    final pmdc = '${doc['pmdcNumber'] ?? ''}';
    final hasFile = doc['hasLicenseFile'] == true;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14),
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: PortalColors.line))),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _cell(0, Row(
            children: [
              _avatar(doc, size: 38),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${doc['name'] ?? ''}',
                        style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: PortalColors.ink)),
                    const SizedBox(height: 2),
                    Text(
                      pmdc.isNotEmpty
                          ? pmdc
                          : (hasFile ? 'License Provided'.tr : 'N/A'.tr),
                      style: const TextStyle(fontSize: 11.5, color: PortalColors.body),
                    ),
                  ],
                ),
              ),
            ],
          )),
          _cell(1, Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${doc['specialization'] ?? ''}',
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: PortalColors.ink)),
              const SizedBox(height: 2),
              Text('${doc['experience'] ?? 0} years'.tr,
                  style: const TextStyle(fontSize: 11.5, color: PortalColors.body)),
            ],
          )),
          _cell(2, _statusPill('${doc['verificationStatus'] ?? 'pending'}')),
          _cell(3, Text('${doc['email'] ?? ''}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 12.5, color: PortalColors.body))),
          _cell(4, Text(fmtAdminDate(doc['createdAt']),
              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body))),
          _cell(5, Text('PKR ${doc['consultationFee'] ?? 500}',
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: PortalColors.blue))),
          _cell(6, _rowActions(doc)),
        ],
      ),
    );
  }

  Widget _cell(int i, Widget child) => Expanded(
        flex: _flex[i].round(),
        child: Padding(padding: const EdgeInsets.symmetric(horizontal: 14), child: child),
      );

  Widget _avatar(Map<String, dynamic> doc, {double size = 38}) {
    final name = '${doc['name'] ?? ''}';
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: PortalColors.blue.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(size * 0.3),
      ),
      child: Text(
        name.isEmpty ? '?' : name.characters.first.toUpperCase(),
        style: TextStyle(
            color: PortalColors.blue, fontWeight: FontWeight.w900, fontSize: size * 0.4),
      ),
    );
  }

  Widget _statusPill(String status) {
    final (color, icon) = switch (status) {
      'approved' => (const Color(0xFF16A34A), LucideIcons.userCheck),
      'rejected' => (PortalColors.red, LucideIcons.userX),
      _ => (const Color(0xFFD97706), LucideIcons.clock),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.11),
        borderRadius: BorderRadius.circular(99),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 11, color: color),
          const SizedBox(width: 4),
          Text(status.tr,
              style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w900, color: color)),
        ],
      ),
    );
  }

  Widget _rowActions(Map<String, dynamic> doc) => Wrap(
        spacing: 7,
        runSpacing: 7,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          _ActionChip(
            icon: LucideIcons.pencil,
            label: 'Edit'.tr,
            onTap: () => _edit(doc),
          ),
          _ActionChip(
            icon: LucideIcons.eye,
            label: 'View'.tr,
            onTap: () => _viewDetails('${doc['_id']}'),
          ),
          _ActionChip(
            icon: doc['isSuspended'] == true ? LucideIcons.shield : LucideIcons.shieldOff,
            iconColor: doc['isSuspended'] == true ? PortalColors.green : PortalColors.amber,
            label: _suspendingId == '${doc['_id']}'
                ? 'Updating'.tr
                : (doc['isSuspended'] == true ? 'Unsuspend'.tr : 'Suspend'.tr),
            onTap: _suspendingId == '${doc['_id']}' ? null : () => _toggleSuspend(doc),
          ),
          _ActionChip(
            icon: LucideIcons.award,
            iconColor: PortalColors.amber,
            label: doc['isElite'] == true ? 'Elite Off'.tr : 'Elite On'.tr,
            onTap: () => _toggleElite(doc),
          ),
          _ActionChip(
            icon: LucideIcons.trash2,
            label: 'Delete'.tr,
            danger: true,
            onTap: () => _deleteFlow(doc),
          ),
        ],
      );

  // ── Cards (narrow) ─────────────────────────────────────────

  Widget _cards() => Column(
        children: [
          for (final doc in _doctors)
            Container(
              margin: const EdgeInsets.only(bottom: 14),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: PortalColors.line),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      _avatar(doc, size: 44),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${doc['name'] ?? ''}',
                                style: const TextStyle(
                                    fontSize: 15, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                            const SizedBox(height: 2),
                            Text('${doc['specialization'] ?? ''} · ${doc['experience'] ?? 0} years'.tr,
                                style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                          ],
                        ),
                      ),
                      _statusPill('${doc['verificationStatus'] ?? 'pending'}'),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(children: [
                    const Icon(LucideIcons.mail, size: 13, color: PortalColors.muted),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text('${doc['email'] ?? ''}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                              fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
                    ),
                  ]),
                  const SizedBox(height: 6),
                  Row(children: [
                    const Icon(LucideIcons.calendarDays, size: 13, color: PortalColors.muted),
                    const SizedBox(width: 7),
                    Text(fmtAdminDate(doc['createdAt']),
                        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
                    const Spacer(),
                    Text('PKR ${doc['consultationFee'] ?? 500}',
                        style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: PortalColors.blue)),
                  ]),
                  const SizedBox(height: 14),
                  _rowActions(doc),
                ],
              ),
            ),
        ],
      );
}

// ── Details modal (rich, web: AdminDoctors showDetailsModal) ─────

/// The full doctor sheet: status boxes, clinic locations with timings,
/// bio, verification documents and the permanent-delete danger zone.
Future<void> showAdminDoctorFullDetails(
  BuildContext context,
  WidgetRef ref, {
  required Map<String, dynamic> doctor,
  required Future<void> Function() onElite,
  required VoidCallback onDelete,
}) {
  return showDialog<void>(
    context: context,
    builder: (ctx) => _FullDetailsDialog(
      doctor: doctor,
      ref: ref,
      onElite: onElite,
      onDelete: onDelete,
    ),
  );
}

class _FullDetailsDialog extends StatelessWidget {
  const _FullDetailsDialog({
    required this.doctor,
    required this.ref,
    required this.onElite,
    required this.onDelete,
  });

  final Map<String, dynamic> doctor;
  final WidgetRef ref;
  final Future<void> Function() onElite;
  final VoidCallback onDelete;

  String _s(String key) {
    final v = doctor[key];
    if (v == null || '$v'.trim().isEmpty) return '—';
    return '$v';
  }

  @override
  Widget build(BuildContext context) {
    final status = '${doctor['verificationStatus'] ?? 'pending'}';
    final clinics = (doctor['clinics'] as List? ?? const [])
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
    final active = clinics.where((c) => c['isDeleted'] != true).length;
    final doc = doctor['verificationDocument'];
    final docMap = doc is Map ? Map<String, dynamic>.from(doc) : null;
    final hasFile = doctor['hasLicenseFile'] == true;

    return Dialog(
      backgroundColor: Colors.white,
      insetPadding: const EdgeInsets.all(18),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 780, maxHeight: 760),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Gradient header
            Container(
              padding: const EdgeInsets.fromLTRB(20, 16, 12, 16),
              decoration: const BoxDecoration(
                gradient: LinearGradient(colors: [Color(0xFF2563EB), Color(0xFF1D4ED8)]),
                borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
              ),
              child: Row(
                children: [
                  Container(
                    width: 50,
                    height: 50,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.18),
                      shape: BoxShape.circle,
                    ),
                    child: Text(
                      _s('name') == '—' ? '?' : _s('name').characters.first.toUpperCase(),
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 20),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_s('name'),
                            style: const TextStyle(
                                fontSize: 18, fontWeight: FontWeight.w700, color: Colors.white)),
                        const SizedBox(height: 3),
                        Text(
                          '${_s('specialization')} • ${_s('experience')} Years Exp.'.toUpperCase(),
                          style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1,
                              color: Colors.white.withValues(alpha: 0.85)),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close',
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(LucideIcons.circleX, color: Color(0xFFBFDBFE), size: 26),
                  ),
                ],
              ),
            ),
            // Body
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(22),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 14,
                      runSpacing: 14,
                      children: [
                        _InfoBox(
                          label: 'Account Status'.tr,
                          child: _StatusBadge(status: status),
                        ),
                        _InfoBox(
                          label: 'PMDC Number'.tr,
                          child: Text(
                            _s('pmdcNumber') != '—'
                                ? _s('pmdcNumber')
                                : (hasFile ? 'License Attached'.tr : 'N/A'.tr),
                            style: const TextStyle(
                                fontSize: 13.5, fontWeight: FontWeight.w700, color: PortalColors.ink),
                          ),
                        ),
                        _InfoBox(
                          label: 'Contact'.tr,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(_s('email'),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.ink)),
                              const SizedBox(height: 3),
                              Text(_s('phone'),
                                  style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                            ],
                          ),
                        ),
                        _InfoBox(
                          label: 'Recommendation'.tr,
                          child: SizedBox(
                            width: double.infinity,
                            child: FilledButton(
                              onPressed: () => onElite(),
                              style: FilledButton.styleFrom(
                                backgroundColor: doctor['isElite'] == true
                                    ? PortalColors.amber
                                    : Colors.white,
                                foregroundColor: doctor['isElite'] == true
                                    ? Colors.white
                                    : PortalColors.muted,
                                side: doctor['isElite'] == true
                                    ? null
                                    : const BorderSide(color: PortalColors.border),
                                elevation: 0,
                                padding:
                                    const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(10)),
                              ),
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Icon(LucideIcons.award, size: 15),
                                  const SizedBox(width: 6),
                                  Text(
                                    (doctor['isElite'] == true
                                            ? 'Highly Recommended'
                                            : 'Promote to Elite')
                                        .tr,
                                    style: const TextStyle(
                                        fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.8),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    Row(
                      children: [
                        Container(width: 4, height: 20, color: PortalColors.blue),
                        const SizedBox(width: 9),
                        Text('Clinic Locations'.tr,
                            style: const TextStyle(
                                fontSize: 16, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                        const Spacer(),
                        _countChip('Total: ${clinics.length}', PortalColors.blue),
                        const SizedBox(width: 6),
                        _countChip('Active: $active', PortalColors.green),
                        const SizedBox(width: 6),
                        _countChip('Disabled: ${clinics.length - active}', PortalColors.red),
                      ],
                    ),
                    const SizedBox(height: 14),
                    if (clinics.isEmpty)
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(vertical: 30),
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: PortalColors.page,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: PortalColors.border),
                        ),
                        child: Text('No clinics found for this doctor.'.tr,
                            style: const TextStyle(fontSize: 13, color: PortalColors.body)),
                      )
                    else
                      for (final clinic in clinics) _clinicCard(clinic),
                    const SizedBox(height: 24),
                    Wrap(
                      spacing: 20,
                      runSpacing: 18,
                      children: [
                        SizedBox(
                          width: 340,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              _sectionLabel('Professional Bio'.tr),
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(15),
                                decoration: BoxDecoration(
                                  color: PortalColors.page,
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(color: PortalColors.line),
                                ),
                                child: Text(
                                  '${doctor['bio'] ?? ''}'.isEmpty
                                      ? 'No biography provided.'.tr
                                      : '${doctor['bio']}',
                                  style: const TextStyle(
                                      fontSize: 13, color: PortalColors.body, height: 1.55),
                                ),
                              ),
                            ],
                          ),
                        ),
                        SizedBox(
                          width: 340,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              _sectionLabel('Verification Documents'.tr),
                              Container(
                                padding: const EdgeInsets.all(15),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(color: PortalColors.border),
                                ),
                                child: hasFile
                                    ? Row(
                                        children: [
                                          Container(
                                            padding: const EdgeInsets.all(9),
                                            decoration: BoxDecoration(
                                              color: PortalColors.blue.withValues(alpha: 0.1),
                                              borderRadius: BorderRadius.circular(10),
                                            ),
                                            child: const Icon(LucideIcons.fileDown,
                                                size: 19, color: PortalColors.blue),
                                          ),
                                          const SizedBox(width: 11),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text('Medical License'.tr,
                                                    style: const TextStyle(
                                                        fontSize: 13,
                                                        fontWeight: FontWeight.w800,
                                                        color: PortalColors.ink)),
                                                const SizedBox(height: 2),
                                                Text(
                                                  '${docMap?['filename'] ?? 'License Document'}',
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                  style: const TextStyle(
                                                      fontSize: 11, color: PortalColors.body),
                                                ),
                                              ],
                                            ),
                                          ),
                                          IconButton(
                                            tooltip: 'View Document',
                                            onPressed: () => viewAdminLicense(
                                                context, ref, doctor),
                                            icon: const Icon(LucideIcons.eye,
                                                size: 18, color: PortalColors.body),
                                          ),
                                          IconButton(
                                            tooltip: 'Download',
                                            onPressed: () => downloadAdminLicense(
                                                context, ref, doctor),
                                            icon: const Icon(LucideIcons.fileDown,
                                                size: 18, color: PortalColors.blue),
                                          ),
                                        ],
                                      )
                                    : _s('pmdcNumber') != '—'
                                        ? Column(
                                            children: [
                                              Text('Verified via PMDC Number'.tr,
                                                  style: const TextStyle(
                                                      fontSize: 12.5, color: PortalColors.body)),
                                              const SizedBox(height: 5),
                                              Text(_s('pmdcNumber'),
                                                  style: const TextStyle(
                                                      fontSize: 13,
                                                      fontWeight: FontWeight.w800,
                                                      color: PortalColors.ink)),
                                            ],
                                          )
                                        : Text('No Verification Provided'.tr,
                                            style: const TextStyle(
                                                fontSize: 12.5,
                                                fontWeight: FontWeight.w700,
                                                color: PortalColors.red)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 26),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        onPressed: onDelete,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: PortalColors.red,
                          side: BorderSide(color: PortalColors.red.withValues(alpha: 0.4)),
                          backgroundColor: PortalColors.red.withValues(alpha: 0.06),
                          padding: const EdgeInsets.symmetric(vertical: 15),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        icon: const Icon(LucideIcons.trash2, size: 17),
                        label: Text('Delete This Doctor Permanently'.tr.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1.2)),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _clinicCard(Map<String, dynamic> clinic) {
    final disabled = clinic['isDeleted'] == true;
    final timings = clinic['timings'];
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: disabled ? PortalColors.page : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: disabled ? PortalColors.border : PortalColors.blue.withValues(alpha: 0.18),
        ),
      ),
      child: Opacity(
        opacity: disabled ? 0.7 : 1,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Text(
                        '${clinic['clinicName'] ?? ''}'.isEmpty
                            ? 'Clinic'.tr
                            : '${clinic['clinicName']}',
                        style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w900,
                            color: disabled ? PortalColors.body : PortalColors.blue),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                        decoration: BoxDecoration(
                          color: (disabled ? PortalColors.red : PortalColors.green)
                              .withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          (disabled ? 'Disabled' : 'Active').tr.toUpperCase(),
                          style: TextStyle(
                              fontSize: 8.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1,
                              color: disabled ? PortalColors.red : const Color(0xFF16A34A)),
                        ),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text('PKR ${clinic['consultationFee'] ?? 0}',
                        style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w900,
                            color: disabled ? PortalColors.body : const Color(0xFF16A34A))),
                    Text('FEE'.tr,
                        style: const TextStyle(
                            fontSize: 8.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.2,
                            color: PortalColors.muted)),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 13),
            _clinicRow('Address'.tr,
                '${clinic['address'] ?? ''}, ${clinic['city'] ?? ''}'),
            const SizedBox(height: 9),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 74,
                  child: Text('Timings'.tr,
                      style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.6,
                          color: PortalColors.muted)),
                ),
                Expanded(child: _timings(timings)),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _timings(Object? timings) {
    if (timings is! Map || timings.isEmpty) {
      return Text('Not Acceptable'.tr,
          style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: PortalColors.muted));
    }
    final days = <String>[
      'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
    ];
    final entries = <MapEntry<String, dynamic>>[];
    for (final day in days) {
      final v = timings[day] ?? timings[day.substring(0, 3)];
      if (v is Map && v['isAvailable'] == true) {
        entries.add(MapEntry(day, v));
      }
    }
    if (entries.isEmpty) {
      return Text('Not Acceptable'.tr,
          style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: PortalColors.muted));
    }
    return Column(
      children: [
        for (final e in entries)
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: Row(
              children: [
                SizedBox(
                  width: 92,
                  child: Text(e.key,
                      style: const TextStyle(
                          fontSize: 11.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
                ),
                Expanded(
                  child: Text('${e.value['start']} - ${e.value['end']}',
                      style: const TextStyle(
                          fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.ink)),
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _clinicRow(String label, String value) => Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 74,
            child: Text(label,
                style: const TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.6,
                    color: PortalColors.muted)),
          ),
          Expanded(
            child: Text(value,
                style: const TextStyle(
                    fontSize: 12.5, fontWeight: FontWeight.w600, color: PortalColors.ink)),
          ),
        ],
      );

  Widget _sectionLabel(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 9),
        child: Row(
          children: [
            Container(width: 3, height: 14, color: PortalColors.border),
            const SizedBox(width: 8),
            Text(text.toUpperCase(),
                style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.2,
                    color: PortalColors.ink)),
          ],
        ),
      );

  Widget _countChip(String text, Color color) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(7),
        ),
        child: Text(text,
            style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: color)),
      );
}

class _InfoBox extends StatelessWidget {
  const _InfoBox({required this.label, required this.child});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 172,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: PortalColors.page,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label.toUpperCase(),
              style: const TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.1,
                  color: PortalColors.muted)),
          const SizedBox(height: 9),
          child,
        ],
      ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final (color, icon) = switch (status) {
      'approved' => (const Color(0xFF16A34A), LucideIcons.userCheck),
      'rejected' => (PortalColors.red, LucideIcons.userX),
      _ => (const Color(0xFFD97706), LucideIcons.clock),
    };
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: color),
        const SizedBox(width: 6),
        Text(status.tr,
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: color)),
      ],
    );
  }
}

// ── Delete confirmation (admin secret key) ───────────────────────

/// Returns the entered admin secret key, or null when cancelled.
Future<String?> showAdminDeleteDialog(BuildContext context, {required String name}) {
  return showDialog<String>(
    context: context,
    builder: (ctx) {
      final controller = TextEditingController();
      return Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 440),
          child: Padding(
            padding: const EdgeInsets.all(26),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: PortalColors.red.withValues(alpha: 0.12),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(LucideIcons.trash2, size: 30, color: PortalColors.red),
                ),
                const SizedBox(height: 16),
                Text('Confirm Account Deletion'.tr,
                    style: const TextStyle(
                        fontSize: 19, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                const SizedBox(height: 10),
                RichText(
                  textAlign: TextAlign.center,
                  text: TextSpan(
                    style: const TextStyle(fontSize: 13.5, color: PortalColors.body, height: 1.5),
                    children: [
                      TextSpan(text: 'Are you sure you want to permanently remove '.tr),
                      TextSpan(
                          text: name,
                          style: const TextStyle(fontWeight: FontWeight.w900, color: PortalColors.ink)),
                      TextSpan(text: '? This process cannot be undone.'.tr),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                Align(
                  alignment: Alignment.centerLeft,
                  child: Text('Admin Secret Key'.tr.toUpperCase(),
                      style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.2,
                          color: PortalColors.body)),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: controller,
                  obscureText: true,
                  decoration: InputDecoration(
                    hintText: 'Enter the admin secret key...'.tr,
                    hintStyle: const TextStyle(fontSize: 13, color: PortalColors.muted),
                    prefixIcon: const Icon(LucideIcons.keyRound, size: 17, color: PortalColors.red),
                    isDense: true,
                    contentPadding:
                        const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
                    filled: true,
                    fillColor: PortalColors.page,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(13),
                      borderSide: BorderSide(color: PortalColors.red.withValues(alpha: 0.3)),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(13),
                      borderSide: BorderSide(color: PortalColors.red.withValues(alpha: 0.3)),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(13),
                      borderSide: const BorderSide(color: PortalColors.red, width: 1.6),
                    ),
                  ),
                ),
                const SizedBox(height: 22),
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    TextButton(
                      onPressed: () => Navigator.pop(ctx),
                      style: TextButton.styleFrom(foregroundColor: PortalColors.body),
                      child: Text('Cancel'.tr,
                          style:
                              const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                    ),
                    const SizedBox(width: 8),
                    FilledButton.icon(
                      onPressed: () => Navigator.pop(ctx, controller.text.trim()),
                      style: FilledButton.styleFrom(
                        backgroundColor: PortalColors.red,
                        padding:
                            const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
                        shape:
                            RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
                      ),
                      icon: const Icon(LucideIcons.trash2, size: 16),
                      label: Text('Delete Permanently'.tr,
                          style: const TextStyle(
                              fontWeight: FontWeight.w900, fontSize: 13.5)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      );
    },
  );
}

// ── Edit modal (web: Edit Professional) ──────────────────────────

/// Returns the updated fields, or null when cancelled.
Future<Map<String, dynamic>?> showAdminEditDoctor(
  BuildContext context, {
  required Map<String, dynamic> doctor,
}) {
  return showDialog<Map<String, dynamic>>(
    context: context,
    builder: (ctx) => _EditDoctorDialog(doctor: doctor),
  );
}

class _EditDoctorDialog extends StatefulWidget {
  const _EditDoctorDialog({required this.doctor});

  final Map<String, dynamic> doctor;

  @override
  State<_EditDoctorDialog> createState() => _EditDoctorDialogState();
}

class _EditDoctorDialogState extends State<_EditDoctorDialog> {
  late final TextEditingController _name;
  late final TextEditingController _email;
  late final TextEditingController _spec;
  late final TextEditingController _pmdc;
  late final TextEditingController _phone;
  late final TextEditingController _exp;
  late final TextEditingController _city;
  late final TextEditingController _fee;
  late String _status;

  @override
  void initState() {
    super.initState();
    final d = widget.doctor;
    _name = TextEditingController(text: '${d['name'] ?? ''}');
    _email = TextEditingController(text: '${d['email'] ?? ''}');
    _spec = TextEditingController(text: '${d['specialization'] ?? ''}');
    _pmdc = TextEditingController(text: '${d['pmdcNumber'] ?? ''}');
    _phone = TextEditingController(text: '${d['phone'] ?? ''}');
    _exp = TextEditingController(text: '${d['experience'] ?? ''}');
    _city = TextEditingController(text: '${d['city'] ?? ''}');
    _fee = TextEditingController(text: '${d['consultationFee'] ?? ''}');
    _status = '${d['verificationStatus'] ?? 'pending'}';
  }

  @override
  void dispose() {
    for (final c in [_name, _email, _spec, _pmdc, _phone, _exp, _city, _fee]) {
      c.dispose();
    }
    super.dispose();
  }

  void _save() {
    if (_name.text.trim().isEmpty || _email.text.trim().isEmpty) return;
    Navigator.pop(context, <String, dynamic>{
      'name': _name.text.trim(),
      'email': _email.text.trim(),
      'specialization': _spec.text.trim(),
      'pmdcNumber': _pmdc.text.trim(),
      'phone': _phone.text.trim(),
      'experience': _exp.text.trim(),
      'city': _city.text.trim(),
      'consultationFee': _fee.text.trim(),
      'verificationStatus': _status,
    });
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.white,
      insetPadding: const EdgeInsets.all(18),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(26)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640, maxHeight: 780),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.fromLTRB(22, 18, 12, 18),
              decoration: const BoxDecoration(
                border: Border(bottom: BorderSide(color: PortalColors.line)),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: PortalColors.blue.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(LucideIcons.pencil, size: 19, color: PortalColors.blue),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Edit Professional'.tr,
                            style: const TextStyle(
                                fontSize: 19, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                        Text('MAINTAIN SYSTEM DATA ACCURACY'.tr,
                            style: const TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.4,
                                color: PortalColors.muted)),
                      ],
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close',
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(LucideIcons.x, size: 21, color: PortalColors.body),
                  ),
                ],
              ),
            ),
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(22),
                child: Column(
                  children: [
                    Wrap(
                      spacing: 16,
                      runSpacing: 16,
                      children: [
                        _field('Full Name'.tr, _name, width: 280),
                        _field('Email Address'.tr, _email, width: 280, email: true),
                        _field('Specialization'.tr, _spec, width: 280),
                        _field('PMDC Number'.tr, _pmdc, width: 280),
                        _field('Contact Phone'.tr, _phone, width: 280, phone: true),
                        _field('Experience (Years)'.tr, _exp, width: 280, number: true),
                        _field('City'.tr, _city, width: 280),
                        _field('Consultation Fee (PKR)'.tr, _fee, width: 280, number: true),
                        SizedBox(
                          width: 280,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Account Status'.tr.toUpperCase(),
                                  style: const TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 1.2,
                                      color: PortalColors.body)),
                              const SizedBox(height: 7),
                              DropdownButtonFormField<String>(
                                initialValue: _status,
                                style: const TextStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w700,
                                    color: PortalColors.ink),
                                decoration: InputDecoration(
                                  isDense: true,
                                  contentPadding: const EdgeInsets.symmetric(
                                      horizontal: 14, vertical: 14),
                                  filled: true,
                                  fillColor: PortalColors.page,
                                  border: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(13),
                                    borderSide:
                                        const BorderSide(color: PortalColors.border),
                                  ),
                                  enabledBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(13),
                                    borderSide:
                                        const BorderSide(color: PortalColors.border),
                                  ),
                                ),
                                items: [
                                  DropdownMenuItem(value: 'pending', child: Text('Pending'.tr)),
                                  DropdownMenuItem(value: 'approved', child: Text('Approved'.tr)),
                                  DropdownMenuItem(value: 'rejected', child: Text('Rejected'.tr)),
                                ],
                                onChanged: (v) =>
                                    setState(() => _status = v ?? 'pending'),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 26),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        TextButton(
                          onPressed: () => Navigator.pop(context),
                          style: TextButton.styleFrom(foregroundColor: PortalColors.body),
                          child: Text('Cancel'.tr,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w800, fontSize: 13.5)),
                        ),
                        const SizedBox(width: 10),
                        FilledButton.icon(
                          onPressed: _save,
                          style: FilledButton.styleFrom(
                            backgroundColor: PortalColors.blue,
                            padding: const EdgeInsets.symmetric(
                                horizontal: 20, vertical: 14),
                            shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(13)),
                          ),
                          icon: const Icon(LucideIcons.save, size: 16),
                          label: Text('Save Changes'.tr,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w900, fontSize: 13.5)),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _field(
    String label,
    TextEditingController controller, {
    required double width,
    bool email = false,
    bool phone = false,
    bool number = false,
  }) =>
      SizedBox(
        width: width,
        child: CustomTextField(
          label: label,
          controller: controller,
          keyboardType: email
              ? TextInputType.emailAddress
              : phone
                  ? TextInputType.phone
                  : number
                      ? TextInputType.number
                      : TextInputType.text,
        ),
      );
}

// ── Shared small widgets ─────────────────────────────────────────

class _ActionChip extends StatelessWidget {
  const _ActionChip({
    required this.icon,
    required this.label,
    required this.onTap,
    this.iconColor,
    this.danger = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onTap;
  final Color? iconColor;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    final color = danger ? PortalColors.red : PortalColors.body;
    final enabled = onTap != null;
    return Opacity(
      opacity: enabled ? 1 : 0.55,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(11),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(11),
            border: Border.all(color: danger ? PortalColors.red.withValues(alpha: 0.35) : PortalColors.border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: iconColor ?? color),
              const SizedBox(width: 6),
              Text(label,
                  style: TextStyle(
                      fontSize: 11.5, fontWeight: FontWeight.w800, color: color)),
            ],
          ),
        ),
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
          decoration: BoxDecoration(color: PortalColors.page, borderRadius: BorderRadius.circular(14)),
        ),
        for (var i = 0; i < 7; i++)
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
