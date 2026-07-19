import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../../home/presentation/bloc/home_bloc.dart';
import '../../../home/presentation/bloc/home_state.dart';

/// Health records view derived from completed appointments/prescriptions.
class HealthRecordsScreen extends StatelessWidget {
  const HealthRecordsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.healthRecords)),
      body: BlocBuilder<HomeBloc, HomeState>(
        builder: (context, state) {
          if (state is! HomeLoaded) {
            return Center(child: Text(AppStrings.comingSoon));
          }

          final completed = state.appointments
              .where((item) => item.status == 'completed')
              .toList();

          if (completed.isEmpty) {
            return Center(child: Text(AppStrings.noPrescriptions));
          }

          return ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: completed.length,
            itemBuilder: (context, index) {
              final record = completed[index];
              return Card(
                child: ListTile(
                  title: Text(record.doctorName),
                  subtitle: Text('${AppStrings.prescriptions} • ${record.specialization}'),
                  trailing: Text(record.status.toUpperCase()),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
