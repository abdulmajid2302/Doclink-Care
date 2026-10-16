import 'dart:async';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import 'widgets/doctor_bottom_nav_bar.dart';

class DoctorClinicsScreen extends StatefulWidget {
  const DoctorClinicsScreen({super.key});

  @override
  State<DoctorClinicsScreen> createState() => _DoctorClinicsScreenState();
}

class _DoctorClinicsScreenState extends State<DoctorClinicsScreen> {
  final TextEditingController _searchController = TextEditingController();

  final List<Map<String, dynamic>> _clinics = [
    {
      'id': 'cln-1',
      'clinicName': 'Ahmad Heart & Vascular Center',
      'city': 'Hyderabad',
      'address': 'Suite 402, Doctors Plaza, Saddar Cantt, Hyderabad',
      'consultationFee': 2500,
      'visitDuration': 15,
      'days': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      'startTime': '05:00 PM',
      'endTime': '09:00 PM',
      'isActive': true,
    },
    {
      'id': 'cln-2',
      'clinicName': 'National Institute of Cardiovascular Clinic',
      'city': 'Karachi',
      'address': 'Rafiqui HJ Shaheed Road, Karachi Cantt',
      'consultationFee': 3000,
      'visitDuration': 20,
      'days': ['Sat', 'Sun'],
      'startTime': '10:00 AM',
      'endTime': '02:00 PM',
      'isActive': true,
    },
    {
      'id': 'cln-3',
      'clinicName': 'Latifabad Medicare Polyclinic',
      'city': 'Hyderabad',
      'address': 'Unit 7, Main Auto Bhan Road, Latifabad, Hyderabad',
      'consultationFee': 2000,
      'visitDuration': 10,
      'days': ['Mon', 'Wed', 'Sat'],
      'startTime': '02:00 PM',
      'endTime': '05:00 PM',
      'isActive': true,
    },
  ];

  List<Map<String, dynamic>> get _filteredClinics {
    final query = _searchController.text.trim().toLowerCase();
    if (query.isEmpty) return _clinics;
    return _clinics.where((c) {
      final name = (c['clinicName'] ?? '').toString().toLowerCase();
      final city = (c['city'] ?? '').toString().toLowerCase();
      final address = (c['address'] ?? '').toString().toLowerCase();
      return name.contains(query) || city.contains(query) || address.contains(query);
    }).toList();
  }

