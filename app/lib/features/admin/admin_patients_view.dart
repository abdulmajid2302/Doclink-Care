import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/config/env.dart';
import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_doctor_modals.dart';
import 'admin_doctors_view.dart';
import 'admin_repository.dart';
import 'admin_shell.dart';

/// The Patient Registry page (web: AdminPatients.jsx): search, identity
/// table, details sheet, edit modal, suspend and secret-key delete.
class AdminPatientsView extends ConsumerStatefulWidget {
  const AdminPatientsView({super.key});

  @override
  ConsumerState<AdminPatientsView> createState() => _AdminPatientsViewState();
}

class _AdminPatientsViewState extends ConsumerState<AdminPatientsView> {
  List<Map<String, dynamic>> _patients = [];
  bool _loading = true;
  String? _error;
  String? _message;
  bool _messageError = false;
  String _search = '';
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
      final rows =
          await ref.read(adminRepositoryProvider).allPatients(search: _search);
      if (!mounted) return;
      setState(() {
        _patients = rows;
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
    _debounce = Timer(const Duration(milliseconds: 300), () {
      if (mounted) _load();
    });
  }

  // ── Actions ────────────────────────────────────────────────

  Future<void> _toggleSuspend(Map<String, dynamic> patient) async {
    setState(() => _suspendingId = '${patient['_id']}');
    try {
      final res = await ref.read(adminRepositoryProvider).suspendPatient(
            '${patient['_id']}',
            reason: patient['isSuspended'] == true ? '' : 'Suspended by admin',
          );
      final msg = res['message']?.toString();
      _flash((msg != null && msg.isNotEmpty)
          ? msg
          : 'Patient updated successfully!');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    } finally {
      if (mounted) setState(() => _suspendingId = null);
    }
  }

  Future<void> _edit(Map<String, dynamic> patient) async {
    final updated = await showAdminEditPatient(context, patient: patient);
    if (updated == null || !mounted) return;
    try {
      await ref
          .read(adminRepositoryProvider)
          .updatePatient('${patient['_id']}', updated);
      _flash('Patient record updated');
      await _load();
    } on ApiException catch (e) {
      _flash(e.message, error: true);
    }
  }

  Future<void> _deleteFlow(Map<String, dynamic> patient) async {
    final code =
        await showAdminDeleteDialog(context, name: '${patient['name']}');
    if (code == null || !mounted) return;
    if (code.isEmpty) {
      _flash('Please enter the admin security code.', error: true);
      return;
    }
    try {
      await ref
          .read(adminRepositoryProvider)
          .deletePatient('${patient['_id']}', adminCode: code);
      _flash('Patient removed successfully!');
      await _load();
    } on ApiException catch (e) {
      _flash('Failed to remove patient', error: true);
      if (mounted && (e.statusCode == 401 || e.statusCode == 403)) {
        await ref.read(sessionProvider.notifier).logout();
      }
    }
  }

  void _details(Map<String, dynamic> patient) {
    showAdminPatientDetails(
      context,
      patient: patient,
      onDelete: () {
        Navigator.pop(context);
        _deleteFlow(patient);
      },
    );
  }

  // ── Build ──────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    if (_patients.isEmpty && _loading) return const Center(child: _Skeleton());
    if (_error != null && _patients.isEmpty) {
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
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Patient Registry'.tr,
                          style: const TextStyle(
                              fontSize: 34,
                              fontWeight: FontWeight.w900,
                              color: PortalColors.ink,
                              letterSpacing: -0.5)),
                      const SizedBox(height: 5),
                      Text('MANAGEMENT PORTAL FOR REGISTERED PATIENTS'.tr,
                          style: const TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2.4,
                              color: PortalColors.muted)),
                    ],
                  ),
                  const SizedBox(height: 24),
                  _searchCard(),
                  const SizedBox(height: 22),
                  if (_loading)
                    const _TableSkeleton()
                  else if (_patients.isEmpty)
                    _empty()
                  else if (w >= 1080)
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

  Widget _searchCard() => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: PortalColors.line),
        ),
        child: TextField(
          onChanged: _onSearch,
          decoration: InputDecoration(
            hintText: 'Search by name, email, or phone...'.tr,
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
            const Icon(LucideIcons.users, size: 48, color: PortalColors.muted),
            const SizedBox(height: 14),
            Text('No patients found'.tr,
                style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
          ],
        ),
      );

  // ── Table ──────────────────────────────────────────────────

  static const _headers = [
    'Patient Identity',
    'Email Address',
    'Phone Contact',
    'Gender',
    'Date of Birth',
    'Actions',
  ];
  static const _flex = [3.4, 2.6, 1.8, 1.4, 1.6, 4.6];

  String _gender(String? g) =>
      (g == null || g.isEmpty) ? 'N/A'.tr : '${g[0].toUpperCase()}${g.substring(1)}';

  String _dob(Map<String, dynamic> p) {
    final v = p['dateOfBirth'];
    if (v == null || '$v'.isEmpty) return 'N/A'.tr;
    return fmtAdminDate(v);
  }

  Widget _avatar(Map<String, dynamic> p, {double size = 40}) {
    final img = '${p['profileImage'] ?? ''}';
    if (img.isEmpty) {
      return Container(
        width: size,
        height: size,
        alignment: Alignment.center,
        decoration: const BoxDecoration(
          color: Color(0xFFF8FAFC),
          shape: BoxShape.circle,
          border: Border.fromBorderSide(BorderSide(color: PortalColors.border)),
        ),
        child: Icon(LucideIcons.users, size: size * 0.5, color: PortalColors.muted),
      );
    }
    final url = img.startsWith('http') ? img : '${Env.serverOrigin}$img';
    return ClipOval(
      child: SizedBox(
        width: size,
        height: size,
        child: Image.network(
          url,
          fit: BoxFit.cover,
          errorBuilder: (_, _, _) => Container(
            color: const Color(0xFFF8FAFC),
            alignment: Alignment.center,
            child: Icon(LucideIcons.users, size: size * 0.5, color: PortalColors.muted),
          ),
        ),
      ),
    );
  }

  Widget _table() => Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: PortalColors.line),
        ),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minWidth: 1080),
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
                for (final p in _patients) _tableRow(p),
              ],
            ),
          ),
        ),
      );

  Widget _tableRow(Map<String, dynamic> p) {
    final suspended = p['isSuspended'] == true;
    final hasPhoto = '${p['profileImage'] ?? ''}'.isNotEmpty;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14),
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: PortalColors.line))),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _cell(0, Row(
            children: [
              _avatar(p),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text('${p['name'] ?? ''}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontSize: 13.5, fontWeight: FontWeight.w600, color: PortalColors.ink)),
                        ),
                        if (suspended) ...[
                          const SizedBox(width: 7),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                            decoration: BoxDecoration(
                              color: PortalColors.red.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(99),
                            ),
                            child: Text('Suspended'.tr.toUpperCase(),
                                style: const TextStyle(
                                    fontSize: 8, fontWeight: FontWeight.w900, letterSpacing: 0.8, color: PortalColors.red)),
                          ),
                        ],
                      ],
                    ),
                    if (hasPhoto)
                      Text('Has photo'.tr,
                          style: const TextStyle(
                              fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF16A34A))),
                  ],
                ),
              ),
            ],
          )),
          _cell(1, Text('${p['email'] ?? ''}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 12.5, color: PortalColors.body))),
          _cell(2, Text('${p['phone'] ?? ''}'.isEmpty ? 'N/A'.tr : '${p['phone']}',
              style: const TextStyle(fontSize: 12.5, color: PortalColors.body))),
          _cell(3, Text(_gender(p['gender'] as String?),
              style: const TextStyle(fontSize: 12.5, color: PortalColors.body))),
          _cell(4, Text(_dob(p),
              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body))),
          _cell(5, _actions(p)),
        ],
      ),
    );
  }

  Widget _cell(int i, Widget child) => Expanded(
        flex: _flex[i].round(),
        child: Padding(padding: const EdgeInsets.symmetric(horizontal: 14), child: child),
      );

  Widget _actions(Map<String, dynamic> p) {
    final suspended = p['isSuspended'] == true;
    return Wrap(
      spacing: 7,
      runSpacing: 7,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        _PChip(icon: LucideIcons.pencil, label: 'Edit'.tr, onTap: () => _edit(p)),
        _PChip(icon: LucideIcons.eye, label: 'View'.tr, onTap: () => _details(p)),
        _PChip(
          icon: suspended ? LucideIcons.shield : LucideIcons.shieldOff,
          iconColor: suspended ? PortalColors.green : PortalColors.amber,
          label: _suspendingId == '${p['_id']}'
              ? 'Updating'.tr
              : (suspended ? 'Unsuspend'.tr : 'Suspend'.tr),
          onTap: _suspendingId == '${p['_id']}' ? null : () => _toggleSuspend(p),
        ),
        _PChip(
          icon: LucideIcons.trash2,
          label: 'Delete'.tr,
          danger: true,
          onTap: () => _deleteFlow(p),
        ),
      ],
    );
  }

  // ── Cards (narrow) ─────────────────────────────────────────

  Widget _cards() => Column(
        children: [
          for (final p in _patients)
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
                      _avatar(p, size: 44),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${p['name'] ?? ''}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                    fontSize: 15, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                            const SizedBox(height: 2),
                            Text('${p['email'] ?? ''}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                          ],
                        ),
                      ),
                      if (p['isSuspended'] == true)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                          decoration: BoxDecoration(
                            color: PortalColors.red.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(99),
                          ),
                          child: Text('Suspended'.tr.toUpperCase(),
                              style: const TextStyle(
                                  fontSize: 8.5, fontWeight: FontWeight.w900, color: PortalColors.red)),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(children: [
                    const Icon(LucideIcons.phone, size: 13, color: PortalColors.muted),
                    const SizedBox(width: 7),
                    Text('${p['phone'] ?? ''}'.isEmpty ? 'N/A'.tr : '${p['phone']}',
                        style: const TextStyle(
                            fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
                    const Spacer(),
                    Text('${_gender(p['gender'] as String?)} · ${_dob(p)}',
                        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
                  ]),
                  const SizedBox(height: 14),
                  _actions(p),
                ],
              ),
            ),
        ],
      );
}

