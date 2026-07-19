import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/utils/doctor_filter.dart';
import '../../../../core/utils/location_helper.dart';
import '../../../../shared/widgets/doctor_card.dart';
import '../../../../shared/widgets/error_retry_view.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../doctors/presentation/bloc/doctors_bloc.dart';
import '../../../doctors/presentation/pages/doctor_detail_screen.dart';

/// Location-based doctor discovery (client-side distance filtering).
class NearMeScreen extends StatefulWidget {
  const NearMeScreen({super.key});

  @override
  State<NearMeScreen> createState() => _NearMeScreenState();
}

class _NearMeScreenState extends State<NearMeScreen> {
  double _radiusKm = 5;
  bool _locating = true;
  String? _locationError;
  DoctorFilter? _filter;

  @override
  void initState() {
    super.initState();
    _initLocation();
  }

  Future<void> _initLocation() async {
    final position = await LocationHelper.getCurrentPosition();
    if (!mounted) return;
    if (position == null) {
      setState(() {
        _locating = false;
        _locationError = AppStrings.locationPermissionDenied;
      });
      return;
    }
    setState(() {
      _filter = DoctorFilter(
        maxDistanceKm: _radiusKm,
        userLatitude: position.latitude,
        userLongitude: position.longitude,
      );
      _locating = false;
    });
    context.read<DoctorsBloc>().add(LoadDoctorsEvent(filter: _filter));
  }

  void _reload() {
    context.read<DoctorsBloc>().add(LoadDoctorsEvent(filter: _filter?.copyWith(maxDistanceKm: _radiusKm)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.doctorsNearMe)),
      body: Column(
        children: [
          Container(
            width: double.infinity,
            margin: const EdgeInsets.all(16),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFFDBEAFE),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(AppStrings.doctorsNearMe, style: Theme.of(context).textTheme.displaySmall),
                Text(AppStrings.doctorsNearMeSubtitle),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: DropdownButtonFormField<double>(
              value: _radiusKm,
              decoration: InputDecoration(labelText: AppStrings.radiusFilter),
              items: const [
                DropdownMenuItem(value: 1, child: Text('1 km')),
                DropdownMenuItem(value: 5, child: Text('5 km')),
                DropdownMenuItem(value: 10, child: Text('10 km')),
                DropdownMenuItem(value: 50, child: Text('50 km')),
              ],
              onChanged: (value) {
                if (value == null) return;
                setState(() => _radiusKm = value);
                _reload();
              },
            ),
          ),
          Expanded(
            child: _locating
                ? const Center(child: CircularProgressIndicator())
                : _locationError != null
                    ? ErrorRetryView(message: _locationError!, onRetry: _initLocation)
                    : BlocBuilder<DoctorsBloc, DoctorsState>(
                        builder: (context, state) {
                          if (state is DoctorsLoading) {
                            return const Center(child: CircularProgressIndicator());
                          }
                          if (state is DoctorsError) {
                            return ErrorRetryView(message: state.message, onRetry: _reload);
                          }
                          if (state is DoctorsLoaded) {
                            final filter = _filter!;
                            return RefreshIndicator(
                              onRefresh: () async => _reload(),
                              child: ListView.separated(
                                padding: const EdgeInsets.all(16),
                                itemCount: state.doctors.length,
                                separatorBuilder: (_, __) => const SizedBox(height: 12),
                                itemBuilder: (context, index) {
                                  final doctor = state.doctors[index];
                                  final distance = filter.distanceKmFor(doctor);
                                  return DoctorCard(
                                    doctor: doctor,
                                    distanceLabel: distance == null
                                        ? null
                                        : LocationHelper.formatDistanceKm(distance),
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
