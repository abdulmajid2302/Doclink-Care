import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import '../patient/data/chat_models.dart' show chatTime;
import 'data/assistant_repository.dart';
import '../../core/l10n/app_lang.dart';

/// The clinic's patient register (patients the desk or doctor registered).
class AssistantPatientsView extends ConsumerStatefulWidget {
  const AssistantPatientsView({super.key});

  @override
  ConsumerState<AssistantPatientsView> createState() => _AssistantPatientsViewState();
}

class _AssistantPatientsViewState extends ConsumerState<AssistantPatientsView> {
  List<ClinicPatient> _patients = const [];
  bool _loading = true;
  String? _error;
  String _search = '';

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
      final list = await ref.read(assistantRepositoryProvider).fetchPatients();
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

  @override
  Widget build(BuildContext context) {
    final q = _search.trim().toLowerCase();
    final visible = _patients
        .where((p) => q.isEmpty || p.name.toLowerCase().contains(q) || p.phone.contains(q) || p.email.toLowerCase().contains(q))
        .toList();
    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: PortalSearchField(hint: 'Search name, phone or email'.tr, onChanged: (v) => setState(() => _search = v)),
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
                                  icon: LucideIcons.users,
                                  title: _patients.isEmpty ? 'No registered patients' : 'No match',
                                  message: _patients.isEmpty
                                      ? 'Patients you register at the walk-in desk appear here.'
                                      : 'Try another name or number.',
                                ),
                              ),
                            ])
                          : ListView.separated(
                              padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                              itemCount: visible.length + 1,
                              separatorBuilder: (_, _) => const SizedBox(height: 10),
                              itemBuilder: (_, i) {
                                if (i == 0) {
                                  return Text('{n} registered'.trf({'n': _patients.length}),
                                      style: const TextStyle(
                                          fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1, color: PortalColors.muted));
                                }
                                final p = visible[i - 1];
                                final facts = [
                                  if (p.age != null) '{n} yrs'.trf({'n': p.age}),
                                  if (p.gender.isNotEmpty) (p.gender[0].toUpperCase() + p.gender.substring(1)).tr,
                                  if (p.createdAt != null) 'Since ${chatTime(p.createdAt)}',
                                ].join(' · ');
                                return PortalCard(
                                  padding: const EdgeInsets.all(14),
                                  child: Row(children: [
                                    CircleAvatar(
                                      radius: 21,
                                      backgroundColor: PortalColors.green.withValues(alpha: 0.15),
                                      child: Text(p.name[0].tr.toUpperCase(),
                                          style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF16A34A))),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(p.name.tr,
                                              style: const TextStyle(
                                                  fontSize: 14, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                                          Text([p.phone, if (facts.isNotEmpty) facts].join(' · '),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: const TextStyle(fontSize: 12, color: PortalColors.body)),
                                        ],
                                      ),
                                    ),
                                    if (p.phone.isNotEmpty)
                                      IconButton(
                                        tooltip: 'Call ${p.name}',
                                        onPressed: () => launchUrl(Uri(scheme: 'tel', path: p.phone)),
                                        icon: const Icon(LucideIcons.phone, size: 18, color: PortalColors.body),
                                      ),
                                  ]),
                                );
                              },
                            ),
                    ),
        ),
      ],
    );
  }
}
