import 'dart:convert';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../home/data/models/appointment_model.dart';
import '../../../home/presentation/bloc/home_bloc.dart';
import '../../../home/presentation/bloc/home_state.dart';

/// Health records from completed appointments plus local uploads.
class HealthRecordsScreen extends StatefulWidget {
  const HealthRecordsScreen({super.key});

  @override
  State<HealthRecordsScreen> createState() => _HealthRecordsScreenState();
}

class _HealthRecordsScreenState extends State<HealthRecordsScreen> {
  static const _storageKey = 'doclink_local_health_records';
  List<Map<String, String>> _localRecords = [];

  @override
  void initState() {
    super.initState();
    _loadLocalRecords();
  }

  Future<void> _loadLocalRecords() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getStringList(_storageKey) ?? [];
    setState(() {
      _localRecords = raw
          .map((item) => Map<String, String>.from(jsonDecode(item) as Map))
          .toList();
    });
  }

  Future<void> _uploadRecord() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
    );
    if (result == null || result.files.isEmpty) return;

    final file = result.files.first;
    final record = {
      'type': AppStrings.labReport,
      'name': file.name,
      'date': DateTime.now().toIso8601String(),
    };
    final prefs = await SharedPreferences.getInstance();
    final updated = [..._localRecords, record];
    await prefs.setStringList(
      _storageKey,
      updated.map((r) => jsonEncode(r)).toList(),
    );
    await _loadLocalRecords();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.healthRecords)),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _uploadRecord,
        label: Text(AppStrings.uploadNewRecord),
        icon: const Icon(Icons.upload_file),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(AppDimensions.lg),
            child: Text(AppStrings.localRecordsNote, style: Theme.of(context).textTheme.bodyMedium),
          ),
          Expanded(
            child: BlocBuilder<HomeBloc, HomeState>(
              builder: (context, state) {
                final completed = state is HomeLoaded
                    ? state.appointments
                        .where((a) => a.status == 'completed')
                        .toList()
                    : <AppointmentModel>[];
                final items = [
                  ...completed.map(
                    (a) => _RecordTile(
                      type: AppStrings.prescriptions,
                      title: a.doctorName,
                      subtitle: a.specialization,
                    ),
                  ),
                  ..._localRecords.map(
                    (r) => _RecordTile(
                      type: r['type'] ?? AppStrings.labReport,
                      title: r['name'] ?? 'Record',
                      subtitle: r['date'] ?? '',
                    ),
                  ),
                ];
                if (items.isEmpty) {
                  return Center(child: Text(AppStrings.noPrescriptions));
                }
                return ListView.separated(
                  padding: const EdgeInsets.all(AppDimensions.lg),
                  itemCount: items.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (_, index) => items[index],
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _RecordTile extends StatelessWidget {
  const _RecordTile({
    required this.type,
    required this.title,
    required this.subtitle,
  });

  final String type;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: AppColors.lightBlueHighlight,
          child: Icon(Icons.description, color: AppColors.primaryBlue),
        ),
        title: Text(title),
        subtitle: Text('$type • $subtitle'),
        trailing: PopupMenuButton<String>(
          itemBuilder: (_) => [
            PopupMenuItem(value: 'share', child: Text(AppStrings.share)),
            PopupMenuItem(value: 'delete', child: Text(AppStrings.delete)),
          ],
        ),
      ),
    );
  }
}