// ── Details modal (web: Patient Details) ────────────────────────

void showAdminPatientDetails(
  BuildContext context, {
  required Map<String, dynamic> patient,
  required VoidCallback onDelete,
}) {
  showDialog<void>(
    context: context,
    builder: (ctx) {
      final p = patient;
      String val(Object? v) => (v == null || '$v'.isEmpty) ? 'N/A'.tr : '$v';
      final gender = '${p['gender'] ?? ''}';
      final blood = '${p['bloodGroup'] ?? ''}';
      final created = '${p['createdAt'] ?? ''}';

      Widget row(String label, String value) => Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label.tr,
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: PortalColors.muted)),
                const SizedBox(height: 3),
                Text(value,
                    style: const TextStyle(
                        fontSize: 14, fontWeight: FontWeight.w600, color: PortalColors.ink)),
              ],
            ),
          );

      return Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 560, maxHeight: 720),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(26),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text('Patient Details'.tr,
                          style: const TextStyle(
                              fontSize: 21, fontWeight: FontWeight.w700, color: PortalColors.ink)),
                    ),
                    IconButton(
                      tooltip: 'Close',
                      onPressed: () => Navigator.pop(ctx),
                      icon: const Icon(LucideIcons.circleX, size: 24, color: PortalColors.muted),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Container(
                  width: 96,
                  height: 96,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(color: PortalColors.blue.withValues(alpha: 0.15), width: 4),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: '${p['profileImage'] ?? ''}'.isEmpty
                      ? Container(
                          color: const Color(0xFFF8FAFC),
                          alignment: Alignment.center,
                          child: const Icon(LucideIcons.users, size: 40, color: PortalColors.muted),
                        )
                      : Image.network(
                          '${p['profileImage']}'.startsWith('http')
                              ? '${p['profileImage']}'
                              : '${Env.serverOrigin}${p['profileImage']}',
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => Container(
                            color: const Color(0xFFF8FAFC),
                            alignment: Alignment.center,
                            child: const Icon(LucideIcons.users, size: 40, color: PortalColors.muted),
                          ),
                        ),
                ),
                const SizedBox(height: 12),
                Text('${p['name'] ?? ''}',
                    style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: PortalColors.ink)),
                const SizedBox(height: 3),
                Text('${p['email'] ?? ''}',
                    style: const TextStyle(fontSize: 13, color: PortalColors.body)),
                const SizedBox(height: 24),
                Align(
                  alignment: Alignment.centerLeft,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      row('Name', '${p['name'] ?? ''}'),
                      row('Email', '${p['email'] ?? ''}'),
                      row('Phone', val(p['phone'])),
                      row('Gender',
                          gender.isEmpty ? 'N/A'.tr : '${gender[0].toUpperCase()}${gender.substring(1)}'),
                      row('Date of Birth',
                          '${p['dateOfBirth'] ?? ''}'.isEmpty ? 'N/A'.tr : fmtAdminDate(p['dateOfBirth'])),
                      if (blood.isNotEmpty) row('Blood Group', blood),
                      row('Registered On',
                          created.isEmpty ? 'N/A'.tr : fmtAdminDate(created)),
                    ],
                  ),
                ),
                const SizedBox(height: 18),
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
                    label: Text('Delete This Patient Permanently'.tr.toUpperCase(),
                        style: const TextStyle(
                            fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1.2)),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );
}

