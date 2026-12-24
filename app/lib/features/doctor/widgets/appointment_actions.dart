import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/utils/prescription_pdf.dart';
import '../../../shared/widgets/portal_ui.dart';
import '../data/doctor_models.dart';
import '../data/doctor_repository.dart';
import '../../../core/l10n/app_lang.dart';

/// What a doctor can do with an appointment. The backend allows:
/// pending → confirmed / rejected / cancelled, confirmed → completed / cancelled.
enum AppointmentAction { accept, decline, complete, cancel }

List<AppointmentAction> actionsFor(DoctorAppointment a) => switch (a.status) {
      'Pending' => const [AppointmentAction.accept, AppointmentAction.decline],
      'Confirmed' => const [AppointmentAction.complete, AppointmentAction.cancel],
      _ => const [],
    };

/// Minutes since midnight for "10:30 AM" / "14:00"; unknown times sort last.
int minutesOfDay(String time) {
  final m = RegExp(r'(\d{1,2}):(\d{2})\s*([AaPp][Mm])?').firstMatch(time);
  if (m == null) return 24 * 60;
  var h = int.parse(m.group(1)!);
  final min = int.parse(m.group(2)!);
  final ap = m.group(3)?.toLowerCase();
  if (ap == 'pm' && h < 12) h += 12;
  if (ap == 'am' && h == 12) h = 0;
  return h * 60 + min;
}

/// Runs [action] (asking for a reason or a prescription first) and returns
/// the backend's message, or null when cancelled or failed (failure is shown).
Future<String?> runAppointmentAction(
  BuildContext context,
  WidgetRef ref,
  DoctorAppointment a,
  AppointmentAction action,
) async {
  final repo = ref.read(doctorRepositoryProvider);
  String status;
  String? reason;
  Map<String, dynamic>? prescription;

  switch (action) {
    case AppointmentAction.accept:
      status = 'confirmed';
    case AppointmentAction.decline:
      final r = await _askReason(
        context,
        title: 'Decline this request?'.tr,
        message: '${a.patientName} will be told by email. Three declines block a patient from booking you again.',
        confirm: 'Decline'.tr,
        fallback: 'Doctor unavailable',
      );
      if (r == null) return null;
      status = 'rejected';
      reason = r;
    case AppointmentAction.cancel:
      final r = await _askReason(
        context,
        title: 'Cancel this appointment?'.tr,
        message: '${a.patientName} will be told by email. This cannot be undone.',
        confirm: 'Cancel appointment',
        fallback: '',
      );
      if (r == null) return null;
      status = 'cancelled';
      reason = r;
    case AppointmentAction.complete:
      if (!context.mounted) return null;
      final p = await PrescriptionSheet.show(context, a);
      if (p == null) return null;
      status = 'completed';
      prescription = p;
  }

  try {
    return await repo.updateAppointment(a.id, status, reason: reason, prescription: prescription);
  } on ApiException catch (e) {
    if (context.mounted) portalToast(context, e.message, error: true);
    return null;
  }
}

Future<String?> _askReason(
  BuildContext context, {
  required String title,
  required String message,
  required String confirm,
  required String fallback,
}) async {
  final text = await portalPrompt(
    context,
    title: title,
    message: message,
    hint: 'Reason for the patient (optional)'.tr,
    confirmLabel: confirm,
    cancelLabel: 'Keep'.tr,
    destructive: true,
    maxLines: 2,
    fieldKey: const Key('reason-field'),
  );
  if (text == null) return null;
  return text.isEmpty ? fallback : text;
}

/// One appointment with its patient, time and the allowed actions.
class AppointmentCard extends ConsumerWidget {
  const AppointmentCard({
    super.key,
    required this.appointment,
    required this.onAction,
    this.busy = false,
    this.onChanged,
  });

