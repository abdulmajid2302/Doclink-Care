import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'clinic_editor_screen.dart';
import 'data/clinic_schedule.dart';
import 'data/doctor_repository.dart';
import 'widgets/doctor_page.dart';
import '../../shared/widgets/verification_code_dialog.dart';
import '../../core/l10n/app_lang.dart';

/// The doctor's clinics as the backend stores them: address, fee, visit
/// length and weekly timings. Removing a clinic goes through the backend's
/// PMDC + email-code check.
class DoctorClinicsScreen extends ConsumerStatefulWidget {
  const DoctorClinicsScreen({super.key});

  @override
  ConsumerState<DoctorClinicsScreen> createState() => _DoctorClinicsScreenState();
}

class _DoctorClinicsScreenState extends ConsumerState<DoctorClinicsScreen> {
  List<Map<String, dynamic>> _clinics = const [];

  /// Every clinic record, soft-deleted ones included (saved back whole).
  List<Map<String, dynamic>> _all = const [];
  bool _loading = true;
  String? _error;

  DoctorRepository get _repo => ref.read(doctorRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _clinics.isEmpty;
      _error = null;
    });
    try {
      final self = await _repo.fetchProfile();
      final raw = self.raw['clinics'];
      if (!mounted) return;
      setState(() {
        _all = [
          if (raw is List)
            for (final c in raw)
              if (c is Map) Map<String, dynamic>.from(c),
        ];
        _clinics = [
          if (raw is List)
            for (final c in raw)
              if (c is Map && c['isDeleted'] != true) Map<String, dynamic>.from(c),
        ];
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    }
  }

  static String _s(Object? v) => v == null || v.toString() == 'null' ? '' : v.toString().trim();

  Future<void> _edit([String? clinicId]) async {
    final message = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => ClinicEditorScreen(allClinics: _all, clinicId: clinicId)),
    );
    if (message != null && mounted) {
      portalToast(context, message);
      _load();
    }
  }

  Future<void> _remove(Map<String, dynamic> clinic) async {
    final id = _s(clinic['_id']);
    final name = _s(clinic['clinicName']).isEmpty ? 'this clinic' : _s(clinic['clinicName']);
    if (id.isEmpty) return;
    final number = await portalPrompt(
      context,
      title: 'Remove {name}?'.trf({'name': name}),
      message: 'Patients will no longer be able to book this clinic. Enter your PMDC number and we will email you a code.'.tr,
      hint: 'PMDC number'.tr,
      confirmLabel: 'Send code'.tr,
      cancelLabel: 'Keep'.tr,
      destructive: true,
      maxLength: 40,
      fieldKey: const Key('pmdc-field'),
    );
    if (number == null || !mounted) return;
    if (number.isEmpty) {
      portalToast(context, 'PMDC number is required.', error: true);
      return;
    }
    try {
      final sent = await _repo.requestClinicDeletion(id, number);
      if (!mounted) return;
      String? done;
      final ok = await VerificationCodeDialog.show(
        context,
        title: 'Confirm removal'.tr,
        message: sent,
        confirmLabel: 'Remove clinic'.tr,
        onSubmit: (code) async => done = await _repo.verifyClinicDeletion(id, code),
        onResend: () => _repo.requestClinicDeletion(id, number),
      );
      if (!ok || !mounted) return;
      portalToast(context, done ?? 'Clinic removed.');
      _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return DoctorPage(
      title: 'Clinics'.tr,
      caption: _loading ? null : '{n} active'.trf({'n': _clinics.length}),
      floatingActionButton: _loading || _error != null
          ? null
          : FloatingActionButton.extended(
              onPressed: () => _edit(),
              backgroundColor: PortalColors.ink,
              foregroundColor: Colors.white,
              icon: const Icon(LucideIcons.plus, size: 18),
              label: Text('Add clinic'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
            ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
                    children: [
                      if (_clinics.isEmpty)
                        PortalNotice(
                          icon: LucideIcons.building2,
                          title: 'No clinics yet'.tr,
                          message: 'Tap "Add clinic" so patients can book you.'.tr,
                          compact: true,
                        ),
                      for (final c in _clinics) _clinicCard(c),
                      const SizedBox(height: 80),
                    ],
                  ),
                ),
    );
  }

  Widget _clinicCard(Map<String, dynamic> c) {
    final timings = c['timings'] is Map ? Map<String, dynamic>.from(c['timings'] as Map) : <String, dynamic>{};
    final fee = num.tryParse(_s(c['consultationFee']))?.toInt() ?? 0;
    final duration = num.tryParse(_s(c['visitDuration']))?.toInt();
    final address = [_s(c['address']), _s(c['city'])].where((s) => s.isNotEmpty).join(', ');
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: PortalCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                    color: PortalColors.emerald.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(12)),
                child: const Icon(LucideIcons.building2, size: 18, color: PortalColors.emerald),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(_s(c['clinicName']).isEmpty ? 'Clinic' : _s(c['clinicName']),
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                    if (address.isNotEmpty)
                      Text(address.tr, style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                  ],
                ),
              ),
              PopupMenuButton<String>(
                tooltip: 'Clinic options'.tr,
                icon: const Icon(LucideIcons.ellipsisVertical, size: 18, color: PortalColors.body),
                onSelected: (v) => v == 'edit' ? _edit(_s(c['_id'])) : _remove(c),
                itemBuilder: (_) => [
                  PopupMenuItem(value: 'edit', child: Text('Edit clinic'.tr)),
                  PopupMenuItem(value: 'remove', child: Text('Remove clinic'.tr, style: TextStyle(color: PortalColors.red))),
                ],
              ),
            ]),
            const SizedBox(height: 12),
            Wrap(spacing: 8, runSpacing: 8, children: [
              if (fee > 0) _fact(LucideIcons.wallet, formatRupees(fee)),
              if (duration != null && duration > 0) _fact(LucideIcons.timer, '{n} min per visit'.trf({'n': duration})),
            ]),
            const SizedBox(height: 12),
            for (final day in kWeekDays) _dayRow(day, WeekSchedule.fromJson(timings).days[day]!),
          ],
        ),
      ),
    );
  }

  Widget _fact(IconData icon, String text) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(color: PortalColors.line, borderRadius: BorderRadius.circular(10)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 13, color: PortalColors.body),
          const SizedBox(width: 5),
          Text(text.tr, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: PortalColors.ink)),
        ]),
      );

  Widget _dayRow(String day, DaySchedule d) {
    final open = d.isOpen;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(
          width: 44,
          child: Text('${day[0].toUpperCase()}${day.substring(1, 3)}',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: PortalColors.body)),
        ),
        Expanded(
          child: Text(
            d.summary(),
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: open ? FontWeight.w800 : FontWeight.w600,
              color: open ? PortalColors.ink : PortalColors.muted,
            ),
          ),
        ),
      ]),
    );
  }

}