// ── Edit modal (web: Edit Patient) ──────────────────────────────

/// Returns the updated fields, or null when cancelled.
Future<Map<String, dynamic>?> showAdminEditPatient(
  BuildContext context, {
  required Map<String, dynamic> patient,
}) {
  return showDialog<Map<String, dynamic>>(
    context: context,
    builder: (ctx) => _EditPatientDialog(patient: patient),
  );
}

class _EditPatientDialog extends StatefulWidget {
  const _EditPatientDialog({required this.patient});

  final Map<String, dynamic> patient;

  @override
  State<_EditPatientDialog> createState() => _EditPatientDialogState();
}

class _EditPatientDialogState extends State<_EditPatientDialog> {
  late final TextEditingController _name;
  late final TextEditingController _email;
  late final TextEditingController _phone;
  late String _gender;
  late String _dob;

  @override
  void initState() {
    super.initState();
    final p = widget.patient;
    _name = TextEditingController(text: '${p['name'] ?? ''}');
    _email = TextEditingController(text: '${p['email'] ?? ''}');
    _phone = TextEditingController(text: '${p['phone'] ?? ''}');
    _gender = '${p['gender'] ?? 'male'}';
    final dob = '${p['dateOfBirth'] ?? ''}';
    _dob = dob.isEmpty ? '' : (DateTime.tryParse(dob)?.toIso8601String().split('T').first ?? '');
  }

