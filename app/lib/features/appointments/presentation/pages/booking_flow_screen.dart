import 'package:flutter/material.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:intl/intl.dart';
import 'package:table_calendar/table_calendar.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../service_locator.dart';
import '../../../doctors/data/models/doctor_model.dart';
import '../../../doctors/data/repositories/doctors_repository_impl.dart';

/// Multi-step appointment booking flow matching doclink.life.
class BookingFlowScreen extends StatefulWidget {
  const BookingFlowScreen({super.key, required this.doctor});

  final DoctorModel doctor;

  @override
  State<BookingFlowScreen> createState() => _BookingFlowScreenState();
}

class _BookingFlowScreenState extends State<BookingFlowScreen> {
  int _step = 0;
  List<DoctorDayModel> _days = [];
  DoctorDayModel? _selectedDay;
  DoctorSlotModel? _selectedSlot;
  bool _loading = true;
  bool _submitting = false;
  String _appointmentType = AppStrings.inPerson;

  @override
  void initState() {
    super.initState();
    _loadDays();
  }

  Future<void> _loadDays() async {
    final result =
        await getIt<DoctorsRepository>().getDoctorSlotDays(widget.doctor.id);
    if (!mounted) return;
    result.fold(
      (failure) {
        setState(() => _loading = false);
        Fluttertoast.showToast(msg: failure.message);
      },
      (days) => setState(() {
        _days = days.where((d) => d.isAvailable).toList();
        _loading = false;
      }),
    );
  }

  Future<void> _confirmBooking() async {
    if (_selectedSlot == null) return;
    setState(() => _submitting = true);
    try {
      await getIt<DioClient>().post(
        ApiConfig.appointmentsBook,
        data: {
          'doctorId': widget.doctor.id,
          'preferredDate': _selectedSlot!.date,
          'preferredTime': _selectedSlot!.time,
          'clinicName': _selectedSlot!.clinicName,
          'city': _selectedSlot!.city ?? widget.doctor.city,
        },
      );
      if (!mounted) return;
      setState(() {
        _step = 5;
        _submitting = false;
      });
    } catch (_) {
      Fluttertoast.showToast(msg: AppStrings.genericError);
      if (mounted) setState(() => _submitting = false);
    }
  }

  DateTime? _parseDay(String date) => DateTime.tryParse(date);

