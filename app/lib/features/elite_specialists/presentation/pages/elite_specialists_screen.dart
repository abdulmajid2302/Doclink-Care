import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/utils/doctor_filter.dart';
import '../../../../shared/widgets/doctor_card.dart';
import '../../../../shared/widgets/error_retry_view.dart';
import '../../../../shared/widgets/section_header.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../doctors/presentation/bloc/doctors_bloc.dart';
import '../../../doctors/presentation/pages/doctor_detail_screen.dart';

/// Elite specialists screen powered by `/api/doctor/top-rated`.
class EliteSpecialistsScreen extends StatefulWidget {
  const EliteSpecialistsScreen({super.key});

  @override
  State<EliteSpecialistsScreen> createState() => _EliteSpecialistsScreenState();
}

class _EliteSpecialistsScreenState extends State<EliteSpecialistsScreen> {
  String? _specialty;
  double? _minRating = 4.5;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() {
    context.read<DoctorsBloc>().add(
          LoadEliteDoctorsEvent(
            filter: DoctorFilter(
              specialty: _specialty,
              minRating: _minRating,
            ),
          ),
        );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.eliteSpecialists)),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: SectionHeader(
              title: AppStrings.eliteSpecialists,
              subtitle: AppStrings.eliteSpecialistsSubtitle,
            ),
          ),
          Expanded(
            child: BlocBuilder<DoctorsBloc, DoctorsState>(
              builder: (context, state) {
                if (state is DoctorsLoading) {
                  return const Center(child: CircularProgressIndicator());
                }
                if (state is DoctorsError) {
                  return ErrorRetryView(message: state.message, onRetry: _load);
                }
                if (state is DoctorsLoaded) {
                  return RefreshIndicator(
                    onRefresh: () async => _load(),
                    child: ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: state.doctors.length,
                      itemBuilder: (context, index) {
                        final doctor = state.doctors[index];
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: DoctorCard(
                            doctor: doctor,
                            showEliteBadge: true,
                            onBook: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => BookingFlowScreen(doctor: doctor),
                              ),
                            ),
                            onViewProfile: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  );
                }
                return const SizedBox.shrink();
              },
            ),
          ),
        ],
      ),
    );
  }
}
