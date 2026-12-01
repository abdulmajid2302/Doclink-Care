import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/theme/web_type.dart';
import '../../../shared/widgets/doctor_avatar.dart';
import '../data/patient_repository.dart';
import '../models/appointment_model.dart';
import '../models/doctor_model.dart';
import '../../../core/l10n/app_lang.dart';

/// Booking an appointment.
///
/// Mirrors `BookingModal.jsx`: a centred window with a blue gradient doctor
/// header and three steps — review the doctor (with the urgent option when the
/// doctor is on emergency duty), pick a date / session / clinic slot from the
/// doctor's real availability, then review and confirm. The result is shown
/// in the web's "Request Sent!", "Booking Issue" or "Schedule Conflict!"
/// dialogs. All rules (3 active bookings, past times, taken slots) are the
/// backend's, and its messages are shown as they are.
/// Sizes are the web's Tailwind values at 1rem = 13.6px.
class BookingModal extends ConsumerStatefulWidget {
  final DoctorModel doctor;
  final Function(AppointmentModel) onBookingConfirmed;
  final bool initialUrgent;

  /// Preselect this day (`YYYY-MM-DD`) and time (`HH:mm`) if still free.
  final String? initialDate;
  final String? initialTime;

  const BookingModal({
    super.key,
    required this.doctor,
    required this.onBookingConfirmed,
    this.initialUrgent = false,
    this.initialDate,
    this.initialTime,
  });

  /// Opens the window as the web does: centred over `bg-[#0f172a]/60`.
  static Future<void> show({
    required BuildContext context,
    required DoctorModel doctor,
    required Function(AppointmentModel) onBookingConfirmed,
    bool initialUrgent = false,
    String? initialDate,
    String? initialTime,
  }) {
    return showDialog<void>(
      context: context,
      barrierColor: const Color(0x990F172A),
      builder: (_) => BookingModal(
        doctor: doctor,
        onBookingConfirmed: onBookingConfirmed,
        initialUrgent: initialUrgent,
        initialDate: initialDate,
        initialTime: initialTime,
      ),
    );
  }

  @override
  ConsumerState<BookingModal> createState() => _BookingModalState();
}

class _BookingModalState extends ConsumerState<BookingModal> {
  static const Color _blue = AppColors.primary;
  static const Color _emerald500 = Color(0xFF10B981);
  static const Color _red500 = Color(0xFFEF4444);

  int _step = 0;
  final _notes = TextEditingController();
  List<Map<String, dynamic>> _days = const [];
  bool _loadingSlots = true;
  ApiException? _slotsError;
  int _dayIndex = 0;
  String _session = 'morning';
  Map<String, dynamic>? _slot;
  late bool _urgent;
  bool _submitting = false;

  DoctorModel get _doctor => widget.doctor;
  bool get _canBookUrgent => _doctor.emergencyAvailableNow;

  @override
  void initState() {
    super.initState();
    _urgent = widget.initialUrgent && _canBookUrgent;
    _loadSlots();
  }

  // ------------------------------------------------------------- slots

  static int _hour(Map<String, dynamic> slot) =>
      int.tryParse((slot['time']?.toString() ?? '').split(':').first) ?? 0;

  static List<Map<String, dynamic>> _slotsOf(Map<String, dynamic>? day) {
    final raw = day?['slots'];
    if (raw is! List) return const [];
    return [for (final s in raw) if (s is Map) Map<String, dynamic>.from(s)];
  }

  static bool _inSession(Map<String, dynamic> slot, String session) {
    final h = _hour(slot);
    return switch (session) {
      'morning' => h < 12,
      'afternoon' => h >= 12 && h < 17,
      _ => h >= 17,
    };
  }

  /// The web's rule: open on the first session of the day that has slots.
  String _firstSession(Map<String, dynamic>? day, {String? keep}) {
    final slots = _slotsOf(day);
    if (slots.isEmpty) return keep ?? 'morning';
    const order = ['morning', 'afternoon', 'evening'];
    if (keep != null && slots.any((s) => _inSession(s, keep))) return keep;
    for (final s in order) {
      if (slots.any((slot) => _inSession(slot, s))) return s;
    }
    return keep ?? 'morning';
  }