  void _openAddEditModal({Map<String, dynamic>? clinic, int? index}) {
    final isEditing = clinic != null;
    final nameCtrl = TextEditingController(text: clinic?['clinicName'] ?? '');
    final cityCtrl = TextEditingController(text: clinic?['city'] ?? 'Hyderabad');
    final addressCtrl = TextEditingController(text: clinic?['address'] ?? '');
    final feeCtrl = TextEditingController(text: clinic?['consultationFee']?.toString() ?? '2000');
    int visitDuration = clinic?['visitDuration'] ?? 15;
    List<String> selectedDays = List<String>.from(clinic?['days'] ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    String startTime = clinic?['startTime'] ?? '05:00 PM';
    String endTime = clinic?['endTime'] ?? '09:00 PM';

    final weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final isDark = Theme.of(ctx).brightness == Brightness.dark;
        return StatefulBuilder(
          builder: (modalCtx, setModalState) {
            return Container(
              height: MediaQuery.of(ctx).size.height * 0.88,
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF0F172A) : Colors.white,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
              ),
              child: Column(
                children: [
                  // Header
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                    decoration: BoxDecoration(
                      color: const Color(0xFF38B6FF).withValues(alpha: isDark ? 0.2 : 0.08),
                      borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: const Color(0xFF38B6FF),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Icon(LucideIcons.building2, color: Colors.white, size: 20),
                            ),
                            const SizedBox(width: 12),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  isEditing ? 'Edit Clinic Location' : 'Add New Clinic',
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w900,
                                    color: isDark ? Colors.white : Colors.black87,
                                  ),
                                ),
                                Text(
                                  'Set location, fees and consulting hours',
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: isDark ? Colors.white60 : Colors.black54,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        IconButton(
                          icon: const Icon(LucideIcons.x, size: 20),
                          onPressed: () => Navigator.pop(ctx),
                        ),
                      ],
                    ),
                  ),

                  // Form Body
                  Expanded(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _buildTextField(
                            label: 'Clinic / Hospital Name *',
                            controller: nameCtrl,
                            hint: 'e.g. City Medical Center',
                            icon: LucideIcons.building,
                            isDark: isDark,
                          ),
                          const SizedBox(height: 16),
                          Row(
                            children: [
                              Expanded(
                                flex: 3,
                                child: _buildTextField(
                                  label: 'City *',
                                  controller: cityCtrl,
                                  hint: 'e.g. Hyderabad',
                                  icon: LucideIcons.mapPin,
                                  isDark: isDark,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                flex: 2,
                                child: _buildTextField(
                                  label: 'Fee (PKR) *',
                                  controller: feeCtrl,
                                  hint: '2500',
                                  icon: LucideIcons.badgePercent,
                                  keyboardType: TextInputType.number,
                                  isDark: isDark,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          _buildTextField(
                            label: 'Street Address *',
                            controller: addressCtrl,
                            hint: 'Floor, Plaza name, Street, Landmark',
                            icon: LucideIcons.navigation,
                            maxLines: 2,
                            isDark: isDark,
                          ),
                          const SizedBox(height: 20),

                          // Session duration
                          Text(
                            'Session Duration Per Patient',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: isDark ? Colors.white70 : Colors.black87,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [10, 15, 20, 30].map((dur) {
                              final isSelected = visitDuration == dur;
                              return ChoiceChip(
                                label: Text('$dur mins'),
                                selected: isSelected,
                                onSelected: (sel) {
                                  if (sel) setModalState(() => visitDuration = dur);
                                },
                                selectedColor: const Color(0xFF38B6FF),
                                labelStyle: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: isSelected ? Colors.white : (isDark ? Colors.white70 : Colors.black87),
                                ),
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 20),

                          // Operating Days
                          Text(
                            'Consultation Days',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: isDark ? Colors.white70 : Colors.black87,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: weekDays.map((day) {
                              final isSelected = selectedDays.contains(day);
                              return FilterChip(
                                label: Text(day),
                                selected: isSelected,
                                onSelected: (sel) {
                                  setModalState(() {
                                    if (sel) {
                                      selectedDays.add(day);
                                    } else {
                                      selectedDays.remove(day);
                                    }
                                  });
                                },
                                selectedColor: const Color(0xFF10B981).withValues(alpha: 0.25),
                                checkmarkColor: const Color(0xFF10B981),
                                labelStyle: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: isSelected ? const Color(0xFF10B981) : (isDark ? Colors.white60 : Colors.black54),
                                ),
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 20),

                          // Operating Hours
                          Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Start Time',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                        color: isDark ? Colors.white60 : Colors.black54,
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                    _buildTimePickerButton(
                                      context: ctx,
                                      timeText: startTime,
                                      isDark: isDark,
                                      onPicked: (val) => setModalState(() => startTime = val),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'End Time',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                        color: isDark ? Colors.white60 : Colors.black54,
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                    _buildTimePickerButton(
                                      context: ctx,
                                      timeText: endTime,
                                      isDark: isDark,
                                      onPicked: (val) => setModalState(() => endTime = val),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 32),

                          // Submit Button
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton.icon(
                              onPressed: () {
                                if (nameCtrl.text.trim().isEmpty || addressCtrl.text.trim().isEmpty) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('Please enter clinic name and address')),
                                  );
                                  return;
                                }

                                final updatedClinic = {
                                  'id': clinic?['id'] ?? 'cln-${DateTime.now().millisecondsSinceEpoch}',
                                  'clinicName': nameCtrl.text.trim(),
                                  'city': cityCtrl.text.trim(),
                                  'address': addressCtrl.text.trim(),
                                  'consultationFee': int.tryParse(feeCtrl.text.trim()) ?? 2000,
                                  'visitDuration': visitDuration,
                                  'days': selectedDays,
                                  'startTime': startTime,
                                  'endTime': endTime,
                                  'isActive': true,
                                };

                                setState(() {
                                  if (isEditing && index != null) {
                                    _clinics[index] = updatedClinic;
                                  } else {
                                    _clinics.insert(0, updatedClinic);
                                  }
                                });

                                Navigator.pop(ctx);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    backgroundColor: const Color(0xFF10B981),
                                    content: Text(isEditing ? 'Clinic details updated successfully!' : 'New clinic added successfully!'),
                                  ),
                                );
                              },
                              icon: const Icon(LucideIcons.checkCircle, size: 18),
                              label: Text(
                                isEditing ? 'Save Changes' : 'Register Clinic',
                                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900),
                              ),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFF38B6FF),
                                foregroundColor: Colors.white,
                                padding: const EdgeInsets.symmetric(vertical: 16),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  void _showDeleteSecurityModal(int index) {
    final clinic = _clinics[index];
    final pmdcController = TextEditingController();
    final otpController = TextEditingController();
    bool otpSent = false;
    int secondsRemaining = 60;
    Timer? countdownTimer;

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) {
        final isDark = Theme.of(dialogCtx).brightness == Brightness.dark;
        return StatefulBuilder(
          builder: (stCtx, setModalState) {
            return AlertDialog(
              backgroundColor: isDark ? const Color(0xFF0F172A) : Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
              title: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEF4444).withValues(alpha: 0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(LucideIcons.shieldAlert, color: Color(0xFFEF4444), size: 22),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Text(
                      'Security Verification',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900),
                    ),
                  ),
                ],
              ),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'You are about to delete "${clinic['clinicName']}". To protect patient access, please verify your PMDC registration.',
                      style: TextStyle(
                        fontSize: 12,
                        color: isDark ? Colors.white70 : Colors.black87,
                        height: 1.4,
                      ),
                    ),
                    const SizedBox(height: 16),
                    if (!otpSent) ...[
                      TextField(
                        controller: pmdcController,
                        decoration: InputDecoration(
                          labelText: 'PMDC License #',
                          hintText: 'e.g. 12948-P',
                          prefixIcon: const Icon(LucideIcons.fileBadge, size: 18),
                          filled: true,
                          fillColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: BorderSide.none,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'A 6-digit OTP will be dispatched to your registered mobile and email.',
                        style: TextStyle(fontSize: 10, color: isDark ? Colors.white54 : Colors.black54),
                      ),
                    ] else ...[
                      TextField(
                        controller: otpController,
                        keyboardType: TextInputType.number,
                        maxLength: 6,
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, letterSpacing: 8),
                        decoration: InputDecoration(
                          labelText: 'Enter 6-Digit OTP',
                          counterText: '',
                          filled: true,
                          fillColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: BorderSide.none,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Center(
                        child: Text(
                          secondsRemaining > 0 ? 'OTP expires in $secondsRemaining seconds' : 'Code expired. Tap Resend.',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: secondsRemaining > 0 ? const Color(0xFF38B6FF) : const Color(0xFFEF4444),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () {
                    countdownTimer?.cancel();
                    Navigator.pop(dialogCtx);
                  },
                  child: const Text('Cancel'),
                ),
                if (!otpSent) ...[
                  ElevatedButton(
                    onPressed: () {
                      if (pmdcController.text.trim().isEmpty) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Please enter your PMDC number')),
                        );
                        return;
                      }

                      setModalState(() {
                        otpSent = true;
                        secondsRemaining = 60;
                      });

                      countdownTimer = Timer.periodic(const Duration(seconds: 1), (tmr) {
                        if (secondsRemaining > 0) {
                          setModalState(() => secondsRemaining--);
                        } else {
                          tmr.cancel();
                        }
                      });

                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          backgroundColor: Color(0xFF10B981),
                          content: Text('Verification OTP sent to your registered contact!'),
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFEF4444),
                      foregroundColor: Colors.white,
                    ),
                    child: const Text('Send OTP', style: TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ] else ...[
                  ElevatedButton(
                    onPressed: () {
                      if (otpController.text.trim().length != 6) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Please enter valid 6-digit OTP code')),
                        );
                        return;
                      }

                      countdownTimer?.cancel();
                      setState(() {
                        _clinics.removeAt(index);
                      });

                      Navigator.pop(dialogCtx);
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          backgroundColor: Color(0xFF10B981),
                          content: Text('Clinic successfully removed from active directory!'),
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFEF4444),
                      foregroundColor: Colors.white,
                    ),
                    child: const Text('Verify & Delete', style: TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ],
              ],
            );
          },
        );
      },
    );
  }

