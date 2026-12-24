import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/network/api_exception.dart';
import '../../core/utils/prescription_pdf.dart';
import '../../shared/widgets/portal_ui.dart';
import '../clinic/data/clinic_repository.dart';
import '../doctor/data/doctor_models.dart';
import '../doctor/widgets/appointment_actions.dart' show PrescriptionView, minutesOfDay;
import 'data/assistant_repository.dart';
import '../../core/l10n/app_lang.dart';

/// Appointment requests and bookings for the doctor. The desk confirms or
/// cancels requests and checks today's confirmed patients into the queue.
class AssistantAppointmentsView extends ConsumerStatefulWidget {
  const AssistantAppointmentsView({super.key});

  @override
  ConsumerState<AssistantAppointmentsView> createState() => _AssistantAppointmentsViewState();
}

class _AssistantAppointmentsViewState extends ConsumerState<AssistantAppointmentsView> {
  static const _filters = [
    ('today', 'Today'),
    ('pending', 'Requests'),
    ('confirmed', 'Confirmed'),
    ('completed', 'Completed'),
    ('cancelled', 'Cancelled'),
    ('all', 'All'),
  ];

  List<DoctorAppointment> _all = const [];
  bool _loading = true;
  String? _error;
  String _filter = 'today';
  String _search = '';
  final Set<String> _busy = {};