  Future<void> _loadSlots() async {
    setState(() {
      _loadingSlots = true;
      _slotsError = null;
      _slot = null;
    });
    try {
      final days = await ref.read(patientRepositoryProvider).fetchDoctorSlots(_doctor.id);
      if (!mounted) return;
      final first = days.indexWhere((d) => d['isAvailable'] == true && _slotsOf(d).isNotEmpty);
      setState(() {
        _days = days;
        _dayIndex = first == -1 ? 0 : first;
        _session = _firstSession(days.isEmpty ? null : days[_dayIndex]);
        // Opened from a time chip on a doctor card: select it and go straight
        // to "check and confirm", if that time is still free.
        final wantDate = widget.initialDate;
        final wantTime = widget.initialTime;
        if (wantDate != null && wantTime != null) {
          final di = days.indexWhere((d) => d['date']?.toString() == wantDate);
          if (di != -1) {
            final match = _slotsOf(days[di])
                .where((sl) => sl['time']?.toString() == wantTime && sl['isBooked'] != true)
                .firstOrNull;
            if (match != null) {
              _dayIndex = di;
              _session = match['session']?.toString() ?? _session;
              _slot = match;
              _step = 1;
            }
          }
        }
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _slotsError = e);
    } finally {
      if (mounted) setState(() => _loadingSlots = false);
    }
  }

  Map<String, dynamic>? get _currentDay =>
      _days.isEmpty || _dayIndex >= _days.length ? null : _days[_dayIndex];

  // ----------------------------------------------------------- confirm

  Future<void> _confirm() async {
    final slot = _slot;
    final day = _currentDay;
    if (slot == null || day == null) {
      _toast('Please select an appointment time'.tr);
      return;
    }
    setState(() => _submitting = true);
    final date = day['date']?.toString() ?? '';
    final time = (slot['displayTime'] ?? slot['time'])?.toString() ?? '';
    try {
      final appointment = await ref.read(patientRepositoryProvider).bookAppointment(
            doctor: _doctor,
            date: date,
            time: time,
            clinicName: slot['clinicName']?.toString(),
            city: slot['city']?.toString(),
            duration: slot['duration'] is num ? (slot['duration'] as num).toInt() : null,
            isUrgent: _canBookUrgent && _urgent,
            notes: _notes.text,
          );
      if (!mounted) return;
      widget.onBookingConfirmed(appointment);
      await _showSuccess(date, time);
      if (mounted) Navigator.of(context).pop();
    } on ApiException catch (e) {
      if (!mounted) return;
      final conflictDoctor = e.data['conflictDoctor']?.toString();
      if (conflictDoctor != null && conflictDoctor.isNotEmpty) {
        await _showConflict(conflictDoctor, date, time);
      } else {
        await _showError(e.message);
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _toast(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message, style: const TextStyle(fontWeight: FontWeight.w700)),
          backgroundColor: _red500,
          behavior: SnackBarBehavior.floating,
        ),
      );
  }

  static const _monthsShort = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  static const _monthsLong = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  static const _weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /// The slot dates are calendar days (`YYYY-MM-DD`), never shifted by time zone.
  static DateTime? _date(Object? value) {
    final raw = value?.toString() ?? '';
    final d = DateTime.tryParse(raw.length >= 10 ? raw.substring(0, 10) : raw);
    return d == null ? null : DateTime(d.year, d.month, d.day);
  }

  // -------------------------------------------------------------- build

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);

