import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_client.dart';
import '../../core/auth/auth_provider.dart';
import '../../models/appointment.dart';
import '../../services/assistant_api.dart';
import '../../widgets/common_widgets.dart';

class AssistantShell extends StatelessWidget {
  const AssistantShell({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.toString();
    final index = location.contains('/assistant/appointments') ? 1 : 0;

    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (i) {
          context.go(i == 0 ? '/assistant' : '/assistant/appointments');
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.dashboard_outlined), label: 'Dashboard'),
          NavigationDestination(icon: Icon(Icons.event_note), label: 'Appointments'),
        ],
      ),
    );
  }
}

class AssistantDashboardScreen extends StatefulWidget {
  const AssistantDashboardScreen({super.key});

  @override
  State<AssistantDashboardScreen> createState() => _AssistantDashboardScreenState();
}

class _AssistantDashboardScreenState extends State<AssistantDashboardScreen> {
  late final AssistantApi _api;
  Map<String, dynamic> _data = {};
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = AssistantApi(context.read<ApiClient>());
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await _api.getDashboardStats();
      setState(() => _data = data);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final stats = Map<String, dynamic>.from(_data['stats'] as Map? ?? {});
    final clinicName = _data['clinicName']?.toString() ?? auth.user?.extra['clinicName']?.toString() ?? 'Clinic';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Assistant desk'),
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await auth.logout();
              if (context.mounted) context.go('/');
            },
          ),
        ],
      ),
      body: _loading
          ? const LoadingView(message: 'Loading clinic stats...')
          : _error != null
              ? ListView(padding: const EdgeInsets.all(16), children: [ErrorBanner(message: _error!, onRetry: _load)])
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      Text(clinicName, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                      Text('Dr. ${_data['doctorName'] ?? auth.user?.extra['doctorName'] ?? ''}', style: const TextStyle(color: Color(0xFF64748B))),
                      const SizedBox(height: 16),
                      GridView.count(
                        crossAxisCount: 2,
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        mainAxisSpacing: 10,
                        crossAxisSpacing: 10,
                        childAspectRatio: 1.4,
                        children: [
                          StatCard(label: 'Today', value: '${stats['todayAppointments'] ?? 0}', icon: Icons.today),
                          StatCard(label: 'Pending', value: '${stats['pendingAppointments'] ?? 0}', icon: Icons.hourglass_top),
                          StatCard(label: 'Confirmed', value: '${stats['confirmedAppointments'] ?? 0}', icon: Icons.check_circle_outline),
                          StatCard(label: 'Clinic patients', value: '${stats['clinicPatients'] ?? 0}', icon: Icons.people_outline),
                        ],
                      ),
                      const SizedBox(height: 20),
                      Text('Recent', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                      const SizedBox(height: 8),
                      ...(_data['recentAppointments'] as List? ?? []).map((raw) {
                        final apt = AppointmentItem.fromJson(Map<String, dynamic>.from(raw as Map));
                        return AppointmentTile(
                          title: apt.patientName,
                          subtitle: '${apt.displayDate} · ${apt.preferredTime ?? ''}',
                          status: apt.status,
                        );
                      }),
                    ],
                  ),
                ),
    );
  }
}

class AssistantAppointmentsScreen extends StatefulWidget {
  const AssistantAppointmentsScreen({super.key});

  @override
  State<AssistantAppointmentsScreen> createState() => _AssistantAppointmentsScreenState();
}

class _AssistantAppointmentsScreenState extends State<AssistantAppointmentsScreen> {
  late final AssistantApi _api;
  List<AppointmentItem> _appointments = [];
  String _filter = 'all';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = AssistantApi(context.read<ApiClient>());
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final items = await _api.getAppointments(status: _filter);
      setState(() => _appointments = items);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _updateStatus(AppointmentItem apt, String status) async {
    try {
      await _api.updateAppointmentStatus(apt.id, status);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Marked as $status')));
      }
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Clinic appointments'),
        actions: [IconButton(icon: const Icon(Icons.refresh), onPressed: _load)],
      ),
      body: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
            child: Row(
              children: ['all', 'pending', 'confirmed', 'completed'].map((status) {
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(
                    label: Text(status[0].toUpperCase() + status.substring(1)),
                    selected: _filter == status,
                    onSelected: (_) {
                      setState(() => _filter = status);
                      _load();
                    },
                  ),
                );
              }).toList(),
            ),
          ),
          Expanded(
            child: _loading
                ? const LoadingView()
                : _error != null
                    ? ListView(padding: const EdgeInsets.all(16), children: [ErrorBanner(message: _error!, onRetry: _load)])
                    : _appointments.isEmpty
                        ? const Center(child: Text('No appointments'))
                        : ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: _appointments.length,
                            itemBuilder: (context, index) {
                              final apt = _appointments[index];
                              return AppointmentTile(
                                title: apt.patientName,
                                subtitle: '${apt.displayDate} · ${apt.preferredTime ?? ''}',
                                status: apt.status,
                                trailing: apt.status == 'pending'
                                    ? PopupMenuButton<String>(
                                        onSelected: (v) => _updateStatus(apt, v),
                                        itemBuilder: (_) => const [
                                          PopupMenuItem(value: 'confirmed', child: Text('Confirm')),
                                          PopupMenuItem(value: 'cancelled', child: Text('Reject')),
                                        ],
                                      )
                                    : null,
                              );
                            },
                          ),
          ),
        ],
      ),
    );
  }
}
