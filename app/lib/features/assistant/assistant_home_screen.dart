import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../shared/widgets/portal_ui.dart';
import '../clinic/live_queue_view.dart';
import 'assistant_appointments_view.dart';
import 'assistant_dashboard_view.dart';
import 'assistant_patients_view.dart';
import 'assistant_slot_desk_view.dart';
import 'assistant_tasks_view.dart';
import 'assistant_walk_in_view.dart';
import '../../core/l10n/app_lang.dart';
import '../../shared/widgets/language_switcher.dart';

/// The clinic assistant's desk (web `/assistant/*`): dashboard, the live
/// queue, walk-in booking, the fixed-slot desk, appointment requests, the
/// delegated tasks and the clinic's patient register — with settings in the
/// header.
class AssistantHomeScreen extends ConsumerStatefulWidget {
  const AssistantHomeScreen({super.key, this.initialTab = 0});

  /// 0 dashboard, 1 queue, 2 walk-in, 3 slots, 4 appointments, 5 tasks,
  /// 6 patients.
  final int initialTab;

  @override
  ConsumerState<AssistantHomeScreen> createState() => _AssistantHomeScreenState();
}

class _AssistantHomeScreenState extends ConsumerState<AssistantHomeScreen> {
  late int _tab = widget.initialTab.clamp(0, 6);

  /// Bumped after a walk-in so appointments and patients reload when opened.
  int _generation = 0;

  /// The dashboard, slot desk and task list refresh every time their tab is
  /// opened (the web remounts the page on every route change).
  int _dashGen = 0;
  int _slotsGen = 0;
  int _tasksGen = 0;

  static const _tabs = [
    (LucideIcons.home, 'Home', 'Dashboard'),
    (LucideIcons.listOrdered, 'Queue', 'Live Queue'),
    (LucideIcons.sparkles, 'Walk-in', 'Walk-in Desk'),
    (LucideIcons.layoutGrid, 'Slots', 'Fixed Slots'),
    (LucideIcons.calendarCheck, 'Appts', 'Appointments'),
    (LucideIcons.clipboardCheck, 'Tasks', 'My Tasks'),
    (LucideIcons.users, 'Patients', 'Patients'),
  ];

  /// Switch tab, refreshing the views that should reload on every visit.
  void _go(int i) {
    setState(() {
      if (i == 0 && _tab != 0) _dashGen++;
      if (i == 3 && _tab != 3) _slotsGen++;
      if (i == 5 && _tab != 5) _tasksGen++;
      _tab = i;
    });
  }

  Future<void> _logout() async {
    final ok = await portalConfirm(
      context,
      title: 'Sign out?'.tr,
      message: 'You will need to sign in again to use the clinic desk.'.tr,
      confirmLabel: 'Sign out'.tr,
      destructive: true,
    );
    if (ok) await ref.read(sessionProvider.notifier).logout();
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(sessionProvider).user;
    final doctorName = (user['doctorName'] ?? '').toString();
    final clinics = <String>[
      if (user['clinics'] is List)
        for (final c in user['clinics'] as List)
          if (c is Map && c['isDeleted'] != true && (c['clinicName']?.toString().isNotEmpty ?? false))
            c['clinicName'].toString(),
    ];

    return Scaffold(
      backgroundColor: PortalColors.page,
      body: Column(
        children: [
          Material(
            color: Colors.white,
            child: SafeArea(
              bottom: false,
              child: Container(
                height: 62,
                padding: const EdgeInsets.only(left: 14, right: 4),
                decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: PortalColors.line))),
                child: Row(
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: PortalColors.green.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(11),
                      ),
                      child: const Icon(LucideIcons.clipboardList, size: 18, color: Color(0xFF16A34A)),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(_tabs[_tab].$3.tr.toUpperCase(),
                              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                          Text(
                            doctorName.isEmpty ? 'Clinic desk' : 'Clinic desk · $doctorName',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: PortalColors.muted),
                          ),
                        ],
                      ),
                    ),
                    const LanguageSwitcher(),
                    const SizedBox(width: 4),
                    IconButton(
                      key: const Key('assistant-settings'),
                      tooltip: 'Settings'.tr,
                      onPressed: () => context.push('/assistant/settings'),
                      icon: const Icon(LucideIcons.settings, size: 19, color: PortalColors.body),
                    ),
                    IconButton(
                      tooltip: 'Sign out'.tr,
                      onPressed: _logout,
                      icon: const Icon(LucideIcons.logOut, size: 19, color: PortalColors.body),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Expanded(
            child: IndexedStack(
              index: _tab,
              children: [
                AssistantDashboardView(
                  key: ValueKey('dash-$_dashGen'),
                  onOpenWalkIn: () => _go(2),
                  onOpenSlots: () => _go(3),
                  onOpenAppointments: () => _go(4),
                ),
                LiveQueueView(clinics: clinics),
                AssistantWalkInView(
                  onBooked: () => setState(() => _generation++),
                  onOpenQueue: () => _go(1),
                ),
                AssistantSlotDeskView(key: ValueKey('slots-$_slotsGen')),
                AssistantAppointmentsView(key: ValueKey('appts-$_generation')),
                AssistantTasksView(key: ValueKey('tasks-$_tasksGen')),
                AssistantPatientsView(key: ValueKey('patients-$_generation')),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          border: const Border(top: BorderSide(color: PortalColors.line)),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 24, offset: const Offset(0, -6))],
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 60,
            child: Row(
              children: [
                for (var i = 0; i < _tabs.length; i++)
                  Expanded(
                    child: InkWell(
                      onTap: () => _go(i),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(5),
                            decoration: BoxDecoration(
                              color: _tab == i ? PortalColors.green.withValues(alpha: 0.15) : Colors.transparent,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Icon(_tabs[i].$1,
                                size: 18, color: _tab == i ? const Color(0xFF16A34A) : PortalColors.muted),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            _tabs[i].$2.tr.toUpperCase(),
                            style: TextStyle(
                              fontSize: 8.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.3,
                              color: _tab == i ? const Color(0xFF16A34A) : PortalColors.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