  final DoctorAppointment appointment;
  final ValueChanged<AppointmentAction> onAction;
  final bool busy;
  final VoidCallback? onChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final a = appointment;
    final ap = a.appointment;
    final when = [ap.displayDate, ap.displayTime].where((s) => s.isNotEmpty).join(' · ');
    final details = [
      if (a.patient?.age != null) '{n} yrs'.trf({'n': a.patient!.age}),
      if ((a.patient?.gender ?? '').isNotEmpty) _cap(a.patient!.gender).tr,
      if (ap.bookedAtClinic) 'Clinic booking',
    ].join(' · ');
    return PortalCard(
      borderColor: ap.isUrgent && a.status == 'Pending' ? PortalColors.red.withValues(alpha: 0.35) : null,
      onTap: () => showAppointmentDetails(context, ref, a, onChanged: onChanged),
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: PortalColors.blue.withValues(alpha: 0.12),
                child: Text(
                  a.patientName.isEmpty ? '?' : a.patientName[0].toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.w900, color: PortalColors.blue),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(a.patientName.tr,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                    if (details.isNotEmpty)
                      Text(details.tr,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: PortalColors.body)),
                  ],
                ),
              ),
              if (ap.isUrgent)
                const Padding(
                  padding: EdgeInsets.only(right: 6),
                  child: Icon(LucideIcons.triangleAlert, size: 16, color: PortalColors.red),
                ),
              StatusPill(a.status),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Icon(LucideIcons.calendarClock, size: 14, color: PortalColors.muted),
              const SizedBox(width: 6),
              Expanded(
                child: Text(when.isEmpty ? 'Time not set' : when,
                    style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.ink)),
              ),
              if (ap.fee > 0)
                Text(formatRupees(ap.fee),
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: PortalColors.body)),
            ],
          ),
          if (ap.problem.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(ap.problem.tr,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 12.5, color: PortalColors.body, height: 1.35)),
          ],
          if (actionsFor(a).isNotEmpty) ...[
            const SizedBox(height: 12),
            busy
                ? const Center(
                    child: SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2)))
                : ActionButtons(appointment: a, onAction: onAction),
          ],
        ],
      ),
    );
  }
}

class ActionButtons extends StatelessWidget {
  const ActionButtons({super.key, required this.appointment, required this.onAction});

  final DoctorAppointment appointment;
  final ValueChanged<AppointmentAction> onAction;

  @override
  Widget build(BuildContext context) {
    Widget button(AppointmentAction action) {
      final (label, icon, primary) = switch (action) {
        AppointmentAction.accept => ('Accept'.tr, LucideIcons.check, true),
        AppointmentAction.decline => ('Decline'.tr, LucideIcons.x, false),
        AppointmentAction.complete => ('Complete'.tr, LucideIcons.clipboardCheck, true),
        AppointmentAction.cancel => ('Cancel'.tr, LucideIcons.ban, false),
      };
      return Expanded(
        child: SizedBox(
          height: 40,
          child: primary
              ? FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: action == AppointmentAction.accept ? PortalColors.emerald : PortalColors.ink,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: () => onAction(action),
                  icon: Icon(icon, size: 15),
                  label: Text(label.tr, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12.5)),
                )
              : OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: PortalColors.red,
                    side: const BorderSide(color: Color(0xFFFECACA)),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: () => onAction(action),
                  icon: Icon(icon, size: 15),
                  label: Text(label.tr, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12.5)),
                ),
        ),
      );
    }

    final actions = actionsFor(appointment);
    return Row(
      children: [
        for (var i = 0; i < actions.length; i++) ...[
          if (i > 0) const SizedBox(width: 8),
          button(actions[i]),
        ],
      ],
    );
  }
}

String _cap(String s) => s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}';