    return Dialog(
      backgroundColor: Colors.transparent,
      elevation: 0,
      insetPadding: const EdgeInsets.all(6.8), // p-2
      child: ConstrainedBox(
        // `max-w-lg max-h-[92vh]`
        constraints: BoxConstraints(maxWidth: 435.2, maxHeight: size.height * 0.92),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(34), // rounded-[2.5rem]
            border: Border.all(color: AppColors.slate100),
            boxShadow: AppColors.shadowModal,
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _buildHeader(),
              Flexible(
                child: SingleChildScrollView(
                  child: _step == 0
                      ? Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (_canBookUrgent)
                              Padding(
                                padding: const EdgeInsets.fromLTRB(20.4, 16, 20.4, 0),
                                child: _buildUrgentToggle(),
                              ),
                            _buildPickTime(),
                          ],
                        )
                      : _buildConfirm(),
                ),
              ),
              _buildFooter(),
            ],
          ),
        ),
      ),
    );
  }

  /// `bg-gradient-to-br from-[#38b6ff] via-[#1e88e5] to-[#0f172a] px-6 pt-5 pb-4`.
  Widget _buildHeader() {
    final experience = _doctor.experience > 0 ? '{n} Yrs Experience'.trf({'n': _doctor.experience}) : '';

    return Container(
      padding: const EdgeInsets.fromLTRB(20.4, 17, 20.4, 13.6),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF38B6FF), Color(0xFF1E88E5), Color(0xFF0F172A)],
        ),
      ),
      child: Row(
        children: [
          // `w-12 h-12 rounded-2xl bg-white/20 border-2 border-white/30 shadow-xl`
          Container(
            width: 40.8,
            height: 40.8,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(13.6),
              border: Border.all(color: Colors.white.withValues(alpha: 0.3), width: 2),
              boxShadow: AppColors.shadowElevated,
            ),
            child: DoctorPhoto(
              doctor: _doctor,
              width: 128,
              placeholderIconSize: 20,
              placeholderColor: Colors.white70,
            ),
          ),
          const SizedBox(width: 10.2),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 6.8,
                  runSpacing: 3.4,
                  children: [
                    _headerPill(
                      icon: LucideIcons.badgeCheck,
                      label: 'VERIFIED'.tr,
                      color: Colors.white.withValues(alpha: 0.9),
                      background: Colors.white.withValues(alpha: 0.15),
                    ),
                    if (_canBookUrgent)
                      _headerPill(
                        icon: LucideIcons.alertCircle,
                        label: 'ON EMERGENCY DUTY'.tr,
                        color: const Color(0xFFFEE2E2),
                        background: _red500.withValues(alpha: 0.8),
                      ),
                    if (_doctor.rating > 0)
                      _headerPill(
                        icon: Icons.star_rounded,
                        label: _doctor.rating.toStringAsFixed(1),
                        color: const Color(0xFFFDE047),
                        background: Colors.white.withValues(alpha: 0.1),
                      ),
                  ],
                ),
                const SizedBox(height: 1.7),
                Text(
                  _doctor.displayName.tr,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: WebType.heading(size: 13.6, height: 1.25, color: Colors.white),
                ),
                Text(
                  [_doctor.specialty.tr, experience].where((s) => s.isNotEmpty).join(' • '),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFFDBEAFE), // blue-100
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 6.8),
          // Close — `w-8 h-8 rounded-full bg-white/15`
          Material(
            color: Colors.white.withValues(alpha: 0.15),
            shape: const CircleBorder(),
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: () => Navigator.of(context).pop(),
              child: const SizedBox(
                width: 27.2,
                height: 27.2,
                child: Icon(LucideIcons.x, size: 13.6, color: Colors.white),
              ),
            ),
          ),
        ],
      ),
    );
  }

  static Widget _headerPill({
    required IconData icon,
    required String label,
    required Color color,
    required Color background,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 1.7),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 8.5, color: color),
          const SizedBox(width: 3.4),
          Text(
            label.tr,
            style: TextStyle(
              fontSize: 8,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.8,
              color: color,
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------- step 0: review doctor

  Widget _buildUrgentToggle() {
    return Material(
      color: _urgent ? const Color(0xFFFEF2F2) : AppColors.slate50,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(13.6),
        side: BorderSide(
          color: _urgent ? const Color(0xFFF87171) : AppColors.slate100,
          width: 2,
        ),
      ),
      child: InkWell(
        customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
        onTap: () => setState(() => _urgent = !_urgent),
        child: Padding(
          padding: const EdgeInsets.all(13.6),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: _urgent ? _red500 : const Color(0xFFFEE2E2),
                  borderRadius: BorderRadius.circular(10.2),
                ),
                child: Icon(
                  LucideIcons.alertCircle,
                  size: 17,
                  color: _urgent ? Colors.white : const Color(0xFFDC2626),
                ),
              ),
              const SizedBox(width: 10.2),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'URGENT / EMERGENCY BOOKING'.tr,
                      style: TextStyle(
                        fontSize: 11.9,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.2975,
                        color: _urgent ? const Color(0xFFB91C1C) : AppColors.slate900,
                      ),
                    ),
                    const SizedBox(height: 3.4),
                    Text(
                      'This doctor is on emergency duty. Mark as urgent to jump to the front of their queue.'.tr,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        height: 1.625,
                        color: AppColors.slate500,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10.2),
              Container(
                width: 17,
                height: 17,
                margin: const EdgeInsets.only(top: 3.4),
                decoration: BoxDecoration(
                  color: _urgent ? _red500 : Colors.transparent,
                  borderRadius: BorderRadius.circular(5.1),
                  border: Border.all(
                    color: _urgent ? _red500 : AppColors.slate300,
                    width: 2,
                  ),
                ),
                child: _urgent
                    ? const Icon(LucideIcons.check, size: 11.9, color: Colors.white)
                    : null,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPickTime() {
    if (_loadingSlots) {
      return Padding(
        padding: EdgeInsets.symmetric(vertical: 68), // py-20
        child: Column(
          children: [
            SizedBox(
              width: 27.2,
              height: 27.2,
              child: CircularProgressIndicator(strokeWidth: 3, color: _blue),
            ),
            SizedBox(height: 13.6),
            Text(
              'SYNCHRONIZING...'.tr,
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.9,
                color: AppColors.slate400,
              ),
            ),
          ],
        ),
      );
    }

    final error = _slotsError;
    if (error != null) {
      // No made-up timetable: say what went wrong and offer a retry.
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 47.6, horizontal: 20.4),
        child: Column(
          children: [
            const Icon(LucideIcons.alertTriangle, size: 27.2, color: Color(0xFFDC2626)),
            const SizedBox(height: 10.2),
            Text(
              'Could not load availability. Please try again.'.tr,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 11.9,
                fontWeight: FontWeight.w700,
                color: AppColors.slate600,
              ),
            ),
            const SizedBox(height: 3.4),
            Text(
              error.message,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 10.2, color: AppColors.slate400),
            ),
            const SizedBox(height: 13.6),
            ElevatedButton.icon(
              onPressed: _loadSlots,
              icon: const Icon(LucideIcons.refreshCw, size: 13.6),
              label: Text('Try Again'.tr, style: TextStyle(fontWeight: FontWeight.w900)),
              style: ElevatedButton.styleFrom(backgroundColor: _blue, foregroundColor: Colors.white),
            ),
          ],
        ),
      );
    }

    final day = _currentDay;
    final allSlots = _slotsOf(day);
    final sessionSlots = allSlots.where((s) => _inSession(s, _session)).toList();
    final byClinic = <String, List<Map<String, dynamic>>>{};
    for (final s in sessionSlots) {
      byClinic.putIfAbsent(s['clinicName']?.toString() ?? '', () => []).add(s);
    }

    return Padding(
      padding: const EdgeInsets.all(13.6), // p-4
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _stepHeading(
            icon: LucideIcons.calendar,
            iconColor: _emerald500,
            background: const Color(0xFFECFDF5),
            label: 'Select Date'.tr,
            small: true,
          ),
          const SizedBox(height: 10.2),
          // Day strip — `w-[54px] h-[70px] rounded-2xl border-2`
          SizedBox(
            height: 70 + 10.2,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.only(bottom: 10.2, left: 3.4, right: 3.4),
              itemCount: _days.length,
              separatorBuilder: (_, _) => const SizedBox(width: 6.8),
              itemBuilder: (context, i) => _buildDayChip(i),
            ),
          ),
          const SizedBox(height: 17),
          _stepHeading(
            icon: LucideIcons.clock,
            iconColor: _blue,
            background: const Color(0xFFEFF6FF),
            label: 'Select Time'.tr,
          ),
          const SizedBox(height: 10.2),
          // Session switch — `bg-slate-50/50 p-1 rounded-xl gap-1`
          Container(
            padding: const EdgeInsets.all(3.4),
            decoration: BoxDecoration(
              color: const Color(0x80F8FAFC),
              borderRadius: BorderRadius.circular(10.2),
            ),
            child: Row(
              children: [
                for (final (id, icon, label) in const [
                  ('morning', LucideIcons.sun, 'Morning'),
                  ('afternoon', LucideIcons.sunset, 'Afternoon'),
                  ('evening', LucideIcons.moon, 'Evening'),
                ]) ...[
                  if (id != 'morning') const SizedBox(width: 3.4),
                  Expanded(
                    child: _buildSessionTab(
                      id,
                      icon,
                      label,
                      allSlots.where((s) => s['isBooked'] != true && _inSession(s, id)).length,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 13.6),
          if (byClinic.isEmpty)
            // `py-20 bg-slate-50 rounded-[2.5rem] border-2 border-dashed`
            Container(
              padding: const EdgeInsets.symmetric(vertical: 47.6, horizontal: 20.4),
              decoration: BoxDecoration(
                color: AppColors.slate50,
                borderRadius: BorderRadius.circular(34),
                border: Border.all(color: AppColors.slate200, width: 2),
              ),
              child: Column(
                children: [
                  Container(
                    width: 40.8,
                    height: 40.8,
                    decoration: const BoxDecoration(
                      color: AppColors.slate100,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(LucideIcons.clock, size: 20.4, color: AppColors.slate300),
                  ),
                  const SizedBox(height: 10.2),
                  Text(
                    'NO SLOTS AVAILABLE FOR THIS SESSION AT ANY CLINIC'.tr,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.0,
                      height: 1.625,
                      color: AppColors.slate400,
                    ),
                  ),
                ],
              ),
            )
          else
            for (final entry in byClinic.entries) ...[
              _buildClinicHeader(entry.key, entry.value.first['city']?.toString()),
              const SizedBox(height: 10.2),
              GridView.count(
                crossAxisCount: 3,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 6.8,
                crossAxisSpacing: 6.8,
                childAspectRatio: 1.9,
                children: [for (final s in entry.value) _buildSlot(s)],
              ),
              const SizedBox(height: 20.4), // space-y-6
            ],
        ],
      ),
    );
  }

  static Widget _stepHeading({
    required IconData icon,
    required Color iconColor,
    required Color background,
    required String label,
    bool small = false,
  }) {
    return Row(
      children: [
        Container(
          width: small ? 20.4 : 23.8,
          height: small ? 20.4 : 23.8,
          decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(6.8)),
          child: Icon(icon, size: small ? 10.2 : 11.9, color: iconColor),
        ),
        SizedBox(width: small ? 6.8 : 8.5),
        Text(
          label.tr.toUpperCase(),
          style: TextStyle(
            fontSize: small ? 10 : 10.2,
            fontWeight: FontWeight.w900,
            letterSpacing: small ? 1.0 : 0.51,
            color: AppColors.slate800,
          ),
        ),
      ],
    );
  }

  Widget _buildDayChip(int index) {
    final day = _days[index];
    final date = _date(day['date']);
    final total = day['totalSlotsCount'] is num ? (day['totalSlotsCount'] as num).toInt() : 0;
    final hasSlots = day['isAvailable'] == true && total > 0;
    final selected = index == _dayIndex;

    final chip = AnimatedScale(
      scale: selected ? 1.05 : 1,
      duration: const Duration(milliseconds: 200),
      child: Container(
        width: 54,
        height: 70,
        decoration: BoxDecoration(
          color: selected ? _blue : Colors.white,
          borderRadius: BorderRadius.circular(13.6),
          border: Border.all(
            color: selected ? Colors.transparent : AppColors.slate100,
            width: 2,
          ),
          boxShadow: selected ? AppColors.shadowMedium : null,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              date == null ? '' : _weekdays[date.weekday - 1].toUpperCase(),
              style: TextStyle(
                fontSize: 7,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.7,
                color: selected ? const Color(0xFFDBEAFE) : AppColors.slate400,
              ),
            ),
            const SizedBox(height: 1.7),
            Text(
              date == null ? '' : '${date.day}',
              style: TextStyle(
                fontSize: 13.6,
                fontWeight: FontWeight.w900,
                height: 1,
                color: selected ? Colors.white : AppColors.slate600,
              ),
            ),
            const SizedBox(height: 3.4),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 5.1, vertical: 1.7),
              decoration: BoxDecoration(
                color: selected ? Colors.white.withValues(alpha: 0.2) : AppColors.slate50,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                hasSlots ? '{n} SLOTS'.trf({'n': total}) : '—',
                style: TextStyle(
                  fontSize: 7,
                  fontWeight: FontWeight.w900,
                  letterSpacing: -0.35,
                  color: selected ? Colors.white : AppColors.slate500,
                ),
              ),
            ),
          ],
        ),
      ),
    );

    return Opacity(
      opacity: hasSlots ? 1 : 0.2,
      child: GestureDetector(
        onTap: hasSlots
            ? () => setState(() {
                  _dayIndex = index;
                  _slot = null;
                  _session = _firstSession(day, keep: _session);
                })
            : null,
        child: chip,
      ),
    );
  }

  /// `px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest`.
  Widget _buildSessionTab(String id, IconData icon, String label, int count) {
    final active = _session == id;
    final enabled = count > 0;
    final color = active ? Colors.white : (enabled ? AppColors.slate500 : AppColors.slate300);

    return Opacity(
      opacity: active || enabled ? 1 : 0.2,
      child: Material(
        color: active ? _blue : Colors.transparent,
        borderRadius: BorderRadius.circular(6.8),
        elevation: active ? 3 : 0,
        child: InkWell(
          borderRadius: BorderRadius.circular(6.8),
          onTap: enabled ? () => setState(() => _session = id) : null,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 6.8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(icon, size: 10.2, color: color),
                const SizedBox(width: 5.1),
                Flexible(
                  child: Text(
                    label.tr.toUpperCase(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 8,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                      color: color,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// `bg-slate-50 p-2.5 rounded-2xl border`: clinic name + city pill.
  static Widget _buildClinicHeader(String clinic, String? city) {
    return Container(
      padding: const EdgeInsets.all(8.5),
      decoration: BoxDecoration(
        color: AppColors.slate50,
        borderRadius: BorderRadius.circular(13.6),
        border: Border.all(color: AppColors.slate100),
      ),
      child: Row(
        children: [
          const Icon(LucideIcons.building2, size: 11.9, color: _blue),
          const SizedBox(width: 6.8),
          Expanded(
            child: Text(
              (clinic.isEmpty ? 'Clinic' : clinic).toUpperCase(),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.0,
                color: AppColors.slate800,
              ),
            ),
          ),
          const SizedBox(width: 6.8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 1.7),
            decoration: BoxDecoration(color: _blue, borderRadius: BorderRadius.circular(999)),
            child: Text(
              (city == null || city.isEmpty ? 'Location' : city).toUpperCase(),
              style: const TextStyle(
                fontSize: 8,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.8,
                color: Colors.white,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// `py-3 px-2 rounded-2xl border-2`: time + "Open"/"Full".
  Widget _buildSlot(Map<String, dynamic> slot) {
    final available = slot['isBooked'] != true;
    final selected = _slot != null &&
        _slot!['time'] == slot['time'] &&
        _slot!['clinicName'] == slot['clinicName'];
    final time = (slot['displayTime'] ?? slot['time'])?.toString() ?? '';

    return Opacity(
      opacity: available ? 1 : 0.3,
      child: AnimatedScale(
        scale: selected ? 1.05 : 1,
        duration: const Duration(milliseconds: 200),
        child: Material(
          color: !available ? AppColors.slate50 : (selected ? _blue : Colors.white),
          elevation: selected ? 6 : (available ? 1 : 0),
          shadowColor: selected ? _blue.withValues(alpha: 0.4) : Colors.black12,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(13.6),
            side: BorderSide(
              color: selected ? Colors.transparent : AppColors.slate100,
              width: 2,
            ),
          ),
          child: InkWell(
            customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
            onTap: available ? () => setState(() => _slot = slot) : null,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    time.tr,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w900,
                      height: 1,
                      color: selected
                          ? Colors.white
                          : (available ? AppColors.slate900 : AppColors.slate400),
                    ),
                  ),
                ),
                const SizedBox(height: 3.4),
                Text(
                  available ? '' : 'BOOKED'.tr,
                  style: TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: selected
                        ? const Color(0xFFDBEAFE)
                        : (available ? _blue : AppColors.slate400),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // ------------------------------------------------------ step 2: confirm

  Widget _buildConfirm() {
    final date = _date(_currentDay?['date']);
    final rows = <(String, String)>[
      ('Doctor', _doctor.displayName),
      ('Date'.tr, date == null ? '—' : '${_monthsLong[date.month - 1].tr} ${date.day}, ${date.year}'),
      ('Time'.tr, (_slot?['displayTime'] ?? _slot?['time'])?.toString() ?? '—'),
      ('Clinic', _slot?['clinicName']?.toString().isNotEmpty == true
          ? _slot!['clinicName'].toString()
          : 'Medical Center'),
      ('City', _slot?['city']?.toString().isNotEmpty == true ? _slot!['city'].toString() : '—'),
      ('Consult Fee'.tr, 'PKR {amount}'.trf({'amount': _doctor.fees})),
    ];

    return Padding(
      padding: const EdgeInsets.all(20.4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _notice(
            icon: LucideIcons.checkCircle,
            color: _emerald500,
            textColor: const Color(0xFF047857),
            background: const Color(0xFFECFDF5),
            border: const Color(0xFFD1FAE5),
            text:
                'Almost done. Check the details, then tap "Confirm booking". Dr. {name} will confirm your request.'.trf({'name': _doctor.baseName}),
          ),
          if (_canBookUrgent && _urgent) ...[
            const SizedBox(height: 17),
            _notice(
              icon: LucideIcons.alertCircle,
              color: _red500,
              textColor: const Color(0xFFB91C1C),
              background: const Color(0xFFFEF2F2),
              border: const Color(0xFFFEE2E2),
              text: 'Urgent / Emergency booking'.tr,
            ),
          ],
          const SizedBox(height: 17),
          // `rounded-3xl border border-slate-100 divide-y divide-slate-50 shadow-sm`
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20.4),
              border: Border.all(color: AppColors.slate100),
              boxShadow: AppColors.shadowSoft,
            ),
            child: Column(
              children: [
                for (var i = 0; i < rows.length; i++)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 11.9),
                    decoration: BoxDecoration(
                      border: i == 0
                          ? null
                          : const Border(top: BorderSide(color: AppColors.slate50)),
                    ),
                    child: Row(
                      children: [
                        Text(
                          rows[i].$1.tr.toUpperCase(),
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.0,
                            color: AppColors.slate400,
                          ),
                        ),
                        const SizedBox(width: 10.2),
                        Expanded(
                          child: Text(
                            rows[i].$2.tr,
                            textAlign: TextAlign.right,
                            style: const TextStyle(
                              fontSize: 11.9,
                              fontWeight: FontWeight.w900,
                              color: AppColors.slate900,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
          Align(
            alignment: Alignment.centerRight,
            child: TextButton.icon(
              key: const Key('booking-change-time'),
              onPressed: () => setState(() => _step = 0),
              icon: const Icon(LucideIcons.calendarClock, size: 14),
              label: Text('Change date or time'.tr, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
            ),
          ),
          const SizedBox(height: 6),
          Text('Reason for visit (optional)'.tr,
              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: AppColors.slate700)),
          const SizedBox(height: 6),
          TextField(
            key: const Key('booking-notes'),
            controller: _notes,
            maxLines: 3,
            maxLength: 500,
            textCapitalization: TextCapitalization.sentences,
            decoration: InputDecoration(
              hintText: 'e.g. Fever and cough for 3 days'.tr,
              hintStyle: const TextStyle(fontSize: 13, color: AppColors.slate400),
              filled: true,
              fillColor: AppColors.slate50,
              contentPadding: const EdgeInsets.all(14),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
            ),
          ),
          Text('Only your doctor sees this.'.tr, style: TextStyle(fontSize: 11, color: AppColors.slate400)),
        ],
      ),
    );
  }

  static Widget _notice({
    required IconData icon,
    required Color color,
    required Color textColor,
    required Color background,
    required Color border,
    required String text,
  }) {
    return Container(
      padding: const EdgeInsets.all(13.6),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(20.4),
        border: Border.all(color: border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 1.7),
            child: Icon(icon, size: 13.6, color: color),
          ),
          const SizedBox(width: 10.2),
          Expanded(
            child: Text(
              text.tr,
              style: TextStyle(
                fontSize: 10.2,
                fontWeight: FontWeight.w600,
                height: 1.625,
                color: textColor,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------- footer

  /// `p-6 border-t gap-3`: Cancel/Back + the gradient next button.
  Widget _buildFooter() {
    final nextLabel = _submitting
        ? 'BOOKING...'
        : _step == 0
            ? (_slot == null ? 'PICK A TIME'.tr : 'NEXT'.tr)
            : 'CONFIRM BOOKING';
    final nextEnabled = !_submitting && _slot != null;

    return Container(
      padding: const EdgeInsets.all(20.4),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: AppColors.slate100)),
      ),
      child: Row(
        children: [
          Expanded(
            child: TextButton(
              onPressed: _submitting
                  ? null
                  : () {
                      if (_step == 0) {
                        Navigator.of(context).pop();
                      } else {
                        setState(() => _step--);
                      }
                    },
              style: TextButton.styleFrom(
                padding: const EdgeInsets.symmetric(vertical: 10.2),
                foregroundColor: AppColors.slate400,
              ),
              child: Text(
                (_step == 0 ? 'CANCEL' : 'BACK').tr,
                style: const TextStyle(
                  fontSize: 10.2,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.02,
                ),
              ),
            ),
          ),
          const SizedBox(width: 10.2),
          // `flex-[2] py-3.5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] rounded-2xl`
          Expanded(
            flex: 2,
            child: Opacity(
              opacity: nextEnabled ? 1 : 0.4,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: const LinearGradient(colors: [Color(0xFF38B6FF), Color(0xFF0F172A)]),
                  borderRadius: BorderRadius.circular(13.6),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x333B82F6),
                      blurRadius: 25,
                      offset: Offset(0, 20),
                      spreadRadius: -5,
                    ),
                  ],
                ),
                child: Material(
                  type: MaterialType.transparency,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(13.6),
                    onTap: nextEnabled
                        ? () {
                            if (_step == 1) {
                              _confirm();
                            } else {
                              setState(() => _step = 1);
                            }
                          }
                        : null,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 11.9),
                      child: Text(
                        nextLabel.tr,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ---------------------------------------------------------- dialogs

  /// "Request Sent!" — `max-w-sm rounded-[3rem] p-8`.
  Future<void> _showSuccess(String date, String time) {
    final d = _date(date);
    final session = d == null ? time : '${_monthsShort[d.month - 1]} ${d.day} at $time';

    return showDialog<void>(
      context: context,
      barrierDismissible: false,
      barrierColor: const Color(0x990F172A),
      builder: (ctx) => _resultDialog(
        children: [
          Container(
            width: 81.6,
            height: 81.6,
            decoration: const BoxDecoration(color: Color(0xFFECFDF5), shape: BoxShape.circle),
            child: const Icon(LucideIcons.checkCircle, size: 40.8, color: _emerald500),
          ),
          const SizedBox(height: 20.4),
          Text(
            'REQUEST SENT!'.tr,
            textAlign: TextAlign.center,
            style: WebType.heading(size: 20.4, letterSpacing: -0.51, color: AppColors.slate900)
                .copyWith(fontStyle: FontStyle.italic),
          ),
          const SizedBox(height: 6.8),
          const Text(
            "AWAITING DOCTOR'S REVIEW",
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.0,
              color: _blue,
            ),
          ),
          const SizedBox(height: 20.4),
          Container(
            padding: const EdgeInsets.all(20.4),
            decoration: BoxDecoration(
              color: AppColors.slate50,
              borderRadius: BorderRadius.circular(27.2),
              border: Border.all(color: AppColors.slate100),
            ),
            child: Column(
              children: [
                _resultRow('Session', session.toUpperCase(), AppColors.slate800),
                const SizedBox(height: 10.2),
                _resultRow('Consultant', _doctor.displayName.toUpperCase(), _blue),
                const Divider(height: 27.2, color: AppColors.slate100),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 23.8,
                      height: 23.8,
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(6.8),
                      ),
                      child: const Icon(LucideIcons.building2, size: 11.9, color: _emerald500),
                    ),
                    const SizedBox(width: 10.2),
                    Expanded(
                      child: Text(
                        'Your professional receipt will be allocated to your Dashboard for download once the doctor reviews and accepts this booking.'.tr,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w600,
                          fontStyle: FontStyle.italic,
                          height: 1.625,
                          color: AppColors.slate500,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 20.4),
          _dialogButton('Done', AppColors.slate900, () => Navigator.of(ctx).pop()),
        ],
      ),
    );
  }

  /// "Booking Issue — Action Required" with the backend's message.
  Future<void> _showError(String message) {
    return showDialog<void>(
      context: context,
      barrierColor: const Color(0xB30F172A),
      builder: (ctx) => _resultDialog(
        children: [
          Container(
            width: 68,
            height: 68,
            decoration: const BoxDecoration(color: Color(0xFFFEF2F2), shape: BoxShape.circle),
            child: const Icon(LucideIcons.x, size: 34, color: _red500),
          ),
          const SizedBox(height: 20.4),
          Text(
            'BOOKING ISSUE'.tr,
            textAlign: TextAlign.center,
            style: WebType.heading(size: 17, letterSpacing: -0.425, color: AppColors.slate900),
          ),
          const SizedBox(height: 6.8),
          Text(
            'ACTION REQUIRED'.tr,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.8,
              color: Color(0xFFF87171),
            ),
          ),
          const SizedBox(height: 20.4),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(17),
            decoration: BoxDecoration(
              color: const Color(0x80FEF2F2),
              borderRadius: BorderRadius.circular(13.6),
              border: Border.all(color: const Color(0xFFFEF2F2)),
            ),
            child: Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 10.2,
                fontWeight: FontWeight.w600,
                height: 1.625,
                color: AppColors.slate700,
              ),
            ),
          ),
          const SizedBox(height: 20.4),
          _dialogButton('Try Another Slot', _red500, () {
            Navigator.of(ctx).pop();
            // Back to the times, with a fresh availability list.
            setState(() => _step = 0);
            _loadSlots();
          }),
        ],
      ),
    );
  }

  /// "Schedule Conflict!" — the patient already has a booking at that time.
  Future<void> _showConflict(String doctorName, String date, String time) {
    final d = _date(date);
    return showDialog<void>(
      context: context,
      barrierColor: Colors.white.withValues(alpha: 0.05),
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: const EdgeInsets.all(13.6),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 380.8),
          child: Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(34),
              border: Border.all(color: const Color(0xFFFEE2E2)),
              boxShadow: AppColors.shadowModal,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  padding: const EdgeInsets.all(27.2),
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [_red500, Color(0xFFDC2626)],
                    ),
                  ),
                  child: Column(
                    children: [
                      Container(
                        width: 68,
                        height: 68,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(20.4),
                          border: Border.all(color: Colors.white.withValues(alpha: 0.3), width: 2),
                        ),
                        child: const Icon(LucideIcons.alertCircle, size: 34, color: Colors.white),
                      ),
                      const SizedBox(height: 13.6),
                      Text(
                        'Schedule Conflict!'.tr,
                        textAlign: TextAlign.center,
                        style: WebType.heading(size: 20.4, height: 1.25, color: Colors.white),
                      ),
                      const SizedBox(height: 6.8),
                      Text(
                        'APPOINTMENT ALREADY FIXED'.tr,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 2.2,
                          color: Color(0xFFFEE2E2),
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(27.2),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'You already have an appointment scheduled for this time. Please pick a different slot or doctor.'.tr,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 10.2,
                          fontWeight: FontWeight.w700,
                          height: 1.625,
                          color: AppColors.slate500,
                        ),
                      ),
                      const SizedBox(height: 17),
                      _conflictTile(LucideIcons.user, 'Fixed With', doctorName),
                      const SizedBox(height: 10.2),
                      Row(
                        children: [
                          Expanded(
                            child: _conflictTile(
                              LucideIcons.calendar,
                              'Date'.tr,
                              d == null ? 'Selected Day' : '${d.day}/${d.month}/${d.year}',
                            ),
                          ),
                          const SizedBox(width: 10.2),
                          Expanded(child: _conflictTile(LucideIcons.clock, 'Time'.tr, time)),
                        ],
                      ),
                      const SizedBox(height: 20.4),
                      _dialogButton('I Understand', AppColors.slate900, () => Navigator.of(ctx).pop()),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  static Widget _conflictTile(IconData icon, String label, String value) {
    return Container(
      padding: const EdgeInsets.all(11.9),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13.6),
        border: Border.all(color: AppColors.slate100),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Row(
        children: [
          Icon(icon, size: 13.6, color: _emerald500),
          const SizedBox(width: 10.2),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label.tr.toUpperCase(),
                  style: const TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.9,
                    color: AppColors.slate400,
                  ),
                ),
                Text(
                  value,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                    color: AppColors.slate900,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  static Widget _resultDialog({required List<Widget> children}) {
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.all(13.6),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 326.4), // max-w-sm
        child: Container(
          padding: const EdgeInsets.all(27.2),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(40.8), // rounded-[3rem]
            border: Border.all(color: AppColors.slate100),
            boxShadow: AppColors.shadowModal,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: children,
          ),
        ),
      ),
    );
  }

  static Widget _resultRow(String label, String value, Color valueColor) {
    const style = TextStyle(fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 0.9);
    return Row(
      children: [
        Text(label.tr.toUpperCase(), style: style.copyWith(color: AppColors.slate400)),
        const SizedBox(width: 10.2),
        Expanded(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: style.copyWith(color: valueColor),
          ),
        ),
      ],
    );
  }

  /// `w-full py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest`.
  static Widget _dialogButton(String label, Color color, VoidCallback onTap) {
    return SizedBox(
      width: double.infinity,
      child: Material(
        color: color,
        borderRadius: BorderRadius.circular(13.6),
        elevation: 6,
        shadowColor: color.withValues(alpha: 0.3),
        child: InkWell(
          borderRadius: BorderRadius.circular(13.6),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 13.6),
            child: Text(
              label.tr.toUpperCase(),
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.0,
                color: Colors.white,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
