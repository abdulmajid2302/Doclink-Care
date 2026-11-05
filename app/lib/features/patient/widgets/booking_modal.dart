import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../../services/patient_api_service.dart';
import '../models/doctor_model.dart';
import '../models/appointment_model.dart';

class BookingModal extends StatefulWidget {
  final DoctorModel doctor;
  final Function(AppointmentModel) onBookingConfirmed;
  final bool initialUrgent;

  const BookingModal({
    super.key,
    required this.doctor,
    required this.onBookingConfirmed,
    this.initialUrgent = false,
  });

  /// Static helper to display either as a bottom sheet or dialog
  static Future<void> show({
    required BuildContext context,
    required DoctorModel doctor,
    required Function(AppointmentModel) onBookingConfirmed,
    bool initialUrgent = false,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => BookingModal(
        doctor: doctor,
        onBookingConfirmed: onBookingConfirmed,
        initialUrgent: initialUrgent,
      ),
    );
  }

  @override
  State<BookingModal> createState() => _BookingModalState();
}

class _BookingModalState extends State<BookingModal> {
  int _step = 0;
  List<Map<String, dynamic>> _slotsData = [];
  bool _loading = false;
  int _selectedDayIndex = 0;
  Map<String, dynamic>? _selectedSlot;
  String _activeSession = 'morning'; // 'morning', 'afternoon', 'evening'
  bool _isSubmitting = false;
  bool _showSuccessModal = false;
  Map<String, dynamic>? _successInfo;
  bool _showErrorModal = false;
  String? _errorMessage;
  late bool _isUrgent;

  bool get _canBookUrgent => widget.doctor.emergencyAvailableNow;

  @override
  void initState() {
    super.initState();
    _isUrgent = widget.initialUrgent && _canBookUrgent;
    _fetchSlots();
  }

