import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/appointment_actions.dart';
import 'widgets/doctor_page.dart';

/// Patients the doctor has seen (completed visits) or registered at the
/// clinic, with each patient's visit history and prescriptions.
class DoctorPatientsScreen extends ConsumerStatefulWidget {
  const DoctorPatientsScreen({super.key});

  @override
  ConsumerState<DoctorPatientsScreen> createState() => _DoctorPatientsScreenState();
}

class _DoctorPatientsScreenState extends ConsumerState<DoctorPatientsScreen> {
  List<DoctorPatient> _patients = const [];
  bool _loading = true;
  String? _error;
  String _search = '';
  String _sort = 'recent';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _patients.isEmpty;
      _error = null;
    });
    try {
      final list = await ref.read(doctorRepositoryProvider).fetchPatients();
      if (!mounted) return;
      setState(() {
        _patients = list;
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

  List<DoctorPatient> get _visible {
    final q = _search.trim().toLowerCase();
    final list = _patients
        .where((p) => q.isEmpty || p.name.toLowerCase().contains(q) || p.phone.contains(q) || p.email.toLowerCase().contains(q))
        .toList();
    switch (_sort) {
      case 'visits':
        list.sort((a, b) => b.totalVisits.compareTo(a.totalVisits));
      case 'name':
        list.sort((a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()));
      default:
        list.sort((a, b) => (b.lastVisit ?? DateTime(0)).compareTo(a.lastVisit ?? DateTime(0)));
    }
    return list;
  }

  @override
  Widget build(BuildContext context) {
    final visible = _visible;
    return DoctorPage(
      title: 'Patients',
      caption: _loading ? null : '${_patients.length} in your records',
      bottom: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: Column(children: [
          PortalSearchField(hint: 'Search name, phone or email', onChanged: (v) => setState(() => _search = v)),
          const SizedBox(height: 10),
          PortalChips(
            options: const [('recent', 'Recent visit'), ('visits', 'Most visits'), ('name', 'Name A–Z')],
            selected: _sort,
            onSelected: (v) => setState(() => _sort = v),
          ),
        ]),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: _load,
                  child: visible.isEmpty
                      ? ListView(children: [
                          SizedBox(
                            height: 360,
                            child: PortalNotice(
                              icon: LucideIcons.users,
                              title: _patients.isEmpty ? 'No patients yet' : 'No match',
                              message: _patients.isEmpty
                                  ? 'Patients appear here after a completed visit or clinic registration.'
                                  : 'Try another name or number.',
                            ),
                          ),
                        ])
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                          itemCount: visible.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (_, i) => _tile(visible[i]),
                        ),
                ),
    );
  }

  Widget _tile(DoctorPatient p) {
    final facts = [
      if (p.age != null) '${p.age} yrs',
      if (p.gender.isNotEmpty) p.gender[0].toUpperCase() + p.gender.substring(1),
      if (p.bloodGroup.isNotEmpty) p.bloodGroup,
    ].join(' · ');
    return PortalCard(
      onTap: () => _showPatient(p),
      padding: const EdgeInsets.all(14),
      child: Row(
        children: [
          CircleAvatar(
            radius: 22,
            backgroundColor: PortalColors.violet.withValues(alpha: 0.12),
            child: Text(p.name[0].toUpperCase(),
                style: const TextStyle(fontWeight: FontWeight.w900, color: PortalColors.violet)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(p.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                Text(
                  [if (facts.isNotEmpty) facts, if (p.phone.isNotEmpty) p.phone].join(' · '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12, color: PortalColors.body),
                ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text('${p.totalVisits}',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: PortalColors.ink)),
              Text(p.totalVisits == 1 ? 'visit' : 'visits',
                  style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: PortalColors.muted)),
            ],
          ),
        ],
      ),
    );
  }

  void _showPatient(DoctorPatient p) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: PortalColors.page,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
      builder: (_) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.8,
        maxChildSize: 0.95,
        builder: (_, scroll) => ListView(
          controller: scroll,
          padding: const EdgeInsets.fromLTRB(18, 12, 18, 28),
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(color: PortalColors.border, borderRadius: BorderRadius.circular(9)),
              ),
            ),
            const SizedBox(height: 14),
            Text(p.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: PortalColors.ink)),
            const SizedBox(height: 4),
            Text(
              [
                if (p.age != null) '${p.age} years',
                if (p.gender.isNotEmpty) p.gender,
                if (p.bloodGroup.isNotEmpty) 'Blood ${p.bloodGroup}',
              ].join(' · '),
              style: const TextStyle(fontSize: 13, color: PortalColors.body),
            ),
            const SizedBox(height: 12),
            Row(children: [
              if (p.phone.isNotEmpty)
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => launchUrl(Uri(scheme: 'tel', path: p.phone)),
                    icon: const Icon(LucideIcons.phone, size: 15),
                    label: Text(p.phone, overflow: TextOverflow.ellipsis),
                  ),
                ),
              if (p.phone.isNotEmpty && p.email.isNotEmpty) const SizedBox(width: 8),
              if (p.email.isNotEmpty)
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => launchUrl(Uri(scheme: 'mailto', path: p.email)),
                    icon: const Icon(LucideIcons.mail, size: 15),
                    label: const Text('Email'),
                  ),
                ),
            ]),
            const SizedBox(height: 18),
            PortalLabel('Visit history (${p.visits.length})'),
            if (p.visits.isEmpty)
              const PortalCard(
                child: PortalNotice(
                  icon: LucideIcons.clipboardList,
                  title: 'No completed visits',
                  message: 'This patient was registered at the clinic but has not been seen yet.',
                  compact: true,
                ),
              ),
            for (final v in p.visits)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: PortalCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(children: [
                        const Icon(LucideIcons.calendarCheck, size: 15, color: PortalColors.emerald),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            [v.appointment.displayDate, v.appointment.displayTime].where((s) => s.isNotEmpty).join(' · '),
                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: PortalColors.ink),
                          ),
                        ),
                        if (v.appointment.fee > 0)
                          Text(formatRupees(v.appointment.fee),
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.body)),
                      ]),
                      if (v.appointment.problem.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(v.appointment.problem, style: const TextStyle(fontSize: 12.5, color: PortalColors.body)),
                      ],
                      if (v.appointment.hasPrescription) ...[
                        const SizedBox(height: 10),
                        PrescriptionView(prescription: v.appointment.prescription!),
                      ],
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
