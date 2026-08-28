import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../../../shared/widgets/doctor_card.dart';
import '../../../../shared/widgets/error_retry_view.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../doctors/presentation/bloc/doctors_bloc.dart';
import '../../../doctors/presentation/pages/doctor_detail_screen.dart';

enum DirectoryType { doctor, hospital, service, pharmacy }

/// Searchable medical directory using approved doctors list.
class MedicalDirectoryScreen extends StatefulWidget {
  const MedicalDirectoryScreen({super.key});

  @override
  State<MedicalDirectoryScreen> createState() => _MedicalDirectoryScreenState();
}

class _MedicalDirectoryScreenState extends State<MedicalDirectoryScreen> {
  DirectoryType _type = DirectoryType.doctor;
  bool _gridView = false;
  final _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    context.read<DoctorsBloc>().add(LoadDoctorsEvent());
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _search() {
    context.read<DoctorsBloc>().add(
          LoadDoctorsEvent(searchQuery: _searchController.text.trim()),
        );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppStrings.medicalDirectory),
        actions: [
          IconButton(
            icon: Icon(_gridView ? Icons.view_list : Icons.grid_view),
            onPressed: () => setState(() => _gridView = !_gridView),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: AppStrings.searchDoctorsHint,
                prefixIcon: const Icon(Icons.search),
              ),
              onSubmitted: (_) => _search(),
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: DirectoryType.values.map((type) {
                final label = switch (type) {
                  DirectoryType.doctor => AppStrings.typeDoctor,
                  DirectoryType.hospital => AppStrings.typeHospital,
                  DirectoryType.service => AppStrings.typeService,
                  DirectoryType.pharmacy => AppStrings.typePharmacy,
                };
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(label),
                    selected: _type == type,
                    onSelected: (_) => setState(() => _type = type),
                  ),
                );
              }).toList(),
            ),
          ),
          Expanded(
            child: _type == DirectoryType.doctor
                ? BlocBuilder<DoctorsBloc, DoctorsState>(
                    builder: (context, state) {
                      if (state is DoctorsLoading) {
                        return const Center(child: CircularProgressIndicator());
                      }
                      if (state is DoctorsError) {
                        return ErrorRetryView(message: state.message, onRetry: _search);
                      }
                      if (state is DoctorsLoaded) {
                        if (_gridView) {
                          return GridView.builder(
                            padding: const EdgeInsets.all(16),
                            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                              crossAxisCount: 2,
                              childAspectRatio: 0.72,
                              crossAxisSpacing: 12,
                              mainAxisSpacing: 12,
                            ),
                            itemCount: state.doctors.length,
                            itemBuilder: (context, index) {
                              final doctor = state.doctors[index];
                              return DoctorCard(
                                doctor: doctor,
                                compact: true,
                                onBook: () => Navigator.of(context).push(
                                  MaterialPageRoute<void>(
                                    builder: (_) => BookingFlowScreen(doctor: doctor),
                                  ),
                                ),
                              );
                            },
                          );
                        }
                        return ListView.separated(
                          padding: const EdgeInsets.all(16),
                          itemCount: state.doctors.length,
                          separatorBuilder: (_, __) => const SizedBox(height: 12),
                          itemBuilder: (context, index) {
                            final doctor = state.doctors[index];
                            return DoctorCard(
                              doctor: doctor,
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
                            );
                          },
                        );
                      }
                      return const SizedBox.shrink();
                    },
                  )
                : Center(
                    child: Text('${AppStrings.comingSoon} — ${_type.name}'),
                  ),
          ),
        ],
      ),
    );
  }
}