  Widget _buildTextField({
    required String label,
    required TextEditingController controller,
    required String hint,
    required IconData icon,
    int maxLines = 1,
    TextInputType keyboardType = TextInputType.text,
    required bool isDark,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w800,
            color: isDark ? Colors.white70 : Colors.black87,
          ),
        ),
        const SizedBox(height: 6),
        TextField(
          controller: controller,
          maxLines: maxLines,
          keyboardType: keyboardType,
          style: TextStyle(fontSize: 13, color: isDark ? Colors.white : Colors.black87),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: TextStyle(fontSize: 12, color: isDark ? Colors.white38 : Colors.black38),
            prefixIcon: Icon(icon, size: 18, color: const Color(0xFF38B6FF)),
            filled: true,
            fillColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide.none,
            ),
            contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          ),
        ),
      ],
    );
  }

  Widget _buildTimePickerButton({
    required BuildContext context,
    required String timeText,
    required bool isDark,
    required ValueChanged<String> onPicked,
  }) {
    return InkWell(
      onTap: () async {
        final time = await showTimePicker(
          context: context,
          initialTime: const TimeOfDay(hour: 17, minute: 0),
        );
        if (time != null) {
          final hour = time.hourOfPeriod == 0 ? 12 : time.hourOfPeriod;
          final min = time.minute.toString().padLeft(2, '0');
          final period = time.period == DayPeriod.am ? 'AM' : 'PM';
          onPicked('${hour.toString().padLeft(2, '0')}:$min $period');
        }
      },
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              timeText,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: isDark ? Colors.white : Colors.black87,
              ),
            ),
            const Icon(LucideIcons.clock, size: 16, color: Color(0xFF38B6FF)),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: isDark ? AppColors.cardDark : Colors.white,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'CLINIC LOCATIONS'.toUpperCase(),
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.5,
                color: isDark ? Colors.white : Colors.black87,
              ),
            ),
            Text(
              '${_clinics.length} active consultation facilities',
              style: const TextStyle(fontSize: 10, color: AppColors.secondary, fontWeight: FontWeight.w700),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: ElevatedButton.icon(
              onPressed: () => _openAddEditModal(),
              icon: const Icon(LucideIcons.plus, size: 16),
              label: const Text('Add Clinic', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF38B6FF),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          // Search & Filter header
          Container(
            padding: const EdgeInsets.all(16),
            color: isDark ? AppColors.cardDark : Colors.white,
            child: TextField(
              controller: _searchController,
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                hintText: 'Search clinic by name, city, or area...',
                hintStyle: TextStyle(fontSize: 12, color: isDark ? Colors.white38 : Colors.black38),
                prefixIcon: const Icon(LucideIcons.search, size: 18, color: Color(0xFF38B6FF)),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(LucideIcons.x, size: 16),
                        onPressed: () => setState(() => _searchController.clear()),
                      )
                    : null,
                filled: true,
                fillColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(
                    color: isDark ? Colors.white12 : Colors.black.withValues(alpha: 0.06),
                  ),
                ),
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              ),
            ),
          ),

          // Clinics List
          Expanded(
            child: _filteredClinics.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(LucideIcons.building, size: 48, color: AppColors.textMuted),
                        const SizedBox(height: 12),
                        Text(
                          'No Clinics Found',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: isDark ? Colors.white70 : Colors.black87,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Tap "+ Add Clinic" above to set up a new location.',
                          style: TextStyle(fontSize: 12, color: isDark ? Colors.white38 : Colors.black45),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _filteredClinics.length,
                    itemBuilder: (context, index) {
                      final clinic = _filteredClinics[index];
                      final daysList = (clinic['days'] as List<dynamic>? ?? []).join(', ');

                      return Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        decoration: BoxDecoration(
                          color: isDark ? AppColors.cardDark : Colors.white,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: isDark ? Colors.white10 : Colors.black.withValues(alpha: 0.05),
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: isDark ? 0.25 : 0.04),
                              blurRadius: 12,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Top bar
                            Container(
                              padding: const EdgeInsets.all(16),
                              decoration: BoxDecoration(
                                color: const Color(0xFF38B6FF).withValues(alpha: 0.06),
                                borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
                              ),
                              child: Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(10),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF38B6FF),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: const Icon(LucideIcons.building2, color: Colors.white, size: 20),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          clinic['clinicName'],
                                          style: TextStyle(
                                            fontSize: 14,
                                            fontWeight: FontWeight.w900,
                                            color: isDark ? Colors.white : Colors.black87,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Row(
                                          children: [
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                              decoration: BoxDecoration(
                                                color: const Color(0xFF10B981).withValues(alpha: 0.15),
                                                borderRadius: BorderRadius.circular(6),
                                              ),
                                              child: Text(
                                                clinic['city'],
                                                style: const TextStyle(
                                                  fontSize: 10,
                                                  fontWeight: FontWeight.w800,
                                                  color: Color(0xFF10B981),
                                                ),
                                              ),
                                            ),
                                            const SizedBox(width: 6),
                                            const Icon(LucideIcons.badgeCheck, size: 14, color: Color(0xFF38B6FF)),
                                            const SizedBox(width: 2),
                                            const Text(
                                              'Verified Facility',
                                              style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF38B6FF)),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),

                            // Details
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      const Icon(LucideIcons.mapPin, size: 16, color: Color(0xFF38B6FF)),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: Text(
                                          clinic['address'],
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w600,
                                            color: isDark ? Colors.white70 : Colors.black87,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 12),
                                  Row(
                                    children: [
                                      // Fee
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF10B981).withValues(alpha: 0.12),
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                        child: Row(
                                          children: [
                                            const Icon(LucideIcons.coins, size: 14, color: Color(0xFF10B981)),
                                            const SizedBox(width: 6),
                                            Text(
                                              'PKR ${clinic['consultationFee']}',
                                              style: const TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w900,
                                                color: Color(0xFF10B981),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      // Session Duration
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF38B6FF).withValues(alpha: 0.12),
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                        child: Row(
                                          children: [
                                            const Icon(LucideIcons.hourglass, size: 14, color: Color(0xFF38B6FF)),
                                            const SizedBox(width: 6),
                                            Text(
                                              '${clinic['visitDuration']}m / pt',
                                              style: const TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w800,
                                                color: Color(0xFF38B6FF),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 12),

                                  // Timings
                                  Container(
                                    padding: const EdgeInsets.all(10),
                                    decoration: BoxDecoration(
                                      color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Row(
                                      children: [
                                        const Icon(LucideIcons.clock, size: 15, color: Color(0xFFF59E0B)),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: Text(
                                            '$daysList  •  ${clinic['startTime']} - ${clinic['endTime']}',
                                            style: TextStyle(
                                              fontSize: 11,
                                              fontWeight: FontWeight.w700,
                                              color: isDark ? Colors.white70 : Colors.black87,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(height: 16),

                                  // Action Buttons
                                  Row(
                                    children: [
                                      Expanded(
                                        child: OutlinedButton.icon(
                                          onPressed: () => _openAddEditModal(clinic: clinic, index: index),
                                          icon: const Icon(LucideIcons.pencil, size: 14),
                                          label: const Text('Edit Details', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: const Color(0xFF38B6FF),
                                            side: const BorderSide(color: Color(0xFF38B6FF)),
                                            padding: const EdgeInsets.symmetric(vertical: 10),
                                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 10),
                                      IconButton(
                                        onPressed: () => _showDeleteSecurityModal(index),
                                        icon: const Icon(LucideIcons.trash2, size: 18, color: Color(0xFFEF4444)),
                                        style: IconButton.styleFrom(
                                          backgroundColor: const Color(0xFFEF4444).withValues(alpha: 0.1),
                                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
      bottomNavigationBar: const DoctorBottomNavBar(activeTab: DoctorNavTab.clinics),
    );
  }
}
