import 'dart:async';
import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import '../../services/doctor_api_service.dart';

class DoctorClinicsScreen extends StatefulWidget {
  const DoctorClinicsScreen({super.key});

  @override
  State<DoctorClinicsScreen> createState() => _DoctorClinicsScreenState();
}

class _DoctorClinicsScreenState extends State<DoctorClinicsScreen> {
  final TextEditingController _searchController = TextEditingController();

  List<Map<String, dynamic>> _clinics = [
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

  @override
  void initState() {
    super.initState();
    _loadClinics();
  }

  Future<void> _loadClinics() async {
    try {
      final profile = await DoctorApiService.fetchProfile();
      if (mounted) {
        setState(() {
          if (profile['clinics'] is List && (profile['clinics'] as List).isNotEmpty) {
            _clinics = List<Map<String, dynamic>>.from(
              (profile['clinics'] as List).map((c) => Map<String, dynamic>.from(c as Map)),
            );
          }
        });
      }
    } catch (_) {
    }
  }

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
                color: isDark ? AppColors.cardDark : Colors.white,
                // Web add/edit modal: `bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2`
                borderRadius: const BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusCard)),
                boxShadow: AppColors.shadowModal,
              ),
              child: Column(
                children: [
                  // Header
                  Container(
                    // Web modal header: `sticky top-0 p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white z-10`
                    padding: const EdgeInsets.all(20.4),
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        colors: [AppColors.info, AppColors.infoText],
                        begin: Alignment.centerLeft,
                        end: Alignment.centerRight,
                      ),
                      borderRadius: BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusCard)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Container(
                              // Web header icon chip: `w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl`
                              padding: const EdgeInsets.all(10.2),
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.2),
                                borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                              ),
                              child: const Icon(LucideIcons.building2, color: Colors.white, size: 20.4),
                            ),
                            const SizedBox(width: 10.2),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  isEditing ? 'Edit Clinic Location' : 'Add New Clinic',
                                  // Web modal title: `text-2xl font-black uppercase tracking-tight`
                                  style: const TextStyle(
                                    fontSize: 20.4,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: -0.51,
                                    color: Colors.white,
                                  ),
                                ),
                                Text(
                                  'Set location, fees and consulting hours',
                                  // Web modal subtitle: `text-blue-100 text-sm font-bold mt-1`
                                  style: TextStyle(
                                    fontSize: 11.9,
                                    fontWeight: FontWeight.w700,
                                    color: isDark ? Colors.white70 : AppColors.infoSurface,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        IconButton(
                          // Web close button: `p-2 bg-white/10 hover:bg-white/20 rounded-xl`
                          style: IconButton.styleFrom(
                            backgroundColor: Colors.white.withValues(alpha: 0.1),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                          ),
                          icon: const Icon(LucideIcons.x, size: 20, color: Colors.white),
                          onPressed: () => Navigator.pop(ctx),
                        ),
                      ],
                    ),
                  ),

                  // Form Body
                  Expanded(
                    child: SingleChildScrollView(
                      // Web modal body: `p-8 space-y-8`
                      padding: const EdgeInsets.all(27.2),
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
                          const SizedBox(height: 20.4),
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
                          const SizedBox(height: 20.4),
                          _buildTextField(
                            label: 'Street Address *',
                            controller: addressCtrl,
                            hint: 'Floor, Plaza name, Street, Landmark',
                            icon: LucideIcons.navigation,
                            maxLines: 2,
                            isDark: isDark,
                          ),
                          // Web section gap: `space-y-8`
                          const SizedBox(height: 27.2),

                          // Session duration
                          // Web section heading: `text-lg font-black uppercase tracking-tight`
                          Text(
                            'Session Duration Per Patient',
                            style: TextStyle(
                              fontSize: 15.3,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -0.38,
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
                                selectedColor: AppColors.primary,
                                labelStyle: TextStyle(
                                  // Web chip label: `text-sm font-bold`
                                  fontSize: 11.9,
                                  fontWeight: FontWeight.w700,
                                  color: isSelected ? Colors.white : (isDark ? Colors.white70 : Colors.black87),
                                ),
                              );
                            }).toList(),
                          ),
                          // Web section gap: `space-y-8`
                          const SizedBox(height: 27.2),

                          // Operating Days
                          // Web section heading: `text-lg font-black uppercase tracking-tight`
                          Text(
                            'Consultation Days',
                            style: TextStyle(
                              fontSize: 15.3,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -0.38,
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
                                selectedColor: AppColors.emerald.withValues(alpha: 0.25),
                                checkmarkColor: AppColors.emerald,
                                labelStyle: TextStyle(
                                  // Web chip label: `text-sm font-bold`
                                  fontSize: 11.9,
                                  fontWeight: FontWeight.w700,
                                  color: isSelected ? AppColors.emerald : (isDark ? Colors.white60 : Colors.black54),
                                ),
                              );
                            }).toList(),
                          ),
                          // Web section gap: `space-y-8`
                          const SizedBox(height: 27.2),

                          // Operating Hours
                          Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Start Time',
                                      // Web field label: `text-sm font-bold uppercase tracking-wide text-gray-700`
                                      style: TextStyle(
                                        fontSize: 11.9,
                                        fontWeight: FontWeight.w700,
                                        letterSpacing: 0.6,
                                        color: isDark ? AppColors.slate300 : AppColors.slate700,
                                      ),
                                    ),
                                    const SizedBox(height: 6.8),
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
                                      // Web field label: `text-sm font-bold uppercase tracking-wide text-gray-700`
                                      style: TextStyle(
                                        fontSize: 11.9,
                                        fontWeight: FontWeight.w700,
                                        letterSpacing: 0.6,
                                        color: isDark ? AppColors.slate300 : AppColors.slate700,
                                      ),
                                    ),
                                    const SizedBox(height: 6.8),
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
                          // Web footer: `flex gap-4 pt-6 border-t-2`
                          const SizedBox(height: 20.4),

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
                                DoctorApiService.updateProfile({'clinics': _clinics});

                                Navigator.pop(ctx);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    backgroundColor: AppColors.emerald,
                                    content: Text(isEditing ? 'Clinic details updated successfully!' : 'New clinic added successfully!'),
                                  ),
                                );
                              },
                              icon: const Icon(LucideIcons.checkCircle, size: 18),
                              label: Text(
                                isEditing ? 'Save Changes' : 'Register Clinic',
                                // Web save button label: `font-black uppercase tracking-wider text-base`
                                style: const TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, letterSpacing: 0.68),
                              ),
                              style: ElevatedButton.styleFrom(
                                // Web save button: `bg-gradient-to-r from-green-500 to-green-600 rounded-xl px-6 py-3.5`
                                backgroundColor: AppColors.success,
                                foregroundColor: Colors.white,
                                padding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 11.9),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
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
              backgroundColor: isDark ? AppColors.cardDark : Colors.white,
              // Web delete modal: `rounded-[2rem] shadow-2xl border-2 border-slate-100`
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusCardLg)),
              title: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: AppColors.emergency.withValues(alpha: 0.15),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(LucideIcons.shieldAlert, color: AppColors.emergency, size: 22),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Text(
                      'Security Verification',
                      // Web delete modal title: `text-xl font-black uppercase tracking-tight`
                      style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, letterSpacing: -0.43),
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
                      // Web delete warning: `text-sm text-red-700 dark:text-red-400 font-medium`
                      style: TextStyle(
                        fontSize: 11.9,
                        fontWeight: FontWeight.w500,
                        color: isDark ? AppColors.emergency : AppColors.dangerText,
                        height: 1.4,
                      ),
                    ),
                    const SizedBox(height: 20.4),
                    if (!otpSent) ...[
                      TextField(
                        controller: pmdcController,
                        decoration: InputDecoration(
                          labelText: 'PMDC License #',
                          // Web label: `text-sm font-bold uppercase tracking-wide`
                          labelStyle: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.6),
                          hintText: 'e.g. 12948-P',
                          prefixIcon: const Icon(LucideIcons.fileBadge, size: 18),
                          filled: true,
                          // Web input: `bg-gray-50 dark:bg-slate-800 rounded-xl px-4 py-3.5`
                          fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                            borderSide: BorderSide.none,
                          ),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 11.9),
                        ),
                      ),
                      const SizedBox(height: 6.8),
                      Text(
                        'A 6-digit OTP will be dispatched to your registered mobile and email.',
                        // Web helper: `text-[10px] text-slate-500 font-bold uppercase`
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: AppColors.slate500),
                      ),
                    ] else ...[
                      TextField(
                        controller: otpController,
                        keyboardType: TextInputType.number,
                        maxLength: 6,
                        textAlign: TextAlign.center,
                        // Web OTP input: `font-black text-3xl tracking-[1rem] text-center`
                        style: const TextStyle(fontSize: 25.5, fontWeight: FontWeight.w900, letterSpacing: 13.6),
                        decoration: InputDecoration(
                          labelText: 'Enter 6-Digit OTP',
                          labelStyle: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.6),
                          counterText: '',
                          filled: true,
                          fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                            borderSide: BorderSide.none,
                          ),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 13.6),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Center(
                        child: Text(
                          secondsRemaining > 0 ? 'OTP expires in $secondsRemaining seconds' : 'Code expired. Tap Resend.',
                          style: TextStyle(
                            // Web OTP helper: `text-[10px] font-bold`
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: secondsRemaining > 0 ? AppColors.primary : AppColors.emergency,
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
                  // Web cancel button: `px-6 py-3.5 bg-slate-100 text-slate-700 rounded-xl font-bold`
                  style: TextButton.styleFrom(
                    backgroundColor: isDark ? AppColors.slate800 : AppColors.slate100,
                    foregroundColor: isDark ? AppColors.slate300 : AppColors.slate700,
                    padding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 11.9),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                  ),
                  child: const Text('Cancel', style: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w700)),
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
                          backgroundColor: AppColors.emerald,
                          content: Text('Verification OTP sent to your registered contact!'),
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      // Web verify button: `bg-gradient-to-r from-red-500 to-red-600 rounded-xl px-6 py-3.5`
                      backgroundColor: AppColors.emergency,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 11.9),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                    ),
                    child: const Text('Send OTP', style: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, letterSpacing: 0.68)),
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
                      DoctorApiService.updateProfile({'clinics': _clinics});

                      Navigator.pop(dialogCtx);
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          backgroundColor: AppColors.emerald,
                          content: Text('Clinic successfully removed from active directory!'),
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      // Web confirm button: `bg-gradient-to-r from-green-500 to-green-600 rounded-xl px-6 py-3.5`
                      backgroundColor: AppColors.success,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 11.9),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                    ),
                    child: const Text('Verify & Delete', style: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, letterSpacing: 0.68)),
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
          // Web input label: `text-sm font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wide`
          style: TextStyle(
            fontSize: 11.9,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.6,
            color: isDark ? AppColors.slate300 : AppColors.slate700,
          ),
        ),
        const SizedBox(height: 6.8),
        TextField(
          controller: controller,
          maxLines: maxLines,
          keyboardType: keyboardType,
          // Web input text: `font-medium text-gray-900 dark:text-slate-100` (text-base)
          style: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w500, color: isDark ? AppColors.slate100 : AppColors.slate900),
          decoration: InputDecoration(
            hintText: hint,
            // Web placeholder: `placeholder:text-gray-400`
            hintStyle: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w500, color: AppColors.slate400),
            prefixIcon: Icon(icon, size: 18, color: AppColors.primary),
            filled: true,
            // Web input fill: `bg-gray-50 dark:bg-slate-800`
            fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
            border: OutlineInputBorder(
              // Web input: `px-4 py-3.5 border-2 border-transparent rounded-xl`
              borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
              borderSide: BorderSide.none,
            ),
            contentPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 11.9),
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
      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
      child: Container(
        // Web input: `px-4 py-3.5 bg-gray-50 dark:bg-slate-800 rounded-xl font-medium`
        padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 11.9),
        decoration: BoxDecoration(
          color: isDark ? AppColors.slate800 : AppColors.slate50,
          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              timeText,
              style: TextStyle(
                fontSize: 13.6,
                fontWeight: FontWeight.w500,
                color: isDark ? AppColors.slate100 : AppColors.slate900,
              ),
            ),
            const Icon(LucideIcons.clock, size: 16, color: AppColors.primary),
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
              // Web page heading: `text-3xl font-black text-gray-900 dark:text-slate-100 uppercase tracking-tight`
              style: TextStyle(
                fontSize: 25.5,
                fontWeight: FontWeight.w900,
                letterSpacing: -0.64,
                color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary,
              ),
            ),
            Text(
              '${_clinics.length} active consultation facilities',
              // Web page description: `text-slate-500 dark:text-slate-400 font-medium` (text-base)
              style: TextStyle(
                fontSize: 13.6,
                color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: ElevatedButton.icon(
              onPressed: () => _openAddEditModal(),
              icon: const Icon(LucideIcons.plus, size: 16),
              label: const Text('Add Clinic', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w900, letterSpacing: 0.6)),
              style: ElevatedButton.styleFrom(
                // Web header button: `px-8 py-3.5 bg-gradient-to-r from-[#38b6ff] to-blue-600 rounded-2xl font-black tracking-wider shadow-xl`
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXxl)),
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
            // Web search row: `p-4`
            padding: const EdgeInsets.all(13.6),
            color: isDark ? AppColors.cardDark : Colors.white,
            child: TextField(
              controller: _searchController,
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                hintText: 'Search clinic by name, city, or area...',
                // Web navbar search input: `bg-gray-50 dark:bg-slate-800 border-none rounded-xl text-sm placeholder:text-gray-400`
                hintStyle: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
                prefixIcon: const Icon(LucideIcons.search, size: 18, color: AppColors.primary),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(LucideIcons.x, size: 16),
                        onPressed: () => setState(() => _searchController.clear()),
                      )
                    : null,
                filled: true,
                fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                  borderSide: BorderSide.none,
                ),
                // Web: `pl-11 pr-4 py-2.5`
                contentPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 8.5),
              ),
            ),
          ),

          // Clinics List
          Expanded(
            child: RefreshIndicator(
              onRefresh: _loadClinics,
              child: _filteredClinics.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        // Web empty icon: `w-16 h-16 text-slate-300 dark:text-slate-700 mb-4`
                        Icon(LucideIcons.building, size: 54.4, color: isDark ? AppColors.slate700 : AppColors.slate300),
                        const SizedBox(height: 13.6),
                        Text(
                          'No Clinics Found',
                          // Web: `text-xl font-bold text-gray-900 dark:text-slate-100`
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w700,
                            color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 6.8),
                        Text(
                          'Tap "+ Add Clinic" above to set up a new location.',
                          // Web: `text-slate-500 dark:text-slate-400` (text-base)
                          style: TextStyle(
                            fontSize: 13.6,
                            color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    // Web main padding: `p-4`
                    padding: const EdgeInsets.all(13.6),
                    itemCount: _filteredClinics.length,
                    itemBuilder: (context, index) {
                      final clinic = _filteredClinics[index];
                      final daysList = (clinic['days'] as List<dynamic>? ?? []).join(', ');

                      return Container(
                        // Web clinic card: `bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-slate-100 dark:border-slate-800 p-6` (grid `gap-6`)
                        margin: const EdgeInsets.only(bottom: 20.4),
                        decoration: BoxDecoration(
                          color: isDark ? AppColors.cardDark : Colors.white,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusCard),
                          border: Border.all(
                            color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                            width: 2,
                          ),
                          boxShadow: AppColors.shadowDeep,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Top bar — web card header: `flex items-start justify-between mb-4` (card is `p-6`)
                            Container(
                              padding: const EdgeInsets.fromLTRB(20.4, 20.4, 20.4, 0),
                              decoration: const BoxDecoration(
                                color: Colors.transparent,
                                borderRadius: BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusCard)),
                              ),
                              child: Row(
                                children: [
                                  Container(
                                    // Web card icon chip: `w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20`
                                    padding: const EdgeInsets.all(10.2),
                                    decoration: BoxDecoration(
                                      color: isDark ? AppColors.info.withValues(alpha: 0.2) : AppColors.primaryLight,
                                      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                                    ),
                                    child: const Icon(LucideIcons.building2, color: AppColors.info, size: 20.4),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          clinic['clinicName'],
                                          // Web clinic name: `font-black text-lg text-gray-900 dark:text-slate-100`
                                          style: TextStyle(
                                            fontSize: 15.3,
                                            fontWeight: FontWeight.w900,
                                            color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Row(
                                          children: [
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                              // Web city line: plain `text-sm text-slate-500 dark:text-slate-400` (no badge surface)
                                              decoration: const BoxDecoration(
                                                color: Colors.transparent,
                                                borderRadius: BorderRadius.all(Radius.circular(AppDimensions.radiusLg)),
                                              ),
                                              child: Text(
                                                clinic['city'],
                                                style: TextStyle(
                                                  fontSize: 11.9,
                                                  fontWeight: FontWeight.w400,
                                                  color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary,
                                                ),
                                              ),
                                            ),
                                            const SizedBox(width: 6),
                                            const Icon(LucideIcons.badgeCheck, size: 14, color: AppColors.primary),
                                            const SizedBox(width: 2),
                                            const Text(
                                              'Verified Facility',
                                              // Web: `text-xs font-bold`
                                              style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w700, color: AppColors.primary),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),

                            // Details — web card body: `p-6` + `space-y-3`
                            Padding(
                              padding: const EdgeInsets.fromLTRB(20.4, 13.6, 20.4, 20.4),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      // Web: `MapPin w-4 h-4 text-slate-400`
                                      const Icon(LucideIcons.mapPin, size: 16, color: AppColors.slate400),
                                      const SizedBox(width: 6.8),
                                      Expanded(
                                        child: Text(
                                          clinic['address'],
                                          // Web: `text-sm text-slate-600 dark:text-slate-400`
                                          style: TextStyle(
                                            fontSize: 11.9,
                                            fontWeight: FontWeight.w400,
                                            color: isDark ? AppColors.slate400 : AppColors.slate600,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 10.2),
                                  Row(
                                    children: [
                                      // Fee
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: AppColors.emerald.withValues(alpha: 0.12),
                                          borderRadius: BorderRadius.circular(999),
                                        ),
                                        child: Row(
                                          children: [
                                            const Icon(LucideIcons.coins, size: 14, color: AppColors.emerald),
                                            const SizedBox(width: 6.8),
                                            Text(
                                              'PKR ${clinic['consultationFee']}',
                                              // Web fee line: `text-sm font-bold`
                                              style: const TextStyle(
                                                fontSize: 11.9,
                                                fontWeight: FontWeight.w700,
                                                color: AppColors.emerald,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      const SizedBox(width: 6.8),
                                      // Session Duration
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                        decoration: BoxDecoration(
                                          color: AppColors.primary.withValues(alpha: 0.12),
                                          borderRadius: BorderRadius.circular(999),
                                        ),
                                        child: Row(
                                          children: [
                                            const Icon(LucideIcons.hourglass, size: 14, color: AppColors.primary),
                                            const SizedBox(width: 6.8),
                                            Text(
                                              '${clinic['visitDuration']}m / pt',
                                              // Web line: `text-sm font-bold`
                                              style: const TextStyle(
                                                fontSize: 11.9,
                                                fontWeight: FontWeight.w700,
                                                color: AppColors.primary,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 10.2),

                                  // Timings
                                  // Web timings line: `flex items-center gap-2 text-sm text-slate-600` (Clock `text-blue-500`)
                                  Container(
                                    padding: const EdgeInsets.all(10.2),
                                    decoration: BoxDecoration(
                                      color: isDark ? AppColors.slate800 : AppColors.slate50,
                                      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                                    ),
                                    child: Row(
                                      children: [
                                        const Icon(LucideIcons.clock, size: 15, color: AppColors.info),
                                        const SizedBox(width: 6.8),
                                        Expanded(
                                          child: Text(
                                            '$daysList  •  ${clinic['startTime']} - ${clinic['endTime']}',
                                            style: TextStyle(
                                              fontSize: 11.9,
                                              fontWeight: FontWeight.w400,
                                              color: isDark ? AppColors.slate400 : AppColors.slate600,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(height: 13.6),

                                  // Action Buttons
                                  Row(
                                    children: [
                                      Expanded(
                                        child: OutlinedButton.icon(
                                          onPressed: () => _openAddEditModal(clinic: clinic, index: index),
                                          icon: const Icon(LucideIcons.pencil, size: 14),
                                          // Web edit button: `px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl font-bold`
                                          label: const Text('Edit Details', style: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w700)),
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: isDark ? AppColors.primary : AppColors.infoText,
                                            backgroundColor: isDark ? AppColors.info.withValues(alpha: 0.2) : AppColors.primaryLight,
                                            side: BorderSide.none,
                                            padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 8.5),
                                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 6.8),
                                      IconButton(
                                        onPressed: () => _showDeleteSecurityModal(index),
                                        // Web delete button: `bg-red-50 dark:bg-red-900/20 text-red-600 rounded-xl`
                                        icon: const Icon(LucideIcons.trash2, size: 18, color: AppColors.red600),
                                        style: IconButton.styleFrom(
                                          backgroundColor: isDark
                                              ? AppColors.emergency.withValues(alpha: 0.2)
                                              : AppColors.dangerSurface,
                                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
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
          ),
        ],
      ),
      bottomNavigationBar: const DoctorBottomNavBar(activeTab: DoctorNavTab.clinics),
    );
  }
}
