import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../../home/presentation/bloc/home_bloc.dart';
import '../../../home/presentation/bloc/home_event.dart';
import '../../../home/presentation/bloc/home_state.dart';
import '../../../home/presentation/pages/appointment_detail_screen.dart';

/// Full appointments list tab using existing home appointment data.
class AppointmentsListScreen extends StatelessWidget {
  const AppointmentsListScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.appointments)),
      body: BlocBuilder<HomeBloc, HomeState>(
        builder: (context, state) {
          if (state is HomeLoading) {
            return const Center(child: CircularProgressIndicator());
          }
          if (state is HomeLoaded) {
            if (state.appointments.isEmpty) {
              return Center(child: Text(AppStrings.noAppointments));
            }
            return RefreshIndicator(
              onRefresh: () async {
                context.read<HomeBloc>().add(const RefreshHomeDataEvent());
              },
              child: ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: state.appointments.length,
                separatorBuilder: (context, index) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final appointment = state.appointments[index];
                  return ListTile(
                    tileColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: const BorderSide(color: Color(0xFFe5e7eb)),
                    ),
                    title: Text(appointment.doctorName),
                    subtitle: Text('${appointment.specialization} • ${appointment.status}'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => AppointmentDetailScreen(appointment: appointment),
                        ),
                      );
                    },
                  );
                },
              ),
            );
          }
          return Center(
            child: ElevatedButton(
              onPressed: () => context.read<HomeBloc>().add(const GetHomeDataEvent()),
              child: Text(AppStrings.retry),
            ),
          );
        },
      ),
    );
  }
}
