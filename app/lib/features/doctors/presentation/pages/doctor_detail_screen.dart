import 'package:flutter/material.dart';

import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../service_locator.dart';
import '../../data/models/doctor_model.dart';
import '../../data/repositories/doctors_repository_impl.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';

/// Doctor profile screen with booking entry point.
class DoctorDetailScreen extends StatefulWidget {
  const DoctorDetailScreen({super.key, required this.doctorId});

  final String doctorId;

  @override
  State<DoctorDetailScreen> createState() => _DoctorDetailScreenState();
}

class _DoctorDetailScreenState extends State<DoctorDetailScreen> {
  DoctorModel? _doctor;
  String? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadDoctor();
  }

  Future<void> _loadDoctor() async {
    final result = await getIt<DoctorsRepository>().getDoctorById(widget.doctorId);
    if (!mounted) {
      return;
    }
    result.fold(
      (failure) => setState(() {
        _error = failure.message;
        _loading = false;
      }),
      (doctor) => setState(() {
        _doctor = doctor;
        _loading = false;
      }),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.doctors)),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : Padding(
                  padding: const EdgeInsets.all(AppDimensions.lg),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(_doctor!.name, style: Theme.of(context).textTheme.displayMedium),
                      Text(_doctor!.specialization, style: Theme.of(context).textTheme.bodyLarge),
                      const SizedBox(height: AppDimensions.sm),
                      Text(
                        '${AppStrings.consultationFee}: ${_doctor!.consultationFee.toStringAsFixed(0)}',
                      ),
                      Text('${AppStrings.experienceYears}: ${_doctor!.experienceYears ?? 0}${AppStrings.yearsExperienceSuffix}'),
                      const Spacer(),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: () {
                            Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => BookingFlowScreen(doctor: _doctor!),
                              ),
                            );
                          },
                          child: Text(AppStrings.bookConsultation),
                        ),
                      ),
                    ],
                  ),
                ),
    );
  }
}
