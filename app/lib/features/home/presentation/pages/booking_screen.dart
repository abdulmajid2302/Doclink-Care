import 'package:flutter/material.dart';
import 'package:fluttertoast/fluttertoast.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/utils/api_response_parser.dart';
import '../../../../service_locator.dart';
import '../../../doctors/data/models/doctor_model.dart';
import '../../../doctors/data/repositories/doctors_repository_impl.dart';

/// Appointment booking flow with slot selection.
class BookingScreen extends StatefulWidget {
  const BookingScreen({super.key, required this.doctor});

  final DoctorModel doctor;

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  List<DoctorSlotModel> _slots = [];
  DoctorSlotModel? _selectedSlot;
  bool _loading = true;
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    _loadSlots();
  }

  Future<void> _loadSlots() async {
    final result = await getIt<DoctorsRepository>().getDoctorSlots(widget.doctor.id);
    if (!mounted) {
      return;
    }
    result.fold(
      (failure) {
        setState(() => _loading = false);
        Fluttertoast.showToast(msg: failure.message);
      },
      (slots) => setState(() {
        _slots = slots;
        _loading = false;
      }),
    );
  }

  Future<void> _book() async {
    if (_selectedSlot == null) {
      return;
    }
    setState(() => _submitting = true);
    try {
      final response = await getIt<DioClient>().post(
        ApiConfig.appointmentsBook,
        data: {
          'doctorId': widget.doctor.id,
          'preferredDate': _selectedSlot!.date,
          'preferredTime': _selectedSlot!.time,
          'clinicName': _selectedSlot!.clinicName,
        },
      );
      if (response is Map<String, dynamic>) {
        ApiResponseParser.parseData(response);
      }
      if (!mounted) {
        return;
      }
      Fluttertoast.showToast(
        msg: AppStrings.appointmentBooked,
        backgroundColor: AppColors.successGreen,
        textColor: AppColors.white,
      );
      Navigator.of(context).pop();
    } catch (error) {
      Fluttertoast.showToast(msg: AppStrings.genericError);
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.booking)),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Padding(
              padding: const EdgeInsets.all(AppDimensions.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(widget.doctor.name, style: Theme.of(context).textTheme.displaySmall),
                  Text(AppStrings.selectTimeSlot, style: Theme.of(context).textTheme.bodyLarge),
                  const SizedBox(height: AppDimensions.lg),
                  if (_slots.isEmpty)
                    Text(AppStrings.noSlotsAvailable)
                  else
                    Expanded(
                      child: ListView.builder(
                        itemCount: _slots.length,
                        itemBuilder: (context, index) {
                          final slot = _slots[index];
                          final selected = _selectedSlot == slot;
                          return ListTile(
                            selected: selected,
                            title: Text('${slot.date} • ${slot.displayTime}'),
                            subtitle: Text(slot.clinicName),
                            onTap: () => setState(() => _selectedSlot = slot),
                          );
                        },
                      ),
                    ),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _selectedSlot == null || _submitting ? null : _book,
                      child: _submitting
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : Text(AppStrings.bookAppointment),
                    ),
                  ),
                ],
              ),
            ),
    );
  }
}