  @override
  void dispose() {
    for (final c in [_name, _email, _phone]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _pickDob() async {
    final initial = DateTime.tryParse(_dob) ?? DateTime(1995, 1, 1);
    final picked = await showDatePicker(
      context: context,
      initialDate: initial.isAfter(DateTime.now()) ? DateTime(2000) : initial,
      firstDate: DateTime(1900),
      lastDate: DateTime.now(),
    );
    if (picked != null) {
      setState(() => _dob = picked.toIso8601String().split('T').first);
    }
  }

  void _save() {
    if (_name.text.trim().isEmpty || _email.text.trim().isEmpty) return;
    Navigator.pop(context, <String, dynamic>{
      'name': _name.text.trim(),
      'email': _email.text.trim(),
      'phone': _phone.text.trim(),
      'gender': _gender,
      'dob': _dob,
    });
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 520, maxHeight: 720),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.fromLTRB(22, 18, 12, 18),
              decoration: const BoxDecoration(
                color: Color(0xFFFAFAFA),
                border: Border(bottom: BorderSide(color: PortalColors.line)),
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: PortalColors.green.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(LucideIcons.pencil, size: 20, color: Color(0xFF4CAF33)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Edit Patient'.tr,
                            style: const TextStyle(
                                fontSize: 19, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                        Text('MAINTAIN SYSTEM RECORD ACCURACY'.tr,
                            style: const TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 1.4,
                                color: PortalColors.muted)),
                      ],
                    ),
                  ),
                  IconButton(
                    tooltip: 'Close',
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(LucideIcons.x, size: 21, color: PortalColors.muted),
                  ),
                ],
              ),
            ),
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(22),
                child: Column(
                  children: [
                    CustomTextField(
                      label: 'Full Name'.tr,
                      controller: _name,
                      prefixIcon: LucideIcons.user,
                    ),
                    const SizedBox(height: 14),
                    CustomTextField(
                      label: 'Email Address'.tr,
                      controller: _email,
                      prefixIcon: LucideIcons.mail,
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 14),
                    CustomTextField(
                      label: 'Phone Number'.tr,
                      controller: _phone,
                      prefixIcon: LucideIcons.phone,
                      keyboardType: TextInputType.phone,
                    ),
                    const SizedBox(height: 18),
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Gender'.tr.toUpperCase(),
                                  style: const TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 1.2,
                                      color: PortalColors.body)),
                              const SizedBox(height: 7),
                              DropdownButtonFormField<String>(
                                initialValue: _gender,
                                style: const TextStyle(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w700,
                                    color: PortalColors.ink),
                                decoration: InputDecoration(
                                  isDense: true,
                                  contentPadding:
                                      const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                                  filled: true,
                                  fillColor: PortalColors.page,
                                  border: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(13),
                                    borderSide: const BorderSide(color: PortalColors.border),
                                  ),
                                  enabledBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(13),
                                    borderSide: const BorderSide(color: PortalColors.border),
                                  ),
                                ),
                                items: [
                                  DropdownMenuItem(value: 'male', child: Text('Male'.tr)),
                                  DropdownMenuItem(value: 'female', child: Text('Female'.tr)),
                                  DropdownMenuItem(value: 'other', child: Text('Other'.tr)),
                                ],
                                onChanged: (v) => setState(() => _gender = v ?? 'male'),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Date of Birth'.tr.toUpperCase(),
                                  style: const TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 1.2,
                                      color: PortalColors.body)),
                              const SizedBox(height: 7),
                              InkWell(
                                onTap: _pickDob,
                                borderRadius: BorderRadius.circular(13),
                                child: InputDecorator(
                                  decoration: InputDecoration(
                                    isDense: true,
                                    suffixIcon: const Icon(LucideIcons.calendarDays,
                                        size: 16, color: PortalColors.muted),
                                    contentPadding: const EdgeInsets.symmetric(
                                        horizontal: 14, vertical: 15),
                                    filled: true,
                                    fillColor: PortalColors.page,
                                    border: OutlineInputBorder(
                                      borderRadius: BorderRadius.circular(13),
                                      borderSide: const BorderSide(color: PortalColors.border),
                                    ),
                                    enabledBorder: OutlineInputBorder(
                                      borderRadius: BorderRadius.circular(13),
                                      borderSide: const BorderSide(color: PortalColors.border),
                                    ),
                                  ),
                                  child: Text(
                                    _dob.isEmpty ? 'Select date'.tr : _dob,
                                    style: TextStyle(
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w700,
                                        color: _dob.isEmpty
                                            ? PortalColors.muted
                                            : PortalColors.ink),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        TextButton(
                          onPressed: () => Navigator.pop(context),
                          style: TextButton.styleFrom(foregroundColor: PortalColors.body),
                          child: Text('Cancel'.tr,
                              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                        ),
                        const SizedBox(width: 10),
                        FilledButton.icon(
                          onPressed: _save,
                          style: FilledButton.styleFrom(
                            backgroundColor: PortalColors.green,
                            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
                          ),
                          icon: const Icon(LucideIcons.save, size: 16),
                          label: Text('Save Changes'.tr,
                              style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13.5)),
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
}

// ── Small widgets ────────────────────────────────────────────────

class _PChip extends StatelessWidget {
  const _PChip({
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
    return Opacity(
      opacity: onTap != null ? 1 : 0.55,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(11),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(11),
            border: Border.all(
                color: danger
                    ? PortalColors.red.withValues(alpha: 0.35)
                    : PortalColors.border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: iconColor ?? color),
              const SizedBox(width: 6),
              Text(label,
                  style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: color)),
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
