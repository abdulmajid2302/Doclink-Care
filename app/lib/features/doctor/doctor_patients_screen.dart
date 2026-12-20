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
import '../../core/l10n/app_lang.dart';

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
      title: 'Patients'.tr,
      caption: _loading ? null : '${_patients.length} in your records',
      bottom: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: Column(children: [
          PortalSearchField(hint: 'Search name, phone or email'.tr, onChanged: (v) => setState(() => _search = v)),
          const SizedBox(height: 10),
          PortalChips(
            options: [('recent', 'Recent visit'), ('visits', 'Most visits'), ('name'.tr, 'Name A–Z')],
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
      if (p.age != null) '{n} yrs'.trf({'n': p.age}),
      if (p.gender.isNotEmpty) (p.gender[0].toUpperCase() + p.gender.substring(1)).tr,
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
            child: Text(p.name[0].tr.toUpperCase(),
                style: const TextStyle(fontWeight: FontWeight.w900, color: PortalColors.violet)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(p.name.tr,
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
            Text(p.name.tr, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: PortalColors.ink)),
            const SizedBox(height: 4),
            Text(
              [
                if (p.age != null) '${p.age} years',
                if (p.gender.isNotEmpty) p.gender.tr,
                if (p.bloodGroup.isNotEmpty) 'Blood {group}'.trf({'group': p.bloodGroup}),
              ].join(' · '),
              style: const TextStyle(fontSize: 13, color: PortalColors.body),
            ),
            const SizedBox(height: 12),
            // Health Passport facts — what the patient answered in their
            // questionnaire, exactly like the web's patient detail sheet.
            PortalLabel('Health Passport'.tr),
            PortalCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(children: [
                    const Icon(LucideIcons.heartPulse, size: 15, color: PortalColors.blue),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'The basic facts your doctor sees at every visit'.tr,
                        style: const TextStyle(fontSize: 11.5, color: PortalColors.muted, height: 1.35),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: (p.basicsCompleted ? PortalColors.emerald : PortalColors.amber)
                            .withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(99),
                        border: Border.all(
                          color: (p.basicsCompleted ? PortalColors.emerald : PortalColors.amber)
                              .withValues(alpha: 0.4),
                        ),
                      ),
                      child: Text(
                        (p.basicsCompleted ? 'Complete' : 'Not completed').tr.toUpperCase(),
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1,
                          color: p.basicsCompleted ? PortalColors.emerald : PortalColors.amber,
                        ),
                      ),
                    ),
                  ]),
                  const SizedBox(height: 12),
                  Row(children: [
                    _fact('Height', p.heightCm == null ? '—' : _heightText(p.heightCm!)),
                    const SizedBox(width: 14),
                    _fact('Weight', p.weightKg == null
                        ? '—'
                        : '${p.weightKg! == p.weightKg!.roundToDouble() ? p.weightKg!.round() : p.weightKg!.toStringAsFixed(1)} ${'kg'.tr}'),
                  ]),
                  _chips('Conditions', p.medicalConditions, PortalColors.emerald),
                  _chips('Allergies', p.allergies, PortalColors.amber),
                  _chips('Daily Medicines', p.currentMedicines, PortalColors.blue),
                ],
              ),
            ),
            const SizedBox(height: 18),
            Row(children: [
              if (p.phone.isNotEmpty)
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => launchUrl(Uri(scheme: 'tel', path: p.phone)),
                    icon: const Icon(LucideIcons.phone, size: 15),
                    label: Text(p.phone.tr, overflow: TextOverflow.ellipsis),
                  ),
                ),
              if (p.phone.isNotEmpty && p.email.isNotEmpty) const SizedBox(width: 8),
              if (p.email.isNotEmpty)
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => launchUrl(Uri(scheme: 'mailto', path: p.email)),
                    icon: const Icon(LucideIcons.mail, size: 15),
                    label: Text('Email'.tr),
                  ),
                ),
            ]),
            const SizedBox(height: 18),
            PortalLabel('Visit history ({n})'.trf({'n': p.visits.length})),
            if (p.visits.isEmpty)
              PortalCard(
                child: PortalNotice(
                  icon: LucideIcons.clipboardList,
                  title: 'No completed visits'.tr,
                  message: 'This patient was registered at the clinic but has not been seen yet.'.tr,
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
                        Text(v.appointment.problem.tr, style: const TextStyle(fontSize: 12.5, color: PortalColors.body)),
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

  /// One labelled fact (HEIGHT / WEIGHT) in the Health Passport block.
  static Widget _fact(String label, String value) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label.tr.toUpperCase(),
            style: const TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.4,
              color: PortalColors.muted,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            value,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: PortalColors.ink),
          ),
        ],
      ),
    );
  }

  /// A labelled chip row (CONDITIONS / ALLERGIES / DAILY MEDICINES).
  static Widget _chips(String label, List<String> items, Color color) {
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label.tr.toUpperCase(),
            style: const TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.4,
              color: PortalColors.muted,
            ),
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: items.isEmpty
                ? [
                    Text(
                      'None reported'.tr,
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.body),
                    ),
                  ]
                : [
                    for (final item in items)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: color.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: color.withValues(alpha: 0.35)),
                        ),
                        child: Text(
                          item.tr,
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: color),
                        ),
                      ),
                  ],
          ),
        ],
      ),
    );
  }

  /// Height as the patient typed it: 168 cm -> 5'6" (168 cm).
  static String _heightText(double cm) {
    final totalInches = cm / 2.54;
    final feet = totalInches ~/ 12;
    final inches = (totalInches % 12).round();
    return "$feet' $inches\" (${cm.round()} cm)";
  }
}