/// Bottom sheet with everything about one appointment, its actions, and the
/// prescription once written.
Future<void> showAppointmentDetails(
  BuildContext context,
  WidgetRef ref,
  DoctorAppointment a, {
  VoidCallback? onChanged,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
    builder: (sheetCtx) {
      final ap = a.appointment;
      final p = a.patient;
      final rows = <(IconData, String, String)>[
        (LucideIcons.calendar, 'Date', ap.displayDate.isEmpty ? 'Not set' : ap.displayDate),
        (LucideIcons.clock, 'Time', ap.displayTime.isEmpty ? 'Not set' : ap.displayTime),
        if (ap.clinicName.isNotEmpty) (LucideIcons.building2, 'Clinic', ap.clinicName),
        if (ap.fee > 0) (LucideIcons.wallet, 'Fee', formatRupees(ap.fee)),
        if (a.patientPhone.isNotEmpty) (LucideIcons.phone, 'Phone'.tr, a.patientPhone),
        if (a.patientEmail.isNotEmpty || (p?.email ?? '').isNotEmpty)
          (LucideIcons.mail, 'Email', a.patientEmail.isNotEmpty ? a.patientEmail : p!.email),
        if (p?.age != null) (LucideIcons.user, 'Age', '${p!.age} years'),
        if ((p?.gender ?? '').isNotEmpty) (LucideIcons.venusAndMars, 'Gender', _cap(p!.gender).tr),
        if ((p?.bloodGroup ?? '').isNotEmpty) (LucideIcons.droplet, 'Blood group', p!.bloodGroup),
        (LucideIcons.smartphone, 'Booked by', ap.bookedAtClinic ? 'Clinic assistant' : 'Patient (online)'),
      ];
      return DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.75,
        maxChildSize: 0.95,
        builder: (_, scroll) => ListView(
          controller: scroll,
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(color: PortalColors.border, borderRadius: BorderRadius.circular(9)),
              ),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: Text(a.patientName.tr,
                      style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                ),
                StatusPill(a.status),
              ],
            ),
            if (ap.isUrgent)
              Padding(
                padding: EdgeInsets.only(top: 6),
                child: Row(children: [
                  Icon(LucideIcons.triangleAlert, size: 14, color: PortalColors.red),
                  SizedBox(width: 5),
                  Text('Urgent booking'.tr,
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: PortalColors.red)),
                ]),
              ),
            const SizedBox(height: 14),
            for (final (icon, label, value) in rows)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 7),
                child: Row(
                  children: [
                    Icon(icon, size: 16, color: PortalColors.muted),
                    const SizedBox(width: 12),
                    SizedBox(
                      width: 92,
                      child: Text(label.tr,
                          style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: PortalColors.body)),
                    ),
                    Expanded(
                      child: Text(value,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: PortalColors.ink)),
                    ),
                  ],
                ),
              ),
            if (a.patientPhone.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size.fromHeight(44),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: () => launchUrl(Uri(scheme: 'tel', path: a.patientPhone)),
                  icon: const Icon(LucideIcons.phone, size: 16),
                  label: Text('Call patient'.tr, style: TextStyle(fontWeight: FontWeight.w800)),
                ),
              ),
            if (ap.problem.isNotEmpty) ...[
              const SizedBox(height: 18),
              const PortalLabel('Reason for visit'),
              Text(ap.problem.tr, style: const TextStyle(fontSize: 13.5, color: PortalColors.ink, height: 1.45)),
            ],
            if (ap.hasPrescription) ...[
              const SizedBox(height: 18),
              const PortalLabel('Prescription'),
              PrescriptionView(
                prescription: ap.prescription!,
                onDownload: () => downloadPrescriptionPdf(
                  doctorName: ap.doctorName,
                  doctorSpecialty: ap.doctorSpecialty,
                  doctorClinic: ap.clinicName,
                  patientName: a.patientName,
                  prescription: ap.prescription!,
                ),
              ),
            ],
            if (actionsFor(a).isNotEmpty) ...[
              const SizedBox(height: 22),
              ActionButtons(
                appointment: a,
                onAction: (action) async {
                  final message = await runAppointmentAction(sheetCtx, ref, a, action);
                  if (message == null || !sheetCtx.mounted) return;
                  Navigator.pop(sheetCtx);
                  portalToast(context, message);
                  onChanged?.call();
                },
              ),
            ],
          ],
        ),
      );
    },
  );
}

