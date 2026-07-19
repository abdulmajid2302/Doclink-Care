import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:intl/intl.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/patient_auth_guard.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../../home/presentation/pages/appointment_detail_screen.dart';
import '../../../search/presentation/pages/search_screen.dart';
import '../../../home/data/models/appointment_model.dart';
import '../bloc/appointments_bloc.dart';

/// Appointments tab with upcoming/past segments and actions.
class AppointmentsListScreen extends StatefulWidget {
  const AppointmentsListScreen({super.key});

  @override
  State<AppointmentsListScreen> createState() => _AppointmentsListScreenState();
}

class _AppointmentsListScreenState extends State<AppointmentsListScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    context.read<AppointmentsBloc>().add(LoadAppointmentsEvent());
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthBloc>().state;
    if (auth is! AuthAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: Text(AppStrings.myAppointments)),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(AppStrings.signInToViewAppointments, textAlign: TextAlign.center),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: () => PatientAuthGuard.ensureAuthenticated(context),
                  child: Text(AppStrings.signIn),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        title: Text(AppStrings.myAppointments),
        bottom: TabBar(
          controller: _tabController,
          tabs: const [
            Tab(text: AppStrings.upcoming),
            Tab(text: AppStrings.past),
          ],
        ),
      ),
      body: BlocBuilder<AppointmentsBloc, AppointmentsState>(
        builder: (context, state) {
          if (state is AppointmentsLoading) {
            return const Center(child: CircularProgressIndicator());
          }
          if (state is AppointmentsError) {
            return Center(
              child: ElevatedButton(
                onPressed: () =>
                    context.read<AppointmentsBloc>().add(LoadAppointmentsEvent()),
                child: Text(AppStrings.retry),
              ),
            );
          }
          if (state is AppointmentsLoaded) {
            return TabBarView(
              controller: _tabController,
              children: [
                _AppointmentList(
                  appointments: state.upcoming,
                  upcoming: true,
                ),
                _AppointmentList(
                  appointments: state.past,
                  upcoming: false,
                ),
              ],
            );
          }
          return const SizedBox.shrink();
        },
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(AppDimensions.lg),
          child: ElevatedButton(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<void>(builder: (_) => const SearchScreen()),
            ),
            child: Text(AppStrings.bookNewAppointment),
          ),
        ),
      ),
    );
  }
}

class _AppointmentList extends StatelessWidget {
  const _AppointmentList({required this.appointments, required this.upcoming});

  final List<AppointmentModel> appointments;
  final bool upcoming;

  @override
  Widget build(BuildContext context) {
    if (appointments.isEmpty) {
      return Center(child: Text(AppStrings.noAppointments));
    }
    return RefreshIndicator(
      onRefresh: () async {
        context.read<AppointmentsBloc>().add(LoadAppointmentsEvent());
      },
      child: ListView.separated(
        padding: const EdgeInsets.all(AppDimensions.lg),
        itemCount: appointments.length,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final appointment = appointments[index];
          final date = appointment.appointmentDate;
          final formattedDate = date != null
              ? DateFormat('EEEE, MMM d, yyyy').format(date)
              : AppStrings.pending;
          return Card(
            child: Padding(
              padding: const EdgeInsets.all(AppDimensions.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    appointment.doctorName,
                    style: Theme.of(context).textTheme.displaySmall?.copyWith(fontSize: 18),
                  ),
                  Text(appointment.specialization),
                  Text('$formattedDate at ${appointment.appointmentTime ?? '--'}'),
                  if (appointment.clinicName != null) Text(appointment.clinicName!),
                  const SizedBox(height: AppDimensions.md),
                  if (upcoming) ...[
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        OutlinedButton(
                          onPressed: () {},
                          child: Text(AppStrings.joinVideoCall),
                        ),
                        OutlinedButton(
                          onPressed: () {},
                          child: Text(AppStrings.reschedule),
                        ),
                        TextButton(
                          onPressed: () => _cancel(context, appointment.id),
                          child: Text(AppStrings.cancelAppointment),
                        ),
                      ],
                    ),
                  ] else ...[
                    Wrap(
                      spacing: 8,
                      children: [
                        OutlinedButton(
                          onPressed: () => Navigator.of(context).push(
                            MaterialPageRoute<void>(
                              builder: (_) =>
                                  AppointmentDetailScreen(appointment: appointment),
                            ),
                          ),
                          child: Text(AppStrings.viewPrescription),
                        ),
                        OutlinedButton(
                          onPressed: () => Navigator.of(context).push(
                            MaterialPageRoute<void>(builder: (_) => const SearchScreen()),
                          ),
                          child: Text(AppStrings.bookAgain),
                        ),
                        OutlinedButton(
                          onPressed: () => _review(context, appointment.id),
                          child: Text(AppStrings.addReview),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  void _cancel(BuildContext context, String id) {
    context.read<AppointmentsBloc>().add(CancelAppointmentEvent(id));
  }

  Future<void> _review(BuildContext context, String id) async {
    int rating = 5;
    final commentController = TextEditingController();
    final submitted = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(AppStrings.writeReview),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            DropdownButton<int>(
              value: rating,
              items: List.generate(
                5,
                (i) => DropdownMenuItem(value: i + 1, child: Text('${i + 1}')),
              ),
              onChanged: (v) => rating = v ?? 5,
            ),
            TextField(
              controller: commentController,
              decoration: InputDecoration(labelText: AppStrings.reviewComment),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: Text(AppStrings.ok)),
          ElevatedButton(onPressed: () => Navigator.pop(context, true), child: Text(AppStrings.submit)),
        ],
      ),
    );
    if (submitted == true && context.mounted) {
      context.read<AppointmentsBloc>().add(
            SubmitReviewEvent(
              appointmentId: id,
              rating: rating,
              comment: commentController.text.trim(),
            ),
          );
    }
  }
}
