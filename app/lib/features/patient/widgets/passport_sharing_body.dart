import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/app_dates.dart';
import '../../../shared/widgets/health_guardian.dart';
import '../data/patient_repository.dart';
import '../models/doctor_model.dart';

/// Scope labels — the web's `SCOPES`.
const Map<String, String> passportScopes = {
  'lab': 'Lab Reports',
  'prescription': 'Prescriptions',
  'radiology': 'Radiology',
  'consultation': 'Consultations',
  'referral': 'Referrals',
  'vaccination': 'Vaccinations',
  'document': 'Documents',
  'all': 'Everything',
};
String scopeLabel(String key) => passportScopes[key] ?? key;

/// `Dr. Ayesha Khan` from whatever the API sent (web `formatDoctorName`).
String passportDoctorName(Object? name) {
  final raw = name?.toString().trim() ?? '';
  if (raw.isEmpty) return 'Unknown doctor'.tr;
  final base =
      raw.replaceFirst(RegExp(r'^(dr\.?\s*)+', caseSensitive: false), '').trim();
  final prefixed = base.isEmpty ? raw : 'Dr. $base';
  return prefixed.trDocName;
}

/// Sharing — who may read the passport.
///
/// Flutter twin of the web's Sharing tab: requests awaiting a decision,
/// active shares with revoke, and the previous (declined/revoked) ones.
/// Reports `{pending, approved}` back up so the blue header and the tab
/// badge stay right.
class PassportSharingBody extends ConsumerStatefulWidget {
  const PassportSharingBody({
    super.key,
    required this.isDarkMode,
    required this.onCountsChanged,
  });

  final bool isDarkMode;
  final void Function(int pending, int approved) onCountsChanged;

  @override
  ConsumerState<PassportSharingBody> createState() =>
      PassportSharingBodyState();
}

class PassportSharingBodyState extends ConsumerState<PassportSharingBody> {
  List<Map<String, dynamic>> _requests = const [];
  int _pending = 0;
  int _approved = 0;
  bool _loading = true;
  String? _busyId;

  @override
  void initState() {
    super.initState();
    _fetch();
  }

  Future<void> _fetch() async {
    setState(() => _loading = true);
    try {
      final data =
          await ref.read(patientRepositoryProvider).fetchAccessRequests();
      if (!mounted) return;
      final list = data['requests'];
      final counts = data['counts'];
      setState(() {
        _requests = list is List
            ? list
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : const [];
        _pending = counts is Map && counts['pending'] is num
            ? (counts['pending'] as num).toInt()
            : 0;
        _approved = counts is Map && counts['approved'] is num
            ? (counts['approved'] as num).toInt()
            : 0;
        _loading = false;
      });
      widget.onCountsChanged(_pending, _approved);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      Fluttertoast.showToast(
          msg: e.message.isEmpty
              ? 'Could not load sharing requests.'.tr
              : e.message);
    }
  }

