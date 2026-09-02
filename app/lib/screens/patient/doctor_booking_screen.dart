import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_client.dart';
import '../../core/api/api_exception.dart';
import '../../core/theme/app_theme.dart';
import '../../models/doctor.dart';
import '../../models/slot_day.dart';
import '../../services/patient_api.dart';
import '../../widgets/common_widgets.dart';

class DoctorBookingScreen extends StatefulWidget {
  const DoctorBookingScreen({super.key, required this.doctor});

  final DoctorSummary doctor;

  @override
  State<DoctorBookingScreen> createState() => _DoctorBookingScreenState();
}

class _DoctorBookingScreenState extends State<DoctorBookingScreen> {
  late final PatientApi _api;
  List<SlotDay> _days = [];
  SlotDay? _selectedDay;
  TimeSlot? _selectedSlot;
  bool _loading = true;
  bool _booking = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _api = PatientApi(context.read<ApiClient>());
    _loadSlots();
  }

  Future<void> _loadSlots() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final days = await _api.getDoctorSlots(widget.doctor.id);
      setState(() {
        _days = days.where((d) => d.isAvailable && d.slots.any((s) => !s.isBooked)).toList();
        _selectedDay = _days.isNotEmpty ? _days.first : null;
        _selectedSlot = null;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _book() async {
    final day = _selectedDay;
    final slot = _selectedSlot;
    if (day == null || slot == null) {
      setState(() => _error = 'Please select a date and time slot.');
      return;
    }

    setState(() {
      _booking = true;
      _error = null;
    });

    try {
      await _api.bookAppointment(
        doctorId: widget.doctor.id,
        doctorName: widget.doctor.name,
        specialization: widget.doctor.specialization,
        consultationFee: slot.consultationFee ?? widget.doctor.consultationFee,
        preferredDate: day.date,
        preferredTime: slot.time,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Appointment booked successfully')),
      );
      context.go('/patient/appointments');
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _booking = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final doc = widget.doctor;
    final availableSlots = _selectedDay?.slots.where((s) => !s.isBooked).toList() ?? [];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Book appointment'),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => context.pop()),
      ),
      body: _loading
          ? const LoadingView(message: 'Loading available slots...')
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(doc.name, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                        const SizedBox(height: 4),
                        Text(doc.specialization, style: const TextStyle(color: AppColors.textMuted)),
                        const SizedBox(height: 8),
                        Text('Fee: Rs. ${doc.consultationFee}', style: const TextStyle(fontWeight: FontWeight.w600)),
                      ],
                    ),
                  ),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  ErrorBanner(message: _error!, onRetry: _loadSlots),
                ],
                const SizedBox(height: 16),
                Text('Select date', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                if (_days.isEmpty)
                  const Text('No available slots in the next 2 weeks.', style: TextStyle(color: AppColors.textMuted))
                else
                  SizedBox(
                    height: 52,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: _days.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (context, index) {
                        final day = _days[index];
                        final selected = _selectedDay?.date == day.date;
                        return ChoiceChip(
                          label: Text('${day.day.substring(0, 3)}\n${day.date.substring(5)}'),
                          selected: selected,
                          onSelected: (_) => setState(() {
                            _selectedDay = day;
                            _selectedSlot = null;
                          }),
                        );
                      },
                    ),
                  ),
                const SizedBox(height: 16),
                Text('Select time', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                if (availableSlots.isEmpty)
                  const Text('No open slots for this day.', style: TextStyle(color: AppColors.textMuted))
                else
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: availableSlots.map((slot) {
                      final selected = _selectedSlot?.time == slot.time;
                      return FilterChip(
                        label: Text(slot.displayTime),
                        selected: selected,
                        onSelected: (_) => setState(() => _selectedSlot = slot),
                      );
                    }).toList(),
                  ),
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: (_booking || _selectedSlot == null) ? null : _book,
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  child: _booking
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Text('Confirm booking', style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ],
            ),
    );
  }
}
