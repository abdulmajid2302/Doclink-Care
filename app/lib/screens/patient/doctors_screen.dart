import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../models/doctor.dart';
import '../../services/patient_api.dart';
import '../../widgets/common_widgets.dart';

class DoctorsScreen extends StatefulWidget {
  const DoctorsScreen({super.key});

  @override
  State<DoctorsScreen> createState() => _DoctorsScreenState();
}

class _DoctorsScreenState extends State<DoctorsScreen> {
  late final PatientApi _api;
  final _searchController = TextEditingController();
  List<DoctorSummary> _doctors = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = PatientApi(context.read<ApiClient>());
    _load();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final doctors = await _api.getApprovedDoctors(search: _searchController.text.trim());
      setState(() => _doctors = doctors);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Doctors'),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => context.pop()),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchController,
                    decoration: const InputDecoration(
                      hintText: 'Search by name or specialty',
                      prefixIcon: Icon(Icons.search),
                    ),
                    onSubmitted: (_) => _load(),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filled(onPressed: _load, icon: const Icon(Icons.search)),
              ],
            ),
          ),
          Expanded(
            child: _loading
                ? const LoadingView(message: 'Loading doctors...')
                : _error != null
                    ? ListView(
                        padding: const EdgeInsets.all(16),
                        children: [ErrorBanner(message: _error!, onRetry: _load)],
                      )
                    : _doctors.isEmpty
                        ? const Center(child: Text('No doctors found', style: TextStyle(color: AppColors.textMuted)))
                        : ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: _doctors.length,
                            itemBuilder: (context, index) {
                              final doc = _doctors[index];
                              return Card(
                                margin: const EdgeInsets.only(bottom: 10),
                                child: ListTile(
                                  contentPadding: const EdgeInsets.all(12),
                                  leading: CircleAvatar(
                                    backgroundColor: AppColors.primary.withValues(alpha: 0.12),
                                    child: const Icon(Icons.person, color: AppColors.primary),
                                  ),
                                  title: Text(doc.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                                  subtitle: Text(
                                    '${doc.specialization}${doc.city != null ? ' · ${doc.city}' : ''}\nRs. ${doc.consultationFee}',
                                  ),
                                  isThreeLine: true,
                                  trailing: doc.rating != null
                                      ? Chip(label: Text('★ ${doc.rating!.toStringAsFixed(1)}'))
                                      : null,
                                  onTap: () => context.push('/patient/doctors/${doc.id}', extra: doc),
                                ),
                              );
                            },
                          ),
          ),
        ],
      ),
    );
  }
}