  AssistantRepository get _repo => ref.read(assistantRepositoryProvider);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _all.isEmpty;
      _error = null;
    });
    try {
      final list = await _repo.fetchAppointments();
      if (!mounted) return;
      setState(() {
        _all = list;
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

  bool _matches(DoctorAppointment a, String f) => switch (f) {
        'all' => true,
        'today' => a.isToday && (a.status == 'Pending' || a.status == 'Confirmed'),
        _ => a.status.toLowerCase() == f,
      };

  int _count(String f) => _all.where((a) => _matches(a, f)).length;

  Future<void> _run(DoctorAppointment a, Future<String> Function() action) async {
    setState(() => _busy.add(a.id));
    try {
      final message = await action();
      if (mounted) portalToast(context, message);
      await _load();
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _busy.remove(a.id));
    }
  }

  Future<void> _confirm(DoctorAppointment a) => _run(a, () => _repo.updateAppointment(a.id, 'confirmed'));

  Future<void> _cancel(DoctorAppointment a) async {
    final reason = await portalPrompt(
      context,
      title: a.status == 'Pending' ? 'Decline this request?' : 'Cancel this appointment?',
      message: '${a.patientName} will be told by email.',
      hint: 'Reason (optional)'.tr,
      confirmLabel: a.status == 'Pending' ? 'Decline' : 'Cancel appointment',
      cancelLabel: 'Keep'.tr,
      destructive: true,
      fieldKey: const Key('desk-reason'),
    );
    if (reason == null) return;
    await _run(a, () => _repo.updateAppointment(a.id, 'cancelled', reason: reason.isEmpty ? 'Clinic unavailable' : reason));
  }

  Future<void> _checkIn(DoctorAppointment a) => _run(a, () => ref.read(clinicRepositoryProvider).checkIn(a.id));

  @override
  Widget build(BuildContext context) {
    final q = _search.trim().toLowerCase();
    final visible = _all
        .where((a) => _matches(a, _filter))
        .where((a) => q.isEmpty || a.patientName.toLowerCase().contains(q) || a.patientPhone.contains(q))
        .toList();
    if (_filter == 'today') {
      visible.sort((x, y) => minutesOfDay(x.appointment.timeSlot).compareTo(minutesOfDay(y.appointment.timeSlot)));
    }
    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Column(children: [
            PortalSearchField(hint: 'Search patient or phone'.tr, onChanged: (v) => setState(() => _search = v)),
            const SizedBox(height: 10),
            PortalChips(
              options: [for (final (v, l) in _filters) (v, _loading || v == 'all' ? l.tr : '${l.tr} ${_count(v)}')],
              selected: _filter,
              onSelected: (v) => setState(() => _filter = v),
            ),
          ]),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _error != null
                  ? PortalError(message: _error!, onRetry: _load)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: visible.isEmpty
                          ? ListView(children: [
                              SizedBox(
                                height: 340,
                                child: PortalNotice(
                                  icon: LucideIcons.calendarX,
                                  title: 'Nothing here'.tr,
                                  message: 'No appointment matches this filter.'.tr,
                                ),
                              ),
                            ])
                          : ListView.separated(
                              padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                              itemCount: visible.length,
                              separatorBuilder: (_, _) => const SizedBox(height: 10),
                              itemBuilder: (_, i) => _card(visible[i]),
                            ),
                    ),
        ),
      ],
    );
  }

  Widget _card(DoctorAppointment a) {
    final ap = a.appointment;
    final when = [ap.displayDate, ap.displayTime].where((s) => s.isNotEmpty).join(' · ');
    final busy = _busy.contains(a.id);
    return PortalCard(
      borderColor: ap.isUrgent && a.status == 'Pending' ? PortalColors.red.withValues(alpha: 0.35) : null,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(a.patientName.tr,
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                  Text(
                    [when.isEmpty ? 'Time not set' : when, if (ap.bookedAtClinic) 'Desk booking'].join(' · '),
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: PortalColors.body),
                  ),
                ],
              ),
            ),
            if (ap.isUrgent)
              const Padding(
                padding: EdgeInsets.only(right: 6),
                child: Icon(LucideIcons.triangleAlert, size: 16, color: PortalColors.red),
              ),
            StatusPill(a.status),
          ]),
          if (ap.problem.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(ap.problem.tr,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 12.5, color: PortalColors.body)),
          ],
          const SizedBox(height: 10),
          if (busy)
            const Center(child: SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2)))
          else
            Row(crossAxisAlignment: CrossAxisAlignment.center, children: [
              if (a.patientPhone.isNotEmpty)
                IconButton.outlined(
                  tooltip: 'Call ${a.patientName}',
                  onPressed: () => launchUrl(Uri(scheme: 'tel', path: a.patientPhone)),
                  icon: const Icon(LucideIcons.phone, size: 16),
                ),
              const SizedBox(width: 8),
              Expanded(
                child: Wrap(
                  alignment: WrapAlignment.end,
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    if (a.status == 'Pending' || a.status == 'Confirmed')
                      TextButton(
                        onPressed: () => _cancel(a),
                        style: TextButton.styleFrom(foregroundColor: PortalColors.red),
                        child: Text((a.status == 'Pending' ? 'Decline' : 'Cancel').tr,
                            style: const TextStyle(fontWeight: FontWeight.w900)),
                      ),
                    if (a.status == 'Pending')
                      FilledButton(
                        onPressed: () => _confirm(a),
                        style: FilledButton.styleFrom(backgroundColor: PortalColors.emerald),
                        child: Text('Confirm'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
                      ),
                    if (a.status == 'Confirmed' && a.isToday)
                      FilledButton.icon(
                        onPressed: () => _checkIn(a),
                        style: FilledButton.styleFrom(backgroundColor: PortalColors.ink),
                        icon: const Icon(LucideIcons.ticket, size: 15),
                        label: Text('Arrived · token'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
                      ),
                    // Completed: view the report and download it as PDF,
                    // exactly like the web's assistant appointments row.
                    if (a.status == 'Completed' && ap.hasPrescription) ...[
                      TextButton.icon(
                        onPressed: () => _viewReport(a),
                        icon: const Icon(LucideIcons.fileText, size: 15),
                        label: Text('View Report'.tr,
                            style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12.5)),
                      ),
                      TextButton.icon(
                        onPressed: () => downloadPrescriptionPdf(
                          doctorName: ap.doctorName,
                          doctorSpecialty: ap.doctorSpecialty,
                          doctorClinic: ap.clinicName,
                          patientName: a.patientName,
                          prescription: ap.prescription!,
                        ),
                        icon: const Icon(LucideIcons.download, size: 15),
                        label:
                            Text('PDF'.tr, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12.5)),
                      ),
                    ],
                    if (a.status == 'Completed' && !ap.hasPrescription)
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(LucideIcons.circleCheck, size: 15, color: PortalColors.emerald),
                          const SizedBox(width: 5),
                          Text('Visit completed'.tr,
                              style: const TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w800,
                                  color: PortalColors.emerald)),
                        ],
                      ),
                  ],
                ),
              ),
            ]),
        ],
      ),
    );
  }

  /// Completed visit: read the doctor's report (web: View Report modal).
  void _viewReport(DoctorAppointment a) {
    final ap = a.appointment;
    showDialog<void>(
      context: context,
      builder: (_) => AlertDialog(
        title: Text('Prescription'.tr, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16)),
        content: SizedBox(
          width: 440,
          child: SingleChildScrollView(child: PrescriptionView(prescription: ap.prescription!)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('Close'.tr, style: const TextStyle(fontWeight: FontWeight.w900)),
          ),
        ],
      ),
    );
  }
}