/// A written prescription, read-only. With [onDownload] it also offers the
/// web's "Download PDF" action.
class PrescriptionView extends StatelessWidget {
  const PrescriptionView({super.key, required this.prescription, this.onDownload});

  final Map<String, dynamic> prescription;
  final VoidCallback? onDownload;

  @override
  Widget build(BuildContext context) {
    String s(Object? v) => (v ?? '').toString().trim();
    final meds = prescription['medicines'] is List ? (prescription['medicines'] as List).whereType<Map>().toList() : <Map>[];
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFF0FDF4),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFBBF7D0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final (label, key) in [('Symptoms', 'symptoms'), ('Diagnosis'.tr, 'diagnosis'.tr)])
            if (s(prescription[key]).isNotEmpty) ...[
              Text(label.tr, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF166534))),
              Text(s(prescription[key]), style: const TextStyle(fontSize: 13, color: PortalColors.ink, height: 1.4)),
              const SizedBox(height: 8),
            ],
          if (meds.isNotEmpty) ...[
            Text('Medicines'.tr, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF166534))),
            for (final m in meds)
              Padding(
                padding: const EdgeInsets.only(top: 3),
                child: Text(
                  '• ${[s(m['name']), s(m['dosage']), s(m['timing']), s(m['duration'])].where((x) => x.isNotEmpty).join(' · ')}',
                  style: const TextStyle(fontSize: 13, color: PortalColors.ink),
                ),
              ),
            const SizedBox(height: 8),
          ],
          if (s(prescription['additionalNotes']).isNotEmpty) ...[
            Text('Advice'.tr, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF166534))),
            Text(s(prescription['additionalNotes']), style: const TextStyle(fontSize: 13, color: PortalColors.ink, height: 1.4)),
          ],
          if (onDownload != null) ...[
            const SizedBox(height: 10),
            Align(
              alignment: Alignment.centerLeft,
              child: OutlinedButton.icon(
                onPressed: onDownload,
                style: OutlinedButton.styleFrom(
                  foregroundColor: PortalColors.blue,
                  side: BorderSide(color: PortalColors.blue.withValues(alpha: 0.35)),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  visualDensity: VisualDensity.compact,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                icon: const Icon(LucideIcons.download, size: 14),
                label: Text('Download PDF'.tr,
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Completing a visit: write a prescription (as on the web) or skip it.
/// Returns the prescription payload, `{skipped: true}`, or null if closed.
class PrescriptionSheet extends StatefulWidget {
  const PrescriptionSheet({super.key, required this.appointment});

  final DoctorAppointment appointment;

  static Future<Map<String, dynamic>?> show(BuildContext context, DoctorAppointment a) {
    return showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      isScrollControlled: true,
      backgroundColor: PortalColors.page,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
      builder: (_) => PrescriptionSheet(appointment: a),
    );
  }

  @override
  State<PrescriptionSheet> createState() => _PrescriptionSheetState();
}

class _Med {
  final name = TextEditingController();
  final dosage = TextEditingController();
  final duration = TextEditingController();
  String timing = 'After Food';

  void dispose() {
    name.dispose();
    dosage.dispose();
    duration.dispose();
  }
}

class _PrescriptionSheetState extends State<PrescriptionSheet> {
  static const _timings = ['After Food', 'Before Food', 'Empty Stomach', 'At Bedtime'];

  final _symptoms = TextEditingController();
  final _diagnosis = TextEditingController();
  final _notes = TextEditingController();
  final List<_Med> _meds = [_Med()];

  @override
  void dispose() {
    _symptoms.dispose();
    _diagnosis.dispose();
    _notes.dispose();
    for (final m in _meds) {
      m.dispose();
    }
    super.dispose();
  }

  void _submit() {
    final meds = [
      for (final m in _meds)
        if (m.name.text.trim().isNotEmpty)
          {
            'name': m.name.text.trim(),
            'dosage': m.dosage.text.trim(),
            'duration': m.duration.text.trim(),
            'timing': m.timing,
          },
    ];
    if (_symptoms.text.trim().isEmpty && _diagnosis.text.trim().isEmpty && meds.isEmpty && _notes.text.trim().isEmpty) {
      portalToast(context, 'Write something in the prescription, or choose "Complete without".', error: true);
      return;
    }
    Navigator.pop(context, {
      'symptoms': _symptoms.text.trim(),
      'diagnosis': _diagnosis.text.trim(),
      'medicines': meds,
      'additionalNotes': _notes.text.trim(),
    });
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.9,
        maxChildSize: 0.95,
        builder: (_, scroll) => ListView(
          controller: scroll,
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 28),
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(color: PortalColors.border, borderRadius: BorderRadius.circular(9)),
              ),
            ),
            const SizedBox(height: 14),
            Text('Complete visit'.tr,
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: PortalColors.ink)),
            Text('Prescription for {name}'.trf({'name': widget.appointment.patientName}),
                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: PortalColors.body)),
            const SizedBox(height: 16),
            TextField(
              key: const Key('rx-symptoms'),
              controller: _symptoms,
              maxLines: 2,
              decoration: portalInput('Describe current condition…'.tr, label: 'Symptoms observed'.tr),
            ),
            const SizedBox(height: 10),
            TextField(
              key: const Key('rx-diagnosis'),
              controller: _diagnosis,
              maxLines: 2,
              decoration: portalInput('Diagnosis'.tr, label: 'Diagnosis'.tr),
            ),
            const SizedBox(height: 16),
            PortalLabel(
              'Medicines',
              trailing: TextButton.icon(
                onPressed: () => setState(() => _meds.add(_Med())),
                icon: const Icon(LucideIcons.plus, size: 14),
                label: Text('Add'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
            for (var i = 0; i < _meds.length; i++) _medRow(i),
            const SizedBox(height: 8),
            TextField(
              controller: _notes,
              maxLines: 3,
              decoration: portalInput('Advice on diet, rest, or follow-up…'.tr, label: 'Additional instructions'.tr),
            ),
            const SizedBox(height: 20),
            SizedBox(
              height: 50,
              child: FilledButton.icon(
                key: const Key('rx-submit'),
                style: FilledButton.styleFrom(
                  backgroundColor: PortalColors.ink,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                ),
                onPressed: _submit,
                icon: const Icon(LucideIcons.send, size: 16),
                label: Text('Save & complete'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
              ),
            ),
            const SizedBox(height: 8),
            TextButton(
              key: const Key('rx-skip'),
              onPressed: () => Navigator.pop(context, {'skipped': true}),
              child: Text('Complete without a prescription'.tr,
                  style: TextStyle(fontWeight: FontWeight.w800, color: PortalColors.body)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _medRow(int i) {
    final m = _meds[i];
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: TextField(
                  key: Key('rx-med-$i'),
                  controller: m.name,
                  decoration: portalInput('e.g. Panadol 500mg'.tr, label: 'Medicine'.tr),
                ),
              ),
              if (_meds.length > 1)
                IconButton(
                  tooltip: 'Remove medicine'.tr,
                  onPressed: () => setState(() => _meds.removeAt(i).dispose()),
                  icon: const Icon(LucideIcons.trash2, size: 16, color: PortalColors.red),
                ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: m.dosage,
                  inputFormatters: [LengthLimitingTextInputFormatter(40)],
                  decoration: portalInput('1+0+1', label: 'Dosage'.tr),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: m.duration,
                  inputFormatters: [LengthLimitingTextInputFormatter(40)],
                  decoration: portalInput('5 Days', label: 'Duration'.tr),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            initialValue: m.timing,
            decoration: portalInput('', label: 'Timing'.tr),
            items: [for (final t in _timings) DropdownMenuItem(value: t, child: Text(t.tr))],
            onChanged: (v) => setState(() => m.timing = v ?? m.timing),
          ),
        ],
      ),
    );
  }
}