  bool _isDayAvailable(DateTime day) {
    final key = DateFormat('yyyy-MM-dd').format(day);
    return _days.any((d) => d.date == key && d.isAvailable);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.booking)),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : Padding(
              padding: const EdgeInsets.all(AppDimensions.lg),
              child: _buildStep(),
            ),
    );
  }

  Widget _buildStep() {
    switch (_step) {
      case 0:
        return _doctorStep();
      case 1:
        return _dateStep();
      case 2:
        return _timeStep();
      case 3:
        return _confirmStep();
      case 4:
        return _paymentStep();
      default:
        return _successStep();
    }
  }

  Widget _doctorStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(widget.doctor.name, style: Theme.of(context).textTheme.displayMedium),
        Text(widget.doctor.specialization),
        Text(widget.doctor.displayLocation),
        Text('${AppStrings.consultationFee}: Rs ${widget.doctor.consultationFee.toStringAsFixed(0)}'),
        const Spacer(),
        _nextButton(() => setState(() => _step = 1), AppStrings.selectDate),
      ],
    );
  }

  Widget _dateStep() {
    return Column(
      children: [
        Text(AppStrings.selectDate, style: Theme.of(context).textTheme.displaySmall),
        const SizedBox(height: AppDimensions.lg),
        TableCalendar<void>(
          firstDay: DateTime.now(),
          lastDay: DateTime.now().add(const Duration(days: 60)),
          focusedDay: _selectedDay != null
              ? _parseDay(_selectedDay!.date) ?? DateTime.now()
              : DateTime.now(),
          enabledDayPredicate: _isDayAvailable,
          calendarStyle: CalendarStyle(
            todayDecoration: BoxDecoration(
              color: AppColors.docLinkBlue.withValues(alpha: 0.2),
              shape: BoxShape.circle,
            ),
            selectedDecoration: const BoxDecoration(
              color: AppColors.docLinkBlue,
              shape: BoxShape.circle,
            ),
            disabledDecoration: BoxDecoration(
              color: AppColors.disabledGray.withValues(alpha: 0.3),
              shape: BoxShape.circle,
            ),
          ),
          selectedDayPredicate: (day) =>
              _selectedDay != null &&
              _selectedDay!.date == DateFormat('yyyy-MM-dd').format(day),
          onDaySelected: (selectedDay, _) {
            final key = DateFormat('yyyy-MM-dd').format(selectedDay);
            final day = _days.firstWhere((d) => d.date == key);
            setState(() {
              _selectedDay = day;
              _selectedSlot = null;
              _step = 2;
            });
          },
        ),
      ],
    );
  }

  Widget _timeStep() {
    final slots = _selectedDay?.slots.where((s) => !s.isBooked).toList() ?? [];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(AppStrings.selectTimeSlot, style: Theme.of(context).textTheme.displaySmall),
        const SizedBox(height: AppDimensions.lg),
        Expanded(
          child: slots.isEmpty
              ? Center(child: Text(AppStrings.noSlotsAvailable))
              : GridView.builder(
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 3,
                    mainAxisSpacing: 8,
                    crossAxisSpacing: 8,
                    childAspectRatio: 2.2,
                  ),
                  itemCount: slots.length,
                  itemBuilder: (context, index) {
                    final slot = slots[index];
                    final selected = _selectedSlot == slot;
                    return ChoiceChip(
                      label: Text(slot.displayTime),
                      selected: selected,
                      onSelected: (_) => setState(() => _selectedSlot = slot),
                      selectedColor: AppColors.docLinkBlue,
                      labelStyle: TextStyle(
                        color: selected ? AppColors.white : AppColors.textPrimary,
                      ),
                    );
                  },
                ),
        ),
        _nextButton(
          _selectedSlot == null ? null : () => setState(() => _step = 3),
          AppStrings.confirmDetails,
        ),
      ],
    );
  }

  Widget _confirmStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(AppStrings.confirmDetails, style: Theme.of(context).textTheme.displaySmall),
        const SizedBox(height: AppDimensions.lg),
        _detailRow(AppStrings.doctors, widget.doctor.name),
        _detailRow(AppStrings.dateLabel, _selectedSlot?.date ?? ''),
        _detailRow(AppStrings.timeLabel, _selectedSlot?.displayTime ?? ''),
        _detailRow(AppStrings.consultationFee, 'Rs ${_selectedSlot?.consultationFee.toStringAsFixed(0) ?? '0'}'),
        DropdownButtonFormField<String>(
          value: _appointmentType,
          decoration: InputDecoration(labelText: AppStrings.appointmentType),
          items: [AppStrings.inPerson, AppStrings.online]
              .map((v) => DropdownMenuItem(value: v, child: Text(v)))
              .toList(),
          onChanged: (v) => setState(() => _appointmentType = v ?? AppStrings.inPerson),
        ),
        const Spacer(),
        Row(
          children: [
            TextButton(onPressed: () => setState(() => _step = 2), child: Text(AppStrings.edit)),
            const Spacer(),
            Expanded(
              child: ElevatedButton(
                onPressed: () => setState(() => _step = 4),
                child: Text(AppStrings.confirmBooking),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _paymentStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(AppStrings.proceedToPayment, style: Theme.of(context).textTheme.displaySmall),
        const SizedBox(height: AppDimensions.lg),
        Text(AppStrings.noPaymentRequired, style: Theme.of(context).textTheme.bodyLarge),
        const Spacer(),
        _nextButton(_submitting ? null : _confirmBooking, AppStrings.confirmBooking),
      ],
    );
  }

  Widget _successStep() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const Icon(Icons.check_circle, color: AppColors.successGreen, size: 88),
        const SizedBox(height: AppDimensions.lg),
        Text(AppStrings.appointmentConfirmed, style: Theme.of(context).textTheme.displayMedium),
        const SizedBox(height: AppDimensions.sm),
        Text('${widget.doctor.name} • ${_selectedSlot?.displayTime ?? ''}'),
        const SizedBox(height: AppDimensions.xl),
        ElevatedButton(
          onPressed: () => Navigator.of(context).popUntil((route) => route.isFirst),
          child: Text(AppStrings.viewAppointment),
        ),
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(AppStrings.bookAnother),
        ),
      ],
    );
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppDimensions.sm),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [Text(label), Text(value, style: const TextStyle(fontWeight: FontWeight.w600))],
      ),
    );
  }

  Widget _nextButton(VoidCallback? onPressed, String label) {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton(
        onPressed: onPressed,
        child: _submitting
            ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
            : Text(label),
      ),
    );
  }
}
