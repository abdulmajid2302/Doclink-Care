import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/doctor_models.dart';
import 'data/doctor_repository.dart';
import 'widgets/appointment_actions.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import 'widgets/doctor_page.dart';
import '../../core/l10n/app_lang.dart';

/// Every appointment, filtered by status and searchable, with the actions
/// the backend allows for each (accept / decline / complete / cancel).
class DoctorAppointmentsScreen extends ConsumerStatefulWidget {
  const DoctorAppointmentsScreen({super.key, this.initialStatus});

  /// `pending`, `confirmed`, `completed`, `cancelled` or null for all.
  final String? initialStatus;

  @override
  ConsumerState<DoctorAppointmentsScreen> createState() => _DoctorAppointmentsScreenState();
}

class _DoctorAppointmentsScreenState extends ConsumerState<DoctorAppointmentsScreen> {
  static const _filters = [
    ('all', 'All'),
    ('today', 'Today'),
    ('pending', 'Pending'),
    ('confirmed', 'Confirmed'),
    ('completed', 'Completed'),
    ('cancelled', 'Cancelled'),
  ];

  List<DoctorAppointment> _all = const [];
  bool _loading = true;
  String? _error;
  late String _filter;
  String _search = '';
  final Set<String> _busy = {};

  @override
  void initState() {
    super.initState();
    final s = widget.initialStatus;
    _filter = _filters.any((f) => f.$1 == s) ? s! : 'all';
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = _all.isEmpty;
      _error = null;
    });
    try {
      final list = await ref.read(doctorRepositoryProvider).fetchAppointments();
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

  Future<void> _act(DoctorAppointment a, AppointmentAction action) async {
    setState(() => _busy.add(a.id));
    final message = await runAppointmentAction(context, ref, a, action);
    if (!mounted) return;
    setState(() => _busy.remove(a.id));
    if (message != null) {
      portalToast(context, message);
      _load();
    }
  }

  int _count(String filter) => _all.where((a) => _matches(a, filter)).length;

  bool _matches(DoctorAppointment a, String filter) => switch (filter) {
        'all' => true,
        'today' => a.isToday && a.status != 'Cancelled',
        _ => a.status.toLowerCase() == filter,
      };

  List<DoctorAppointment> get _visible {
    final q = _search.trim().toLowerCase();
    final list = _all.where((a) {
      if (!_matches(a, _filter)) return false;
      if (q.isEmpty) return true;
      return a.patientName.toLowerCase().contains(q) ||
          a.patientPhone.contains(q) ||
          a.appointment.problem.toLowerCase().contains(q);
    }).toList();
    if (_filter == 'today') {
      list.sort((x, y) => minutesOfDay(x.appointment.timeSlot).compareTo(minutesOfDay(y.appointment.timeSlot)));
    }
    return list;
  }

  @override
  Widget build(BuildContext context) {
    final visible = _visible;
    return DoctorPage(
      title: 'Appointments'.tr,
      caption: _loading ? null : '${_count('pending')} pending · ${_count('today')} today',
      tab: DoctorNavTab.appointments,
      actions: [
        IconButton(
          tooltip: 'Refresh'.tr,
          icon: const Icon(LucideIcons.refreshCw, size: 18, color: PortalColors.body),
          onPressed: _load,
        ),
      ],
      bottom: Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: Column(
          children: [
            PortalSearchField(hint: 'Search patient, phone or reason'.tr, onChanged: (v) => setState(() => _search = v)),
            const SizedBox(height: 10),
            PortalChips(
              options: [
                for (final (value, label) in _filters)
                  (value, _loading || value == 'all' ? label.tr : '${label.tr} ${_count(value)}'),
              ],
              selected: _filter,
              onSelected: (v) => setState(() => _filter = v),
            ),
          ],
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null && _all.isEmpty
              ? PortalError(message: _error!, onRetry: _load)
              : RefreshIndicator(
                  onRefresh: _load,
                  child: visible.isEmpty
                      ? ListView(children: [
                          SizedBox(
                            height: 360,
                            child: PortalNotice(
                              icon: LucideIcons.calendarX,
                              title: _all.isEmpty ? 'No appointments yet' : 'Nothing here',
                              message: _all.isEmpty
                                  ? 'Bookings from patients and your clinic desk appear here.'
                                  : 'No appointment matches this filter.',
                            ),
                          ),
                        ])
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                          itemCount: visible.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (_, i) {
                            final a = visible[i];
                            return AppointmentCard(
                              appointment: a,
                              busy: _busy.contains(a.id),
                              onAction: (action) => _act(a, action),
                              onChanged: _load,
                            );
                          },
                        ),
                ),
    );
  }
}