  Future<void> _decide(String id, String decision) async {
    setState(() => _busyId = id);
    try {
      await ref
          .read(patientRepositoryProvider)
          .decideAccessRequest(id, decision);
      Fluttertoast.showToast(
        msg: (decision == 'approve' ? 'Access granted.' : 'Request declined.')
            .tr,
      );
      await _fetch();
    } on ApiException catch (e) {
      Fluttertoast.showToast(
          msg: e.message.isEmpty ? 'Could not update the request.'.tr : e.message);
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  Future<void> _revoke(String id) async {
    setState(() => _busyId = id);
    try {
      await ref.read(patientRepositoryProvider).revokeAccess(id);
      Fluttertoast.showToast(msg: 'Access revoked.'.tr);
      await _fetch();
    } on ApiException catch (e) {
      Fluttertoast.showToast(
          msg: e.message.isEmpty ? 'Could not revoke access.'.tr : e.message);
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  List<Map<String, dynamic>> _byStatus(List<String> statuses) => _requests
      .where((r) => statuses.contains(r['status']?.toString()))
      .toList();

  Future<void> _openShareSheet() async {
    final isDark = widget.isDarkMode;
    List<DoctorModel> doctors = const [];
    bool loadingDocs = true;
    String? selectedDoctorId;
    List<String> selectedScopes = ['all'];
    final noteCtrl = TextEditingController();
    bool submitting = false;
    bool loadedOnce = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: isDark ? AppColors.slate900 : Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            if (!loadedOnce) {
              loadedOnce = true;
              ref.read(patientRepositoryProvider).fetchApprovedDoctors().then((list) {
                if (ctx.mounted) {
                  setSheetState(() {
                    doctors = list;
                    loadingDocs = false;
                  });
                }
              }).catchError((_) {
                if (ctx.mounted) setSheetState(() => loadingDocs = false);
              });
            }

            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                16,
                20,
                MediaQuery.of(ctx).viewInsets.bottom + 24,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Share Records with Doctor'.tr,
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              color: isDark ? Colors.white : AppColors.slate900,
                            ),
                          ),
                        ),
                        IconButton(
                          icon: const Icon(LucideIcons.x, size: 18),
                          onPressed: () => Navigator.of(ctx).pop(),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Select Doctor'.tr,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: AppColors.slate400,
                      ),
                    ),
                    const SizedBox(height: 6),
                    if (loadingDocs)
                      const Padding(
                        padding: EdgeInsets.symmetric(vertical: 12),
                        child: Center(child: CircularProgressIndicator()),
                      )
                    else
                      DropdownButtonFormField<String>(
                        initialValue: selectedDoctorId,
                        isExpanded: true,
                        decoration: InputDecoration(
                          hintText: 'Choose a verified doctor'.tr,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                        ),
                        items: doctors
                            .map((d) => DropdownMenuItem<String>(
                                  value: d.id,
                                  child: Text(
                                    '${passportDoctorName(d.name)}${d.specialty.isNotEmpty ? ' (${d.specialty})' : ''}',
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ))
                            .toList(),
                        onChanged: (v) => setSheetState(() => selectedDoctorId = v),
                      ),
                    const SizedBox(height: 14),
                    Text(
                      'What to Share'.tr,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: AppColors.slate400,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: passportScopes.entries.map((entry) {
                        final active = selectedScopes.contains(entry.key);
                        return ChoiceChip(
                          label: Text(entry.value.tr),
                          selected: active,
                          selectedColor: AppColors.primary.withValues(alpha: 0.2),
                          onSelected: (_) {
                            setSheetState(() {
                              if (entry.key == 'all') {
                                selectedScopes = ['all'];
                              } else {
                                final list = selectedScopes.where((s) => s != 'all').toList();
                                if (list.contains(entry.key)) {
                                  list.remove(entry.key);
                                } else {
                                  list.add(entry.key);
                                }
                                selectedScopes = list.isEmpty ? ['all'] : list;
                              }
                            });
                          },
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: noteCtrl,
                      decoration: InputDecoration(
                        labelText: 'Note (optional)'.tr,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: submitting || selectedDoctorId == null
                            ? null
                            : () async {
                                setSheetState(() => submitting = true);
                                try {
                                  await ref
                                      .read(patientRepositoryProvider)
                                      .sharePassportWithDoctor(
                                        doctorId: selectedDoctorId!,
                                        scopes: selectedScopes,
                                        reason: noteCtrl.text,
                                      );
                                  if (ctx.mounted) Navigator.of(ctx).pop();
                                  Fluttertoast.showToast(
                                      msg: 'Records shared with doctor.'.tr);
                                  await _fetch();
                                } on ApiException catch (e) {
                                  Fluttertoast.showToast(
                                      msg: e.message.isEmpty
                                          ? 'Could not share records.'.tr
                                          : e.message);
                                  if (ctx.mounted) {
                                    setSheetState(() => submitting = false);
                                  }
                                }
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.secondary,
                          foregroundColor: const Color(0xFF0F172A),
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: Text(
                          submitting ? 'Sharing...'.tr : 'Share Now'.tr,
                          style: const TextStyle(fontWeight: FontWeight.w900),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
    noteCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = widget.isDarkMode;
    final pending = _byStatus(const ['pending']);
    final active = _byStatus(const ['approved']);
    final past = _byStatus(const ['denied', 'revoked']);

    final shareBanner = Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isDark ? AppColors.slate800 : AppColors.slate200,
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Share with a Doctor'.tr,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    color: isDark ? Colors.white : AppColors.slate900,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Pick a verified doctor and choose what records they can view.'.tr,
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppColors.slate400,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          ElevatedButton.icon(
            onPressed: _openShareSheet,
            icon: const Icon(LucideIcons.plus, size: 15),
            label: Text('Share'.tr),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primary,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ],
      ),
    );

    // Nothing has been shared yet: Doc says so once, in one card, rather
    // than repeating it under three empty section headers.
    if (!_loading && pending.isEmpty && active.isEmpty && past.isEmpty) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          shareBanner,
          _guardianCard(isDark),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        shareBanner,
        _section(
          isDark: isDark,
          icon: LucideIcons.inbox,
          iconColor: const Color(0xFF4E9E2F),
          headerBg: AppColors.secondary.withValues(alpha: 0.05),
          title: 'Requests awaiting your decision',
          badge: _pending > 0 ? _pending : null,
          badgeColor: AppColors.secondary,
          child: _loading && _requests.isEmpty
              ? _placeholders(isDark, 2, 80)
              : pending.isEmpty
                  ? _emptyText(
                      isDark,
                      'No pending requests. Doctors will ask here before seeing your records.',
                    )
                  : Column(
                      children: [
                        for (var i = 0; i < pending.length; i++)
                          _requestRow(pending[i], isDark, divider: i > 0),
                      ],
                    ),
        ),
        const SizedBox(height: 20),
        _section(
          isDark: isDark,
          icon: LucideIcons.shieldCheck,
          iconColor: AppColors.primary,
          headerBg: null,
          title: 'Active sharing',
          child: active.isEmpty
              ? _emptyText(
                  isDark, 'You are not sharing records with anyone yet.')
              : Column(
                  children: [
                    for (var i = 0; i < active.length; i++)
                      _activeRow(active[i], isDark, divider: i > 0),
                  ],
                ),
        ),
        if (past.isNotEmpty) ...[
          const SizedBox(height: 20),
          _section(
            isDark: isDark,
            icon: null,
            iconColor: null,
            headerBg: null,
            title: 'Previous requests',
            titleColor: AppColors.slate400,
            child: Column(
              children: [
                for (var i = 0; i < past.length; i++)
                  _pastRow(past[i], isDark, divider: i > 0),
              ],
            ),
          ),
        ],
      ],
    );
  }

  // -------------------------------------------------------------- section

  Widget _section({
    required bool isDark,
    required IconData? icon,
    required Color? iconColor,
    Color? headerBg,
    required String title,
    Color? titleColor,
    int? badge,
    Color? badgeColor,
    required Widget child,
  }) {
    final border = isDark ? AppColors.borderDark : AppColors.slate200;
    return Container(
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: border),
        boxShadow: const [BoxShadow(color: Color(0x0A000000), blurRadius: 12)],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 14),
            decoration: BoxDecoration(
              color: headerBg ??
                  (isDark ? AppColors.slate800 : Colors.white),
              border: Border(
                bottom: BorderSide(
                    color: isDark ? AppColors.borderDark : AppColors.slate100),
              ),
            ),
            child: Row(
              children: [
                if (icon != null) ...[
                  Icon(icon, size: 16, color: iconColor ?? AppColors.slate400),
                  const SizedBox(width: 8),
                ],
                Expanded(
                  child: Text(
                    title.tr.toUpperCase(),
                    style: TextStyle(
                      fontSize: 8.5,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.3,
                      color: titleColor ??
                          (isDark ? AppColors.slate300 : AppColors.slate600),
                    ),
                  ),
                ),
                if (badge != null)
                  Container(
                    constraints:
                        const BoxConstraints(minWidth: 20, minHeight: 20),
                    padding: const EdgeInsets.symmetric(horizontal: 6),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: badgeColor ?? AppColors.primary,
                      borderRadius: BorderRadius.circular(99),
                    ),
                    child: Text(
                      '$badge',
                      style: const TextStyle(
                        fontSize: 7.65,
                        fontWeight: FontWeight.w900,
                        color: Colors.white,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          child,
        ],
      ),
    );
  }

  /// Doc on the Sharing tab when the patient has never shared anything —
  /// one friendly card instead of three empty section headers.
  Widget _guardianCard(bool isDark) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 26),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: AlignmentDirectional.centerStart,
          end: AlignmentDirectional.centerEnd,
          colors: [Color(0xFFF1F8FF), Color(0xFFF1FFF2)],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
      ),
      child: Column(
        children: [
          const HealthGuardian(mood: GuardianMood.wave, size: 96),
          const SizedBox(height: 16),
          Text(
            'You are not sharing records with anyone yet.'.tr,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w900,
              height: 1.4,
              color: isDark ? Colors.white : const Color(0xFF0F172A),
            ),
          ),
          const SizedBox(height: 7),
          Text(
            'No pending requests. Doctors will ask here before seeing your records.'
                .tr,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              height: 1.5,
              color: AppColors.slate400,
            ),
          ),
        ],
      ),
    );
  }

  Widget _emptyText(bool isDark, String text) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        child: Text(
          text.tr,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontSize: 10.2,
            fontWeight: FontWeight.w700,
            color: AppColors.slate400,
          ),
        ),
      );

  Widget _placeholders(bool isDark, int count, double height) => Padding(
        padding: const EdgeInsets.all(17),
        child: Column(
          children: [
            for (var i = 0; i < count; i++)
              Container(
                height: height,
                margin: i > 0 ? const EdgeInsets.only(top: 12) : null,
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800 : AppColors.slate50,
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
          ],
        ),
      );

  Widget _divider(bool isDark) => Container(
        height: 1,
        color: isDark ? AppColors.borderDark : AppColors.slate100,
      );

  // ------------------------------------------------------------------ rows

  Widget _avatar(String? name, Color bg, Color fg, Color border) {
    final raw = (name ?? 'D')
        .replaceFirst(RegExp(r'^(dr\.?\s*)+', caseSensitive: false), '')
        .trim();
    final initial = (raw.isEmpty ? 'D' : raw[0]).toUpperCase();
    return Container(
      width: 44,
      height: 44,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: bg,
        shape: BoxShape.circle,
        border: Border.all(color: border),
      ),
      child: Text(
        initial,
        style: TextStyle(
          fontSize: 15.3,
          fontWeight: FontWeight.w900,
          color: fg,
        ),
      ),
    );
  }

  Widget _scopeChips(Object? scopes, {required bool active}) {
    if (scopes is! List || scopes.isEmpty) return const SizedBox.shrink();
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: [
        for (final s in scopes)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: active
                  ? AppColors.primary.withValues(alpha: 0.1)
                  : AppColors.slate100,
              borderRadius: BorderRadius.circular(99),
              border: Border.all(
                color: active
                    ? AppColors.primary.withValues(alpha: 0.2)
                    : AppColors.slate200,
              ),
            ),
            child: Text(
              scopeLabel(s.toString()).tr.toUpperCase(),
              style: TextStyle(
                fontSize: 6.8,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.8,
                color: active ? const Color(0xFF1A8FD4) : AppColors.slate500,
              ),
            ),
          ),
      ],
    );
  }

  Widget _doctorBlock(
    Map<String, dynamic> req,
    bool isDark, {
    required Color specColor,
    String? subtitle,
  }) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            passportDoctorName(req['doctor'] is Map
                ? (req['doctor'] as Map)['name']
                : null),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11.9,
              fontWeight: FontWeight.w900,
              color: isDark ? Colors.white : AppColors.slate800,
            ),
          ),
          const SizedBox(height: 2),
          if (req['doctor'] is Map &&
              (req['doctor'] as Map)['specialization'] != null &&
              (req['doctor'] as Map)['specialization'].toString().isNotEmpty)
            Text(
              (req['doctor'] as Map)['specialization'].toString(),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 8.5,
                fontWeight: FontWeight.w900,
                letterSpacing: 1,
                color: specColor,
              ),
            ),
          if (subtitle != null) ...[
            const SizedBox(height: 2),
            Text(
              subtitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 10.2,
                fontWeight: FontWeight.w700,
                color: AppColors.slate400,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _requestRow(Map<String, dynamic> req, bool isDark,
      {required bool divider}) {
    final reason = req['reason']?.toString() ?? '';
    final busy = _busyId == req['_id'];
    return Column(
      children: [
        if (divider) _divider(isDark),
        Padding(
          padding: const EdgeInsets.all(17),
          child: LayoutBuilder(
            builder: (context, c) {
              final wide = c.maxWidth >= 640;
              final head = Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _avatar(
                    req['doctor'] is Map ? (req['doctor'] as Map)['name']?.toString() : null,
                    AppColors.primary.withValues(alpha: 0.1),
                    const Color(0xFF1A8FD4),
                    AppColors.primary.withValues(alpha: 0.2),
                  ),
                  const SizedBox(width: 12),
                  _doctorBlock(
                    req,
                    isDark,
                    specColor: const Color(0xFF1A8FD4),
                    subtitle: reason.isEmpty ? null : '“$reason”',
                  ),
                ],
              );
              final actions = Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _smallButton(
                    label: 'Decline',
                    onTap: busy ? null : () => _decide(req['_id'].toString(), 'deny'),
                    fg: AppColors.slate500,
                    border: AppColors.slate200,
                    bg: Colors.transparent,
                  ),
                  const SizedBox(width: 8),
                  _smallButton(
                    label: 'Approve',
                    onTap: busy ? null : () => _decide(req['_id'].toString(), 'approve'),
                    fg: Colors.white,
                    bg: AppColors.secondary,
                    border: AppColors.secondary,
                  ),
                ],
              );
              final scopes = _scopeChips(req['scopes'], active: false);

              if (wide) {
                return Row(
                  children: [
                    head,
                    const SizedBox(width: 16),
                    scopes,
                    const SizedBox(width: 16),
                    actions,
                  ],
                );
              }
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  head,
                  const SizedBox(height: 12),
                  scopes,
                  const SizedBox(height: 12),
                  actions,
                ],
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _activeRow(Map<String, dynamic> req, bool isDark,
      {required bool divider}) {
    final busy = _busyId == req['_id'];
    final granted = fmtDate(req['decidedAt'] ?? req['createdAt']);
    return Column(
      children: [
        if (divider) _divider(isDark),
        Padding(
          padding: const EdgeInsets.all(17),
          child: LayoutBuilder(
            builder: (context, c) {
              final wide = c.maxWidth >= 640;
              final head = Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _avatar(
                    req['doctor'] is Map ? (req['doctor'] as Map)['name']?.toString() : null,
                    AppColors.secondary.withValues(alpha: 0.15),
                    const Color(0xFF4E9E2F),
                    AppColors.secondary.withValues(alpha: 0.3),
                  ),
                  const SizedBox(width: 12),
                  _doctorBlock(
                    req,
                    isDark,
                    specColor: const Color(0xFF4E9E2F),
                    subtitle: '${'Granted'.tr} $granted',
                  ),
                ],
              );
              final revoke = _smallButton(
                label: 'Revoke',
                onTap: busy ? null : () => _revoke(req['_id'].toString()),
                fg: AppColors.error,
                border: AppColors.error.withValues(alpha: 0.3),
                bg: Colors.transparent,
              );
              final scopes = _scopeChips(req['scopes'], active: true);

              if (wide) {
                return Row(
                  children: [
                    head,
                    const SizedBox(width: 16),
                    scopes,
                    const SizedBox(width: 16),
                    revoke,
                  ],
                );
              }
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  head,
                  const SizedBox(height: 12),
                  scopes,
                  const SizedBox(height: 12),
                  revoke,
                ],
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _pastRow(Map<String, dynamic> req, bool isDark,
      {required bool divider}) {
    final revoked = req['status']?.toString() == 'revoked';
    return Column(
      children: [
        if (divider) _divider(isDark),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 12),
          child: Opacity(
            opacity: 0.7,
            child: Row(
              children: [
                Builder(builder: (context) {
                  final rawName = (req['doctor'] is Map
                          ? (req['doctor'] as Map)['name']?.toString()
                          : null) ??
                      'D';
                  final stripped = rawName
                      .replaceFirst(
                          RegExp(r'^(dr\.?\s*)+', caseSensitive: false), '')
                      .trim();
                  final initial =
                      (stripped.isEmpty ? 'D' : stripped[0]).toUpperCase();
                  return Container(
                    width: 32,
                    height: 32,
                    alignment: Alignment.center,
                    decoration: const BoxDecoration(
                      color: AppColors.slate100,
                      shape: BoxShape.circle,
                    ),
                    child: Text(
                      initial,
                      style: const TextStyle(
                        fontSize: 10.2,
                        fontWeight: FontWeight.w900,
                        color: AppColors.slate400,
                      ),
                    ),
                  );
                }),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        passportDoctorName(req['doctor'] is Map
                            ? (req['doctor'] as Map)['name']
                            : null),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 10.2,
                          fontWeight: FontWeight.w900,
                          color: isDark
                              ? AppColors.slate300
                              : AppColors.slate600,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        fmtDate(req['updatedAt']),
                        style: const TextStyle(
                          fontSize: 8.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.slate400,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: revoked
                        ? const Color(0xFFFEF2F2)
                        : AppColors.slate50,
                    borderRadius: BorderRadius.circular(99),
                    border: Border.all(
                      color: revoked
                          ? const Color(0xFFFECACA)
                          : AppColors.slate200,
                    ),
                  ),
                  child: Text(
                    (revoked ? 'Revoked' : 'Declined').tr.toUpperCase(),
                    style: TextStyle(
                      fontSize: 6.8,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                      color:
                          revoked ? AppColors.error : AppColors.slate400,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _smallButton({
    required String label,
    required VoidCallback? onTap,
    required Color fg,
    required Color bg,
    required Color border,
  }) {
    final disabled = onTap == null;
    return Opacity(
      opacity: disabled ? 0.5 : 1,
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: border),
          ),
          child: Text(
            label.tr.toUpperCase(),
            style: TextStyle(
              fontSize: 7.65,
              fontWeight: FontWeight.w900,
              letterSpacing: 1,
              color: fg,
            ),
          ),
        ),
      ),
    );
  }
}
