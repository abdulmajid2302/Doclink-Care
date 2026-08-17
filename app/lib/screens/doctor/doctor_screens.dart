import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../core/auth/auth_provider.dart';
import '../../models/appointment.dart';
import '../../services/doctor_api.dart';
import '../../core/api/api_client.dart';
import '../../widgets/common_widgets.dart';

class DoctorShell extends StatelessWidget {
  const DoctorShell({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.toString();
    final index = location.contains('/doctor/appointments') ? 1 : 0;

    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (i) {
          context.go(i == 0 ? '/doctor' : '/doctor/appointments');
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.dashboard_outlined), label: 'Dashboard'),
          NavigationDestination(icon: Icon(Icons.event_note), label: 'Appointments'),
        ],
      ),
    );
  }
}

class DoctorDashboardScreen extends StatefulWidget {
  const DoctorDashboardScreen({super.key});

  @override
  State<DoctorDashboardScreen> createState() => _DoctorDashboardScreenState();
}

class _DoctorDashboardScreenState extends State<DoctorDashboardScreen> {
  late final DoctorApi _api;
  Map<String, dynamic> _data = {};
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = DoctorApi(context.read<ApiClient>());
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

    return Scaffold(
      appBar: AppBar(
        title: const Text('Doctor dashboard'),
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
          ? const LoadingView(message: 'Loading dashboard...')
          : _error != null
              ? ListView(
                  padding: const EdgeInsets.all(16),
                  children: [ErrorBanner(message: _error!, onRetry: _load)],
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      Text(
                        'Welcome, Dr. ${auth.user?.name.split(' ').first ?? ''}',
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 16),
                      GridView.count(
                        crossAxisCount: 2,
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        mainAxisSpacing: 10,
                        crossAxisSpacing: 10,
                        childAspectRatio: 1.4,
                        children: [
                          StatCard(label: 'Pending', value: '${stats['pendingAppointments'] ?? 0}', icon: Icons.hourglass_top),
                          StatCard(label: 'Confirmed', value: '${stats['confirmedAppointments'] ?? 0}', icon: Icons.check_circle_outline),
                          StatCard(label: 'Completed', value: '${stats['completedAppointments'] ?? 0}', icon: Icons.task_alt),
                          StatCard(label: 'Patients', value: '${stats['totalPatients'] ?? 0}', icon: Icons.people_outline),
                        ],
                      ),
                      const SizedBox(height: 20),
                      Text('Recent appointments', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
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

class DoctorAppointmentsScreen extends StatefulWidget {
  const DoctorAppointmentsScreen({super.key});

  @override
  State<DoctorAppointmentsScreen> createState() => _DoctorAppointmentsScreenState();
}

class _DoctorAppointmentsScreenState extends State<DoctorAppointmentsScreen> {
  late final DoctorApi _api;
  List<AppointmentItem> _appointments = [];
  String _filter = 'all';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = DoctorApi(context.read<ApiClient>());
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
        title: const Text('Appointments'),
        actions: [IconButton(icon: const Icon(Icons.refresh), onPressed: _load)],
      ),
      body: Column(
        children: [
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
            child: Row(
              children: ['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) {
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
