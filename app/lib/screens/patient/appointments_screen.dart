import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_client.dart';
import '../../models/appointment.dart';
import '../../services/patient_api.dart';
import '../../widgets/common_widgets.dart';

class PatientAppointmentsScreen extends StatefulWidget {
  const PatientAppointmentsScreen({super.key});

  @override
  State<PatientAppointmentsScreen> createState() => _PatientAppointmentsScreenState();
}

class _PatientAppointmentsScreenState extends State<PatientAppointmentsScreen> {
  late final PatientApi _api;
  List<AppointmentItem> _appointments = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = PatientApi(context.read<ApiClient>());
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final items = await _api.getAppointments();
      setState(() => _appointments = items);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _cancel(String id) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Cancel appointment?'),
        content: const Text('This will cancel your booking request.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('No')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Yes, cancel')),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      await _api.cancelAppointment(id);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Appointment cancelled')));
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
        title: const Text('My appointments'),
        actions: [IconButton(icon: const Icon(Icons.refresh), onPressed: _load)],
      ),
      body: _loading
          ? const LoadingView(message: 'Loading appointments...')
          : _error != null
              ? ListView(
                  padding: const EdgeInsets.all(16),
                  children: [ErrorBanner(message: _error!, onRetry: _load)],
                )
              : _appointments.isEmpty
                  ? const Center(child: Text('No appointments yet'))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _appointments.length,
                        itemBuilder: (context, index) {
                          final apt = _appointments[index];
                          final canCancel = apt.status == 'pending' || apt.status == 'confirmed';
                          return AppointmentTile(
                            title: apt.doctorName,
                            subtitle: '${apt.specialization ?? 'Consultation'} · ${apt.displayDate} · ${apt.preferredTime ?? ''}',
                            status: apt.status,
                            trailing: canCancel
                                ? IconButton(
                                    icon: const Icon(Icons.cancel_outlined, color: Color(0xFFDC2626)),
                                    onPressed: () => _cancel(apt.id),
                                  )
                                : null,
                          );
                        },
                      ),
                    ),
    );
  }
}