  Future<void> _fetchSlots() async {
    setState(() {
      _loading = true;
      _slotsData = [];
      _selectedSlot = null;
    });

    try {
      final slots = await PatientApiService.fetchDoctorSlots(widget.doctor);
      if (mounted) {
        setState(() {
          _slotsData = slots;
          final firstAvail = slots.indexWhere(
            (d) => d['isAvailable'] == true && (d['slots'] as List).isNotEmpty,
          );
          if (firstAvail != -1) {
            _selectedDayIndex = firstAvail;
            _autoSelectSession(slots[firstAvail]);
          }
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  void _autoSelectSession(Map<String, dynamic> dayData) {
    final List slots = (dayData['slots'] as List?) ?? [];
    if (slots.isEmpty) return;

    final hasMorning = slots.any((s) {
      final timeStr = (s['time'] ?? '09:00').toString();
      final h = int.tryParse(timeStr.split(':')[0]) ?? 9;
      return h < 12;
    });

    final hasAfternoon = slots.any((s) {
      final timeStr = (s['time'] ?? '12:00').toString();
      final h = int.tryParse(timeStr.split(':')[0]) ?? 12;
      return h >= 12 && h < 17;
    });

    final hasEvening = slots.any((s) {
      final timeStr = (s['time'] ?? '17:00').toString();
      final h = int.tryParse(timeStr.split(':')[0]) ?? 17;
      return h >= 17;
    });

    if (_activeSession == 'morning' && !hasMorning) {
      if (hasAfternoon) {
        _activeSession = 'afternoon';
      } else if (hasEvening) {
        _activeSession = 'evening';
      }
    } else if (_activeSession == 'afternoon' && !hasAfternoon) {
      if (hasMorning) {
        _activeSession = 'morning';
      } else if (hasEvening) {
        _activeSession = 'evening';
      }
    } else if (_activeSession == 'evening' && !hasEvening) {
      if (hasMorning) {
        _activeSession = 'morning';
      } else if (hasAfternoon) {
        _activeSession = 'afternoon';
      }
    }
  }

  List<Map<String, dynamic>> _getSessionSlots(Map<String, dynamic>? dayData) {
    if (dayData == null) return [];
    final List allSlots = (dayData['slots'] as List?) ?? [];
    return allSlots.map((s) => Map<String, dynamic>.from(s as Map)).where((s) {
      final timeStr = (s['time'] ?? '09:00').toString();
      final h = int.tryParse(timeStr.split(':')[0]) ?? 9;
      if (_activeSession == 'morning') return h < 12;
      if (_activeSession == 'afternoon') return h >= 12 && h < 17;
      return h >= 17;
    }).toList();
  }

  Future<void> _handleConfirm() async {
    if (_selectedSlot == null) return;
    setState(() => _isSubmitting = true);

    final currentDay =
        _slotsData.isNotEmpty && _selectedDayIndex < _slotsData.length
        ? _slotsData[_selectedDayIndex]
        : null;
    final dateStr =
        (currentDay?['date'] ??
                DateTime.now().toIso8601String().substring(0, 10))
            .toString();
    final timeStr =
        (_selectedSlot!['displayTime'] ?? _selectedSlot!['time'] ?? '10:00 AM')
            .toString();
    final clinicName =
        (_selectedSlot!['clinicName'] ?? widget.doctor.clinicName).toString();
    final city = (_selectedSlot!['city'] ?? widget.doctor.city).toString();
    final isUrgentBooking = _canBookUrgent && _isUrgent;

    try {
      final confirmed = await PatientApiService.bookAppointment(
        doctor: widget.doctor,
        date: dateStr,
        timeSlot: timeStr,
        consultationType: isUrgentBooking ? 'Urgent Emergency' : 'In-Person',
        clinicName: clinicName,
        city: city,
        duration: _selectedSlot!['duration'] is int
            ? _selectedSlot!['duration'] as int
            : 15,
        isUrgent: isUrgentBooking,
      );

      if (mounted) {
        setState(() {
          _isSubmitting = false;
          _successInfo = {
            'date': dateStr,
            'time': timeStr,
            'appointment': confirmed,
          };
          _showSuccessModal = true;
        });
      }
    } catch (err) {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
          _errorMessage = err.toString().replaceAll('Exception:', widget.doctor.rating.toStringAsFixed(1)).trim();
          _showErrorModal = true;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final screenHeight = MediaQuery.of(context).size.height;
    final doctorNameOnly = widget.doctor.name
        .replaceAll(
          RegExp(r'^(Dr\.\s*|Dr\s*|Doctor\s*)+', caseSensitive: false),
          widget.doctor.rating.toStringAsFixed(1),
        )
        .trim();
    final currentDay =
        _slotsData.isNotEmpty && _selectedDayIndex < _slotsData.length
        ? _slotsData[_selectedDayIndex]
        : null;
    final fee = widget.doctor.fees;

    return Center(
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 520,
          maxHeight: screenHeight * 0.92,
        ),
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF020617) : Colors.white,
            borderRadius: BorderRadius.circular(32),
            border: Border.all(
              color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.35),
                blurRadius: 40,
                offset: const Offset(0, 15),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(32),
            child: Stack(
              children: [
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // 1. Webapp Top Header with Gradient
                    _buildHeader(isDark, doctorNameOnly),

                    // 2. StepBar (Review Doctor, Pick a Time, Confirm)
                    _buildStepBar(isDark),

                    // 3. Dynamic Step Body
                    Flexible(
                      child: SingleChildScrollView(
                        physics: const BouncingScrollPhysics(),
                        child: AnimatedSwitcher(
                          duration: const Duration(milliseconds: 250),
                          child: _step == 0
                              ? _buildStep0Review(isDark, doctorNameOnly, fee)
                              : _step == 1
                              ? _buildStep1PickTime(isDark, currentDay)
                              : _buildStep2Confirm(
                                  isDark,
                                  doctorNameOnly,
                                  currentDay,
                                  fee,
                                ),
                        ),
                      ),
                    ),

                    // 4. Bottom Action Bar
                    _buildBottomBar(isDark),
                  ],
                ),

                // Success Modal Overlay (Matches BookingModal.jsx Success Modal)
                if (_showSuccessModal)
                  _buildSuccessOverlay(isDark, doctorNameOnly),

                // Error / Conflict Modal Overlay
                if (_showErrorModal) _buildErrorOverlay(isDark),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // --------------------------------------------------------------------------
  // 1. TOP HEADER WITH GRADIENT
  // --------------------------------------------------------------------------
  Widget _buildHeader(bool isDark, String doctorNameOnly) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF38B6FF), Color(0xFF1E88E5), Color(0xFF0F172A)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      padding: const EdgeInsets.fromLTRB(20, 18, 16, 16),
      child: Stack(
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Avatar
              Container(
                width: 50,
                height: 50,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: 0.35),
                    width: 2,
                  ),
                  color: Colors.white.withValues(alpha: 0.15),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.2),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child:
                      (widget.doctor.profileImage != null &&
                          widget.doctor.profileImage!.isNotEmpty)
                      ? CachedNetworkImage(
                          imageUrl: widget.doctor.profileImage!,
                          fit: BoxFit.cover,
                          placeholder: (context, url) => const Center(
                            child: Icon(
                              LucideIcons.user,
                              color: Colors.white,
                              size: 24,
                            ),
                          ),
                          errorWidget: (context, url, error) => const Center(
                            child: Icon(
                              LucideIcons.user,
                              color: Colors.white,
                              size: 24,
                            ),
                          ),
                        )
                      : const Center(
                          child: Icon(
                            LucideIcons.user,
                            color: Colors.white,
                            size: 24,
                          ),
                        ),
                ),
              ),
              const SizedBox(width: 14),

              // Doctor Info
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // Badges
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.18),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: Colors.white.withValues(alpha: 0.25),
                              width: 0.8,
                            ),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                LucideIcons.badgeCheck,
                                color: Colors.white,
                                size: 10,
                              ),
                              SizedBox(width: 3),
                              Text(
                                'VERIFIED',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 8,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.8,
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (_canBookUrgent) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFEF4444),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: Colors.white.withValues(alpha: 0.3),
                                width: 0.8,
                              ),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  LucideIcons.alertCircle,
                                  color: Colors.white,
                                  size: 10,
                                ),
                                SizedBox(width: 3),
                                Text(
                                  'ON EMERGENCY DUTY',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 8,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 0.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                LucideIcons.star,
                                color: Color(0xFFFDE047),
                                size: 10,
                              ),
                              const SizedBox(width: 3),
                              Text(
                                widget.doctor.rating.toStringAsFixed(1),
                                style: const TextStyle(
                                  color: Color(0xFFFDE047),
                                  fontSize: 8.5,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),

                    // Doctor Name
                    Text(
                      'Dr. $doctorNameOnly',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.2,
                      ),
                    ),
                    const SizedBox(height: 2),

                    // Specialty & Experience
                    Text(
                      '${widget.doctor.specialty}${widget.doctor.experience > 0 ? " • ${widget.doctor.experience} Yrs Experience" : ""}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xFFE0F2FE),
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 28), // space for close button
            ],
          ),

          // Close button
          Positioned(
            top: 0,
            right: 0,
            child: InkWell(
              onTap: () => Navigator.of(context).pop(),
              borderRadius: BorderRadius.circular(16),
              child: Container(
                width: 30,
                height: 30,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.18),
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: Icon(LucideIcons.x, color: Colors.white, size: 16),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // --------------------------------------------------------------------------
  // 2. STEPBAR (Review Doctor, Pick a Time, Confirm)
  // --------------------------------------------------------------------------
  Widget _buildStepBar(bool isDark) {
    final steps = [
      {'label': 'Review Doctor', 'icon': LucideIcons.user},
      {'label': 'Pick a Time', 'icon': LucideIcons.clock},
      {'label': 'Confirm', 'icon': LucideIcons.checkCircle},
    ];

    return Container(
      color: isDark ? const Color(0xFF0F172A) : Colors.white,
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
      child: Row(
        children: List.generate(steps.length * 2 - 1, (index) {
          if (index.isOdd) {
            // Connector line
            final stepIndex = index ~/ 2;
            final isDone = stepIndex < _step;
            return Expanded(
              child: Container(
                height: 2,
                margin: const EdgeInsets.only(bottom: 14),
                decoration: BoxDecoration(
                  color: isDone
                      ? const Color(0xFF38B6FF)
                      : (isDark
                            ? const Color(0xFF1E293B)
                            : const Color(0xFFE2E8F0)),
                  borderRadius: BorderRadius.circular(1),
                ),
              ),
            );
          }

          final stepIdx = index ~/ 2;
          final isDone = stepIdx < _step;
          final isActive = stepIdx == _step;
          final stepItem = steps[stepIdx];

          return Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: isDone
                      ? const Color(0xFF38B6FF)
                      : isActive
                      ? (isDark ? const Color(0xFF020617) : Colors.white)
                      : (isDark
                            ? const Color(0xFF1E293B)
                            : const Color(0xFFF1F5F9)),
                  border: Border.all(
                    color: (isDone || isActive)
                        ? const Color(0xFF38B6FF)
                        : (isDark
                              ? const Color(0xFF334155)
                              : const Color(0xFFCBD5E1)),
                    width: 2,
                  ),
                  shape: BoxShape.circle,
                  boxShadow: (isDone || isActive)
                      ? [
                          BoxShadow(
                            color: const Color(
                              0xFF38B6FF,
                            ).withValues(alpha: 0.3),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Icon(
                    isDone
                        ? LucideIcons.checkCircle
                        : stepItem['icon'] as IconData,
                    size: 13,
                    color: isDone
                        ? Colors.white
                        : isActive
                        ? const Color(0xFF38B6FF)
                        : (isDark
                              ? const Color(0xFF64748B)
                              : const Color(0xFF94A3B8)),
                  ),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                (stepItem['label'] as String).toUpperCase(),
                style: TextStyle(
                  fontSize: 8,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.6,
                  color: isActive
                      ? const Color(0xFF38B6FF)
                      : isDone
                      ? (isDark
                            ? const Color(0xFF94A3B8)
                            : const Color(0xFF64748B))
                      : (isDark
                            ? const Color(0xFF475569)
                            : const Color(0xFFCBD5E1)),
                ),
              ),
            ],
          );
        }),
      ),
    );
  }

  // --------------------------------------------------------------------------
  // 3. STEP 0: REVIEW DOCTOR
  // --------------------------------------------------------------------------
  Widget _buildStep0Review(bool isDark, String doctorNameOnly, int fee) {
    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Info banner
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: isDark
                  ? const Color(0xFF172554).withValues(alpha: 0.4)
                  : const Color(0xFFEFF6FF),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: isDark
                    ? const Color(0xFF1E3A8A).withValues(alpha: 0.4)
                    : const Color(0xFFDBEAFE),
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(
                  LucideIcons.info,
                  color: Color(0xFF38B6FF),
                  size: 16,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    "Review the doctor's details below, then proceed to select your preferred clinic, date, and time.",
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: isDark
                          ? const Color(0xFF94A3B8)
                          : const Color(0xFF475569),
                      height: 1.4,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Urgent Booking Toggle (if available)
          if (_canBookUrgent) ...[
            InkWell(
              onTap: () => setState(() => _isUrgent = !_isUrgent),
              borderRadius: BorderRadius.circular(18),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: _isUrgent
                      ? (isDark
                            ? const Color(0xFF450A0A).withValues(alpha: 0.4)
                            : const Color(0xFFFEF2F2))
                      : (isDark
                            ? const Color(0xFF0F172A)
                            : const Color(0xFFF8FAFC)),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: _isUrgent
                        ? const Color(0xFFEF4444)
                        : (isDark
                              ? const Color(0xFF1E293B)
                              : const Color(0xFFE2E8F0)),
                    width: _isUrgent ? 2 : 1,
                  ),
                  boxShadow: _isUrgent
                      ? [
                          BoxShadow(
                            color: const Color(
                              0xFFEF4444,
                            ).withValues(alpha: 0.15),
                            blurRadius: 10,
                            offset: const Offset(0, 3),
                          ),
                        ]
                      : null,
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: _isUrgent
                            ? const Color(0xFFEF4444)
                            : (isDark
                                  ? const Color(
                                      0xFF7F1D1D,
                                    ).withValues(alpha: 0.3)
                                  : const Color(0xFFFEE2E2)),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Center(
                        child: Icon(
                          LucideIcons.alertCircle,
                          size: 18,
                          color: _isUrgent
                              ? Colors.white
                              : const Color(0xFFDC2626),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'URGENT / EMERGENCY BOOKING',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.3,
                              color: _isUrgent
                                  ? const Color(0xFFEF4444)
                                  : (isDark
                                        ? Colors.white
                                        : const Color(0xFF0F172A)),
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            'This doctor is on emergency duty. Mark as urgent to jump to the front of their queue.',
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w600,
                              color: isDark
                                  ? const Color(0xFF94A3B8)
                                  : const Color(0xFF64748B),
                              height: 1.35,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      width: 20,
                      height: 20,
                      margin: const EdgeInsets.only(top: 2),
                      decoration: BoxDecoration(
                        color: _isUrgent
                            ? const Color(0xFFEF4444)
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(
                          color: _isUrgent
                              ? const Color(0xFFEF4444)
                              : (isDark
                                    ? const Color(0xFF475569)
                                    : const Color(0xFFCBD5E1)),
                          width: 2,
                        ),
                      ),
                      child: _isUrgent
                          ? const Center(
                              child: Icon(
                                LucideIcons.check,
                                size: 13,
                                color: Colors.white,
                              ),
                            )
                          : null,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
          ],

          // 2-Column Metrics Cards (Matching BookingModal.jsx)
          // Card 1: Specialization (Full Width)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF0F172A) : const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: isDark
                    ? const Color(0xFF1E293B)
                    : const Color(0xFFE2E8F0),
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: const Color(0xFF38B6FF).withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Center(
                    child: Icon(
                      LucideIcons.stethoscope,
                      color: Color(0xFF38B6FF),
                      size: 20,
                    ),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'SPECIALIZATION',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8,
                          color: Color(0xFF94A3B8),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        widget.doctor.specialty,
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w900,
                          color: isDark
                              ? Colors.white
                              : const Color(0xFF0F172A),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Cards 2 & 3: Consult Fee & Experience
          Row(
            children: [
              // Consult Fee
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF0F172A)
                        : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: isDark
                          ? const Color(0xFF1E293B)
                          : const Color(0xFFE2E8F0),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'CONSULT FEE',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8,
                          color: Color(0xFF94A3B8),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'PKR $fee',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF10B981),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 12),

              // Experience
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: isDark
                        ? const Color(0xFF0F172A)
                        : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: isDark
                          ? const Color(0xFF1E293B)
                          : const Color(0xFFE2E8F0),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'EXPERIENCE',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8,
                          color: Color(0xFF94A3B8),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.baseline,
                        textBaseline: TextBaseline.alphabetic,
                        children: [
                          Text(
                            '${widget.doctor.experience > 0 ? widget.doctor.experience : 1}',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w900,
                              color: isDark
                                  ? Colors.white
                                  : const Color(0xFF0F172A),
                            ),
                          ),
                          const SizedBox(width: 4),
                          Text(
                            'Yrs',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: isDark
                                  ? const Color(0xFF94A3B8)
                                  : const Color(0xFF64748B),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // --------------------------------------------------------------------------
  // 4. STEP 1: PICK A TIME
  // --------------------------------------------------------------------------
  Widget _buildStep1PickTime(bool isDark, Map<String, dynamic>? currentDay) {
    if (_loading) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 60),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const SizedBox(
                width: 32,
                height: 32,
                child: CircularProgressIndicator(
                  strokeWidth: 3,
                  valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF38B6FF)),
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'SYNCHRONIZING...',
                style: TextStyle(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.2,
                  color: Color(0xFF94A3B8),
                ),
              ),
            ],
          ),
        ),
      );
    }

    final sessionSlots = _getSessionSlots(currentDay);
    final allSlotsInDay =
        (currentDay?['slots'] as List?)
            ?.map((s) => Map<String, dynamic>.from(s as Map))
            .toList() ??
        [];

    final morningCount = allSlotsInDay.where((s) {
      if (s['isBooked'] == true) return false;
      final h = int.tryParse(s['time'].toString().split(':')[0]) ?? 0;
      return h < 12;
    }).length;

    final afternoonCount = allSlotsInDay.where((s) {
      if (s['isBooked'] == true) return false;
      final h = int.tryParse(s['time'].toString().split(':')[0]) ?? 0;
      return h >= 12 && h < 17;
    }).length;

    final eveningCount = allSlotsInDay.where((s) {
      if (s['isBooked'] == true) return false;
      final h = int.tryParse(s['time'].toString().split(':')[0]) ?? 0;
      return h >= 17;
    }).length;

    // Group session slots by clinic
    final Map<String, List<Map<String, dynamic>>> slotsByClinic = {};
    for (final slot in sessionSlots) {
      final cName = (slot['clinicName'] ?? widget.doctor.clinicName).toString();
      slotsByClinic.putIfAbsent(cName, () => []).add(slot);
    }

    return Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Select Date Title
          Row(
            children: [
              Container(
                width: 24,
                height: 24,
                decoration: BoxDecoration(
                  color: const Color(0xFF10B981).withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Center(
                  child: Icon(
                    LucideIcons.calendar,
                    size: 12,
                    color: Color(0xFF10B981),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                'SELECT DATE',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.8,
                  color: isDark ? Colors.white : const Color(0xFF0F172A),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Horizontal Date Scroller (Matching BookingModal.jsx)
          SizedBox(
            height: 72,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              itemCount: _slotsData.length,
              separatorBuilder: (context, index) => const SizedBox(width: 8),
              itemBuilder: (ctx, idx) {
                final dayData = _slotsData[idx];
                final isSelected = _selectedDayIndex == idx;
                final totalSlots = dayData['totalSlotsCount'] as int? ?? 0;
                final hasSlots =
                    dayData['isAvailable'] == true && totalSlots > 0;

                DateTime dateObj;
                try {
                  dateObj = DateTime.parse(dayData['date'].toString());
                } catch (_) {
                  dateObj = DateTime.now().add(Duration(days: idx));
                }

                final weekdayNames = [
                  'Mon',
                  'Tue',
                  'Wed',
                  'Thu',
                  'Fri',
                  'Sat',
                  'Sun',
                ];
                final shortWeekday = weekdayNames[dateObj.weekday - 1];

                return InkWell(
                  onTap: hasSlots
                      ? () {
                          setState(() {
                            _selectedDayIndex = idx;
                            _selectedSlot = null;
                            _autoSelectSession(_slotsData[idx]);
                          });
                        }
                      : null,
                  borderRadius: BorderRadius.circular(18),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    width: 54,
                    height: 70,
                    decoration: BoxDecoration(
                      color: isSelected
                          ? const Color(0xFF38B6FF)
                          : hasSlots
                          ? (isDark ? const Color(0xFF0F172A) : Colors.white)
                          : (isDark
                                ? const Color(0xFF0F172A).withValues(alpha: 0.3)
                                : const Color(0xFFF8FAFC)),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                        color: isSelected
                            ? Colors.transparent
                            : hasSlots
                            ? (isDark
                                  ? const Color(0xFF1E293B)
                                  : const Color(0xFFE2E8F0))
                            : (isDark
                                  ? const Color(
                                      0xFF1E293B,
                                    ).withValues(alpha: 0.5)
                                  : const Color(
                                      0xFFE2E8F0,
                                    ).withValues(alpha: 0.5)),
                        width: isSelected ? 2 : 1,
                      ),
                      boxShadow: isSelected
                          ? [
                              BoxShadow(
                                color: const Color(
                                  0xFF38B6FF,
                                ).withValues(alpha: 0.35),
                                blurRadius: 10,
                                offset: const Offset(0, 3),
                              ),
                            ]
                          : null,
                    ),
                    child: Opacity(
                      opacity: hasSlots ? 1.0 : 0.35,
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            shortWeekday.toUpperCase(),
                            style: TextStyle(
                              fontSize: 7.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.6,
                              color: isSelected
                                  ? Colors.white.withValues(alpha: 0.9)
                                  : const Color(0xFF94A3B8),
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${dateObj.day}',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              height: 1.1,
                              color: isSelected
                                  ? Colors.white
                                  : (isDark
                                        ? Colors.white
                                        : const Color(0xFF0F172A)),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 1.5,
                            ),
                            decoration: BoxDecoration(
                              color: isSelected
                                  ? Colors.white.withValues(alpha: 0.2)
                                  : (isDark
                                        ? const Color(0xFF1E293B)
                                        : const Color(0xFFF1F5F9)),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              hasSlots ? '$totalSlots' : '—',
                              style: TextStyle(
                                fontSize: 7,
                                fontWeight: FontWeight.w900,
                                color: isSelected
                                    ? Colors.white
                                    : (isDark
                                          ? const Color(0xFF94A3B8)
                                          : const Color(0xFF64748B)),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 20),

          // Select Time & Session Tabs
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      color: const Color(0xFF38B6FF).withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Center(
                      child: Icon(
                        LucideIcons.clock,
                        size: 12,
                        color: Color(0xFF38B6FF),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    'SELECT TIME',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                      color: isDark ? Colors.white : const Color(0xFF0F172A),
                    ),
                  ),
                ],
              ),

              // Session tabs: Morning, Afternoon, Evening
              Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(
                  color: isDark
                      ? const Color(0xFF0F172A)
                      : const Color(0xFFF1F5F9),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _buildSessionTab(
                      'morning',
                      'Morning',
                      LucideIcons.sun,
                      morningCount,
                      isDark,
                    ),
                    _buildSessionTab(
                      'afternoon',
                      'Afternoon',
                      LucideIcons.sunset,
                      afternoonCount,
                      isDark,
                    ),
                    _buildSessionTab(
                      'evening',
                      'Evening',
                      LucideIcons.moon,
                      eveningCount,
                      isDark,
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // Clinic Grouped Slots (Matching BookingModal.jsx)
          if (slotsByClinic.isNotEmpty) ...[
            for (final entry in slotsByClinic.entries) ...[
              Container(
                margin: const EdgeInsets.only(bottom: 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Clinic Name Header
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: isDark
                            ? const Color(0xFF0F172A).withValues(alpha: 0.6)
                            : const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: isDark
                              ? const Color(0xFF1E293B)
                              : const Color(0xFFE2E8F0),
                        ),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              const Icon(
                                LucideIcons.building2,
                                size: 14,
                                color: Color(0xFF38B6FF),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                entry.key,
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.6,
                                  color: isDark
                                      ? Colors.white
                                      : const Color(0xFF0F172A),
                                ),
                              ),
                            ],
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFF38B6FF),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              (entry.value.first['city'] ?? widget.doctor.city)
                                  .toString()
                                  .toUpperCase(),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 7.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.6,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),

                    // Slots Grid
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: entry.value.length,
                      gridDelegate:
                          const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 3,
                            crossAxisSpacing: 8,
                            mainAxisSpacing: 8,
                            childAspectRatio: 2.1,
                          ),
                      itemBuilder: (ctx, slotIdx) {
                        final slot = entry.value[slotIdx];
                        final isBooked = slot['isBooked'] == true;
                        final isSelected =
                            _selectedSlot != null &&
                            _selectedSlot!['time'] == slot['time'] &&
                            _selectedSlot!['clinicName'] == slot['clinicName'];

                        return InkWell(
                          onTap: isBooked
                              ? null
                              : () => setState(() => _selectedSlot = slot),
                          borderRadius: BorderRadius.circular(14),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 150),
                            decoration: BoxDecoration(
                              color: isSelected
                                  ? const Color(0xFF38B6FF)
                                  : isBooked
                                  ? (isDark
                                        ? const Color(
                                            0xFF0F172A,
                                          ).withValues(alpha: 0.4)
                                        : const Color(0xFFF1F5F9))
                                  : (isDark
                                        ? const Color(0xFF0F172A)
                                        : Colors.white),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: isSelected
                                    ? Colors.transparent
                                    : isBooked
                                    ? (isDark
                                          ? const Color(
                                              0xFF1E293B,
                                            ).withValues(alpha: 0.5)
                                          : const Color(0xFFE2E8F0))
                                    : (isDark
                                          ? const Color(0xFF1E293B)
                                          : const Color(0xFFE2E8F0)),
                                width: isSelected ? 2 : 1,
                              ),
                              boxShadow: isSelected
                                  ? [
                                      BoxShadow(
                                        color: const Color(
                                          0xFF38B6FF,
                                        ).withValues(alpha: 0.35),
                                        blurRadius: 8,
                                        offset: const Offset(0, 2),
                                      ),
                                    ]
                                  : null,
                            ),
                            child: Opacity(
                              opacity: isBooked ? 0.35 : 1.0,
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Text(
                                    (slot['displayTime'] ?? slot['time'] ?? widget.doctor.rating.toStringAsFixed(1))
                                        .toString(),
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w900,
                                      color: isSelected
                                          ? Colors.white
                                          : (isDark
                                                ? Colors.white
                                                : const Color(0xFF0F172A)),
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    isBooked ? 'FULL' : 'OPEN',
                                    style: TextStyle(
                                      fontSize: 7.5,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 0.8,
                                      color: isSelected
                                          ? const Color(0xFFE0F2FE)
                                          : isBooked
                                          ? const Color(0xFF94A3B8)
                                          : const Color(0xFF38B6FF),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ],
                ),
              ),
            ],
          ] else ...[
            // Empty State
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 16),
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF0F172A).withValues(alpha: 0.5)
                    : const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: isDark
                      ? const Color(0xFF1E293B)
                      : const Color(0xFFE2E8F0),
                  style: BorderStyle.solid,
                ),
              ),
              child: Column(
                children: [
                  Icon(
                    LucideIcons.clock,
                    size: 28,
                    color: const Color(0xFF94A3B8).withValues(alpha: 0.5),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'No slots available for this session at any clinic',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.6,
                      color: Color(0xFF94A3B8),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildSessionTab(
    String id,
    String label,
    IconData icon,
    int count,
    bool isDark,
  ) {
    final isActive = _activeSession == id;
    final hasSlots = count > 0;

    return InkWell(
      onTap: hasSlots ? () => setState(() => _activeSession = id) : null,
      borderRadius: BorderRadius.circular(10),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: isActive ? const Color(0xFF38B6FF) : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Opacity(
          opacity: hasSlots ? 1.0 : 0.35,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 11,
                color: isActive
                    ? Colors.white
                    : (isDark
                          ? const Color(0xFF94A3B8)
                          : const Color(0xFF64748B)),
              ),
              const SizedBox(width: 4),
              Text(
                label.toUpperCase(),
                style: TextStyle(
                  fontSize: 7.5,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.5,
                  color: isActive
                      ? Colors.white
                      : (isDark
                            ? const Color(0xFF94A3B8)
                            : const Color(0xFF64748B)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // --------------------------------------------------------------------------
  // 5. STEP 2: CONFIRM
  // --------------------------------------------------------------------------
  Widget _buildStep2Confirm(
    bool isDark,
    String doctorNameOnly,
    Map<String, dynamic>? currentDay,
    int fee,
  ) {
    final dateStr = currentDay?['date'] != null
        ? currentDay!['date'].toString()
        : DateTime.now().toIso8601String().substring(0, 10);
    final timeStr =
        (_selectedSlot?['displayTime'] ?? _selectedSlot?['time'] ?? '—')
            .toString();
    final clinicName =
        (_selectedSlot?['clinicName'] ?? widget.doctor.clinicName).toString();
    final city = (_selectedSlot?['city'] ?? widget.doctor.city).toString();
    final isUrgentBooking = _canBookUrgent && _isUrgent;

    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Emerald Confirmation Banner
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: isDark
                  ? const Color(0xFF064E3B).withValues(alpha: 0.3)
                  : const Color(0xFFECFDF5),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: isDark
                    ? const Color(0xFF065F46).withValues(alpha: 0.5)
                    : const Color(0xFFA7F3D0),
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(
                  LucideIcons.checkCircle,
                  color: Color(0xFF10B981),
                  size: 16,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Appointment details confirmed. Tap "Confirm" to send your booking to Dr. $doctorNameOnly.',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: isDark
                          ? const Color(0xFF6EE7B7)
                          : const Color(0xFF047857),
                      height: 1.4,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Urgent Booking Alert
          if (isUrgentBooking) ...[
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF450A0A).withValues(alpha: 0.3)
                    : const Color(0xFFFEF2F2),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: isDark
                      ? const Color(0xFF7F1D1D).withValues(alpha: 0.5)
                      : const Color(0xFFFECACA),
                ),
              ),
              child: const Row(
                children: [
                  Icon(
                    LucideIcons.alertCircle,
                    color: Color(0xFFEF4444),
                    size: 16,
                  ),
                  SizedBox(width: 10),
                  Text(
                    'Urgent / Emergency booking',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFFEF4444),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
          ],

          // Summary Receipt Table
          Container(
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF0F172A) : Colors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(
                color: isDark
                    ? const Color(0xFF1E293B)
                    : const Color(0xFFE2E8F0),
              ),
            ),
            child: Column(
              children: [
                _buildReceiptRow(
                  'DOCTOR',
                  'Dr. $doctorNameOnly',
                  isDark,
                  showBorder: true,
                ),
                _buildReceiptRow('DATE', dateStr, isDark, showBorder: true),
                _buildReceiptRow('TIME', timeStr, isDark, showBorder: true),
                _buildReceiptRow(
                  'CLINIC',
                  clinicName,
                  isDark,
                  showBorder: true,
                ),
                _buildReceiptRow('CITY', city, isDark, showBorder: true),
                _buildReceiptRow(
                  'CONSULT FEE',
                  'PKR $fee',
                  isDark,
                  isFee: true,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReceiptRow(
    String label,
    String value,
    bool isDark, {
    bool showBorder = false,
    bool isFee = false,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      decoration: showBorder
          ? BoxDecoration(
              border: Border(
                bottom: BorderSide(
                  color: isDark
                      ? const Color(0xFF1E293B)
                      : const Color(0xFFF1F5F9),
                ),
              ),
            )
          : null,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontSize: 9.5,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.8,
              color: Color(0xFF94A3B8),
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: isFee ? 14 : 12.5,
              fontWeight: FontWeight.w900,
              color: isFee
                  ? const Color(0xFF10B981)
                  : (isDark ? Colors.white : const Color(0xFF0F172A)),
            ),
          ),
        ],
      ),
    );
  }

  // --------------------------------------------------------------------------
  // 6. BOTTOM ACTION BAR
  // --------------------------------------------------------------------------
  Widget _buildBottomBar(bool isDark) {
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        border: Border(
          top: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
          ),
        ),
      ),
      child: Row(
        children: [
          // Cancel / Back button
          Expanded(
            flex: 1,
            child: InkWell(
              onTap: () {
                if (_step == 0) {
                  Navigator.of(context).pop();
                } else {
                  setState(() => _step -= 1);
                }
              },
              borderRadius: BorderRadius.circular(16),
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 13),
                alignment: Alignment.center,
                child: Text(
                  _step == 0 ? 'CANCEL' : 'BACK',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: isDark
                        ? const Color(0xFF94A3B8)
                        : const Color(0xFF64748B),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),

          // Primary Gradient Action Button
          Expanded(
            flex: 2,
            child: InkWell(
              onTap: _isSubmitting || (_step == 1 && _selectedSlot == null)
                  ? null
                  : () {
                      if (_step == 2) {
                        _handleConfirm();
                      } else {
                        setState(() => _step += 1);
                      }
                    },
              borderRadius: BorderRadius.circular(16),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                padding: const EdgeInsets.symmetric(vertical: 14),
                decoration: BoxDecoration(
                  gradient:
                      (_step == 1 && _selectedSlot == null) || _isSubmitting
                      ? null
                      : const LinearGradient(
                          colors: [Color(0xFF38B6FF), Color(0xFF0F172A)],
                          begin: Alignment.centerLeft,
                          end: Alignment.centerRight,
                        ),
                  color: (_step == 1 && _selectedSlot == null) || _isSubmitting
                      ? (isDark
                            ? const Color(0xFF1E293B)
                            : const Color(0xFFE2E8F0))
                      : null,
                  borderRadius: BorderRadius.circular(16),
                  boxShadow:
                      (_step == 1 && _selectedSlot == null) || _isSubmitting
                      ? null
                      : [
                          BoxShadow(
                            color: const Color(
                              0xFF38B6FF,
                            ).withValues(alpha: 0.3),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          ),
                        ],
                ),
                child: Center(
                  child: _isSubmitting
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation<Color>(
                              Colors.white,
                            ),
                          ),
                        )
                      : Text(
                          _step == 0
                              ? 'CHOOSE TIME'
                              : _step == 1
                              ? 'REVIEW DETAILS'
                              : 'CONFIRM',
                          style: TextStyle(
                            color: (_step == 1 && _selectedSlot == null)
                                ? const Color(0xFF94A3B8)
                                : Colors.white,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.8,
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

  // --------------------------------------------------------------------------
  // 7. SUCCESS MODAL OVERLAY (Matches BookingModal.jsx Success Modal)
  // --------------------------------------------------------------------------
  Widget _buildSuccessOverlay(bool isDark, String doctorNameOnly) {
    return Positioned.fill(
      child: Container(
        color: (isDark ? const Color(0xFF020617) : Colors.white).withValues(
          alpha: 0.96,
        ),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            // Pulsing Green Circle with Checkmark
            Stack(
              alignment: Alignment.center,
              children: [
                Container(
                  width: 90,
                  height: 90,
                  decoration: BoxDecoration(
                    color: const Color(0xFF10B981).withValues(alpha: 0.12),
                    shape: BoxShape.circle,
                  ),
                ),
                Container(
                  width: 72,
                  height: 72,
                  decoration: const BoxDecoration(
                    color: Color(0xFF10B981),
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: Icon(
                      LucideIcons.checkCircle,
                      color: Colors.white,
                      size: 36,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 18),

            // Title
            Text(
              'REQUEST SENT!',
              style: TextStyle(
                fontSize: 22,
                fontStyle: FontStyle.italic,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.5,
                color: isDark ? Colors.white : const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 4),

            const Text(
              "AWAITING DOCTOR'S REVIEW",
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.2,
                color: Color(0xFF38B6FF),
              ),
            ),
            const SizedBox(height: 20),

            // Session Card
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF0F172A)
                    : const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                  color: isDark
                      ? const Color(0xFF1E293B)
                      : const Color(0xFFE2E8F0),
                ),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'SESSION',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8,
                          color: Color(0xFF94A3B8),
                        ),
                      ),
                      Text(
                        '${_successInfo?['date'] ?? widget.doctor.rating.toStringAsFixed(1)} at ${_successInfo?['time'] ?? widget.doctor.rating.toStringAsFixed(1)}',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w900,
                          color: isDark
                              ? Colors.white
                              : const Color(0xFF0F172A),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'CONSULTANT',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8,
                          color: Color(0xFF94A3B8),
                        ),
                      ),
                      Text(
                        'Dr. $doctorNameOnly',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w900,
                          color: Color(0xFF38B6FF),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Container(
                    height: 1,
                    color: isDark
                        ? const Color(0xFF1E293B)
                        : const Color(0xFFE2E8F0),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 26,
                        height: 26,
                        decoration: BoxDecoration(
                          color: const Color(
                            0xFF10B981,
                          ).withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Center(
                          child: Icon(
                            LucideIcons.building2,
                            size: 14,
                            color: Color(0xFF10B981),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'Your professional receipt will be allocated to your Dashboard for download once the doctor reviews and accepts this booking.',
                          style: TextStyle(
                            fontSize: 9.5,
                            fontStyle: FontStyle.italic,
                            fontWeight: FontWeight.w600,
                            color: isDark
                                ? const Color(0xFF94A3B8)
                                : const Color(0xFF64748B),
                            height: 1.35,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 22),

            // DONE button
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: () {
                  final app = _successInfo?['appointment'];
                  Navigator.of(context).pop();
                  if (app is AppointmentModel) {
                    widget.onBookingConfirmed(app);
                  }
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: isDark
                      ? Colors.white
                      : const Color(0xFF0F172A),
                  foregroundColor: isDark
                      ? const Color(0xFF0F172A)
                      : Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  elevation: 4,
                ),
                child: const Text(
                  'DONE',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // --------------------------------------------------------------------------
  // 8. ERROR OVERLAY (Matching BookingModal.jsx Error Modal)
  // --------------------------------------------------------------------------
  Widget _buildErrorOverlay(bool isDark) {
    return Positioned.fill(
      child: Container(
        color: (isDark ? const Color(0xFF020617) : Colors.white).withValues(
          alpha: 0.96,
        ),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: const Color(0xFFEF4444).withValues(alpha: 0.12),
                shape: BoxShape.circle,
              ),
              child: const Center(
                child: Icon(LucideIcons.x, color: Color(0xFFEF4444), size: 30),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'BOOKING ISSUE',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w900,
                letterSpacing: 0.5,
                color: isDark ? Colors.white : const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'ACTION REQUIRED',
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.2,
                color: Color(0xFFEF4444),
              ),
            ),
            const SizedBox(height: 16),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFEF4444).withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: const Color(0xFFEF4444).withValues(alpha: 0.2),
                ),
              ),
              child: Text(
                _errorMessage ??
                    'This time slot is unavailable. Please choose another time.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: isDark
                      ? const Color(0xFFFCA5A5)
                      : const Color(0xFFB91C1C),
                  height: 1.4,
                ),
              ),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: () => setState(() => _showErrorModal = false),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFFEF4444),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                child: const Text(
                  'TRY ANOTHER SLOT',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
