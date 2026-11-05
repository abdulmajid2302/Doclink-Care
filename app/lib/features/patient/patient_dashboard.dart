import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../services/patient_api_service.dart';
import '../../core/utils/doctor_search.dart';
import 'models/doctor_model.dart';
import 'models/appointment_model.dart';
import 'widgets/patient_navbar.dart';
import 'widgets/doctor_discovery_hero.dart';
import 'widgets/quick_help_cards.dart';
import 'widgets/elite_carousel.dart';
import 'widgets/web_doctor_card.dart';
import 'widgets/patient_mobile_tab_bar.dart';
import 'widgets/booking_modal.dart';
import 'widgets/ai_assistant_modal.dart';
import 'widgets/doctor_profile_modal.dart';
import 'widgets/emergency_sheet.dart';
import 'widgets/appointment_receipt_modal.dart';
import 'widgets/patient_question_board_modal.dart';
import 'widgets/patient_chat_drawer_modal.dart';
import 'widgets/disease_condition_section.dart';
import 'widgets/feedback_modal.dart';
import 'widgets/vitals_log_modal.dart';

class PatientDashboard extends StatefulWidget {
  final int initialTabIndex;

  const PatientDashboard({
    super.key,
    this.initialTabIndex = 0,
  });

  @override
  State<PatientDashboard> createState() => _PatientDashboardState();
}

class _PatientDashboardState extends State<PatientDashboard> {
  late int _currentNavIndex;
  final TextEditingController _searchController = TextEditingController();
  Timer? _searchDebounceTimer;
  String _selectedSpecialty = 'all';
  bool _showNearbyOnly = false;
  bool _showEmergencyOnly = false;
  String _userCity = 'Hyderabad';
  double? _userLat;
  double? _userLng;
  bool _isLocatingNearby = false;
  String _currentLanguage = 'EN';
  bool _showSearchSuggestions = false;

  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();

  // Loading & Live Data
  bool _isLoadingDoctors = true;
  bool _isLoadingAppointments = false;
  List<DoctorModel> _doctors = [];
  List<DoctorModel> _eliteDoctors = [];
  List<AppointmentModel> _appointments = [];

  // Profile state
  bool? _isDarkModeOverride;
  final Map<String, String> _patientVitals = {
    'bp': '120/80',
    'sugar': '95',
    'heart': '72',
    'temp': '98.6',
    'spo2': '99',
  };
  final TextEditingController _nameController = TextEditingController(text: 'Majid Iqbal');
  final TextEditingController _phoneController = TextEditingController(text: '+92 300 1234567');
  final TextEditingController _emailController = TextEditingController(text: 'majid.iqbal@doclink.com');
  String _selectedGender = 'Male';
  String _selectedBloodGroup = 'B+';
  final bool _isGuest = false;

  // Appointments Filter
  String _appointmentFilter = 'All';

  final List<String> _specialties = kSpecialtyDescriptors.map((d) => d.key).toList();

  final List<String> _pakistaniCities = [
    'Karachi',
    'Lahore',
    'Hyderabad',
    'Faisalabad',
    'Rawalpindi',
    'Gujranwala',
    'Peshawar',
    'Multan',
    'Islamabad',
    'Quetta',
    'Bahawalpur',
    'Sargodha',
    'Sialkot',
    'Sukkur',
    'Larkana',
  ];

  @override
  void initState() {
    super.initState();
    _currentNavIndex = widget.initialTabIndex;
    _doctors = PatientApiService.getCachedOrSampleDoctors();
    _eliteDoctors = PatientApiService.getCachedOrSampleElite();
    _appointments = PatientApiService.getCachedOrSampleAppointments();
    _isLoadingDoctors = false;
    _isLoadingAppointments = false;
    _recomputeFilteredDoctors();

    // High performance debounced search: avoids triggering full-tree rebuild on every keypress
    _searchController.addListener(_onSearchChanged);

    _loadLiveDataFromBackend();
  }

  void _onSearchChanged() {
    _searchDebounceTimer?.cancel();
    _searchDebounceTimer = Timer(const Duration(milliseconds: 180), () {
      if (mounted) {
        setState(() {
          _recomputeFilteredDoctors();
        });
      }
    });
  }

  void _recomputeFilteredDoctors() {
    setState(() {});
  }

  List<DoctorModel> get _filteredDoctors {
    return filterAndRankDoctors(
      doctors: _doctors,
      query: _searchController.text,
      specialty: _selectedSpecialty,
      showEmergencyOnly: _showEmergencyOnly,
      showNearbyOnly: _showNearbyOnly,
      userCity: _userCity,
      userLat: _userLat,
      userLng: _userLng,
    );
  }

  List<DoctorModel> get _filteredEliteDoctors {
    final baseList = _eliteDoctors.isNotEmpty
        ? _eliteDoctors
        : _doctors.where((d) => d.isElite).toList();
    return filterAndRankDoctors(
      doctors: baseList,
      query: _searchController.text,
      specialty: _selectedSpecialty,
      showEmergencyOnly: _showEmergencyOnly,
      showNearbyOnly: _showNearbyOnly,
      userCity: _userCity,
      userLat: _userLat,
      userLng: _userLng,
    );
  }

  // Ultra-fast parallel data loading via Future.wait
  Future<void> _loadLiveDataFromBackend({bool forceRefresh = false}) async {
    // If standalone mode is active, load instant records without any network delays
    if (PatientApiService.isStandaloneMode) {
      if (mounted) {
        setState(() {
          _doctors = PatientApiService.getCachedOrSampleDoctors();
          _eliteDoctors = PatientApiService.getCachedOrSampleElite();
          _appointments = PatientApiService.getCachedOrSampleAppointments();
          _recomputeFilteredDoctors();
          _isLoadingDoctors = false;
          _isLoadingAppointments = false;
        });
      }
      return;
    }

    try {
      final results = await Future.wait([
        PatientApiService.fetchApprovedDoctors(
          specialty: _selectedSpecialty == 'all' ? null : _selectedSpecialty,
          emergencyNow: _showEmergencyOnly ? true : null,
          forceRefresh: forceRefresh,
        ).catchError((e) {
          debugPrint('[PatientDashboard] fetchApprovedDoctors error: $e');
          return PatientApiService.getCachedOrSampleDoctors();
        }),
        PatientApiService.fetchTopRatedDoctors(forceRefresh: forceRefresh).catchError((e) {
          debugPrint('[PatientDashboard] fetchTopRatedDoctors error: $e');
          return PatientApiService.getCachedOrSampleElite();
        }),
        PatientApiService.fetchAppointments().catchError((e) {
          debugPrint('[PatientDashboard] fetchAppointments error: $e');
          return PatientApiService.getCachedOrSampleAppointments();
        }),
      ]);

      final liveDoctors = results[0] as List<DoctorModel>;
      final liveElite = results[1] as List<DoctorModel>;
      final liveAppointments = results[2] as List<AppointmentModel>;

      if (mounted) {
        setState(() {
          if (liveDoctors.isNotEmpty) _doctors = liveDoctors;
          if (liveElite.isNotEmpty) _eliteDoctors = liveElite;
          if (liveAppointments.isNotEmpty) _appointments = liveAppointments;
          _recomputeFilteredDoctors();
          _isLoadingDoctors = false;
          _isLoadingAppointments = false;
        });
      }
    } catch (e) {
      debugPrint('[PatientDashboard] _loadLiveDataFromBackend fallback: $e');
      if (mounted) {
        setState(() {
          _isLoadingDoctors = false;
          _isLoadingAppointments = false;
        });
      }
    }
  }

  @override
  void dispose() {
    _searchDebounceTimer?.cancel();
    _searchController.removeListener(_onSearchChanged);
    _searchController.dispose();
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    super.dispose();
  }

  void _onNavTap(int index) {
    if (_currentNavIndex == index) return;
    setState(() {
      _currentNavIndex = index;
    });
  }

  List<AppointmentModel> get _filteredAppointments {
    if (_appointmentFilter == 'All') return _appointments;
    return _appointments
        .where((app) => app.status.toLowerCase() == _appointmentFilter.toLowerCase())
        .toList();
  }

  void _openBookingModal(DoctorModel doctor, {bool initialUrgent = false}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => BookingModal(
        doctor: doctor,
        initialUrgent: initialUrgent,
        onBookingConfirmed: (newAppointment) {
          setState(() {
            _appointments.removeWhere((a) => a.id == newAppointment.id);
            _appointments.insert(0, newAppointment);
            _currentNavIndex = 3; // Navigate to Bookings / Appointments view
          });

          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Row(
                  children: [
                    const Icon(LucideIcons.checkCircle2, color: Colors.white, size: 20),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Appointment request sent to Dr. ${doctor.name} for ${newAppointment.date} at ${newAppointment.timeSlot}!',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
                backgroundColor: const Color(0xFF10B981),
                behavior: SnackBarBehavior.floating,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            );
          }
        },
      ),
    );
  }

  void _openDoctorProfile(DoctorModel doctor) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => DoctorProfileModal(
        doctor: doctor,
        onBook: () {
          Navigator.of(ctx).pop();
          _openBookingModal(doctor);
        },
        onChat: () {
          Navigator.of(ctx).pop();
          _openChatDrawer(doctor);
        },
      ),
    );
  }

  Future<void> _handleNearbyTapped() async {
    if (_showNearbyOnly) {
      setState(() {
        _showNearbyOnly = false;
      });
      return;
    }

    setState(() => _isLocatingNearby = true);

    try {
      bool serviceEnabled = false;
      try {
        serviceEnabled = await Geolocator.isLocationServiceEnabled();
      } catch (_) {}

      if (!serviceEnabled && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Row(
              children: [
                Icon(LucideIcons.mapPinOff, color: Colors.white, size: 16),
                SizedBox(width: 8),
                Expanded(
                  child: Text('Device location service is off. Applying standard 2 km (2000m) radius filter.'),
                ),
              ],
            ),
            backgroundColor: AppColors.slate800,
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            duration: const Duration(seconds: 3),
          ),
        );
      }

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }

      if (permission == LocationPermission.whileInUse ||
          permission == LocationPermission.always) {
        try {
          final pos = await Geolocator.getCurrentPosition(
            locationSettings: const LocationSettings(
              accuracy: LocationAccuracy.medium,
              timeLimit: Duration(seconds: 4),
            ),
          );
          _userLat = pos.latitude;
          _userLng = pos.longitude;
        } catch (e) {
          debugPrint('Could not retrieve GPS coordinates: $e');
        }
      }
    } catch (e) {
      debugPrint('Location check error: $e');
    } finally {
      if (mounted) {
        setState(() {
          _isLocatingNearby = false;
          _showNearbyOnly = true;
        });

        final nearbyCount = _filteredDoctors.length;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(LucideIcons.navigation, color: Colors.white, size: 16),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    nearbyCount > 0
                        ? 'Showing $nearbyCount verified doctor(s) within 2 km (2000m)'
                        : 'No doctors found within 2 km of your location',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
            backgroundColor: AppColors.primary,
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            duration: const Duration(seconds: 2),
          ),
        );
      }
    }
  }

  void _openAIAssistant({String? initialQuery}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => AIAssistantModal(
        initialQuery: initialQuery,
        availableDoctors: _doctors,
        onSpecialtySelected: (specialty) {
          Navigator.of(ctx).pop();
          setState(() {
            _selectedSpecialty = specialty;
            _currentNavIndex = 1;
          });
        },
        onBookDoctor: (doctor) {
          Navigator.of(ctx).pop();
          _openBookingModal(doctor);
        },
      ),
    );
  }

  void _openQuestionBoard() {
    PatientQuestionBoardModal.show(context);
  }

  void _openChatDrawer([DoctorModel? doctor]) {
    PatientChatModal.show(context, doctor: doctor, availableDoctors: _doctors);
  }

  void _openEmergencySheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => EmergencySheet(
        onFindEmergencyDoctors: () {
          Navigator.of(ctx).pop();
          setState(() {
            _showEmergencyOnly = true;
            _currentNavIndex = 1; // Doctors view
          });
        },
        onOpenAISymptomCheck: () {
          Navigator.of(ctx).pop();
          _openAIAssistant(initialQuery: 'Emergency Triage: Acute severe symptoms');
        },
      ),
    );
  }

  void _openReceiptModal(AppointmentModel appointment) {
    AppointmentReceiptModal.show(context, appointment);
  }

  void _openFeedbackModal(AppointmentModel appointment) {
    FeedbackModal.show(
      context: context,
      doctorName: appointment.doctorName,
      doctorSpecialty: appointment.doctorSpecialty,
      appointmentId: appointment.id,
      onSubmit: (rating, comment) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(LucideIcons.star, color: Colors.white, size: 18),
                const SizedBox(width: 8),
                Expanded(
                  child: Text('Thank you! $rating-star review submitted for Dr. ${appointment.doctorName}.'),
                ),
              ],
            ),
            backgroundColor: AppColors.secondary,
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
      },
    );
  }

  void _openVitalsLog(String type) {
    VitalsLogModal.show(
      context: context,
      initialType: type,
      onSave: (savedType, val, notes) {
        setState(() {
          _patientVitals[savedType] = val;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(LucideIcons.activity, color: Colors.white, size: 18),
                const SizedBox(width: 8),
                Text('Recorded $val for ${savedType.toUpperCase()}'),
              ],
            ),
            backgroundColor: AppColors.secondary,
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        );
      },
    );
  }

  void _cancelAppointment(AppointmentModel appointment) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Confirm Cancellation?'),
        content: const Text('This will cancel your scheduled time slot and notify the clinic desk.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Keep Slot'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFEF4444)),
            onPressed: () async {
              Navigator.of(ctx).pop();
              setState(() {
                final index = _appointments.indexWhere((a) => a.id == appointment.id);
                if (index != -1) {
                  _appointments[index] = AppointmentModel(
                    id: appointment.id,
                    doctorId: appointment.doctorId,
                    doctorName: appointment.doctorName,
                    doctorSpecialty: appointment.doctorSpecialty,
                    clinicName: appointment.clinicName,
                    clinicAddress: appointment.clinicAddress,
                    city: appointment.city,
                    date: appointment.date,
                    timeSlot: appointment.timeSlot,
                    consultationType: appointment.consultationType,
                    patientName: appointment.patientName,
                    patientPhone: appointment.patientPhone,
                    problem: appointment.problem,
                    fee: appointment.fee,
                    status: 'Cancelled',
                    createdAt: appointment.createdAt,
                  );
                }
              });

              await PatientApiService.cancelAppointment(appointment.id);

              if (mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Appointment cancelled successfully'),
                    backgroundColor: Color(0xFFEF4444),
                  ),
                );
              }
            },
            child: const Text('Cancel Now', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  void _deleteAppointment(String id) async {
    setState(() {
      _appointments.removeWhere((a) => a.id == id);
    });
    await PatientApiService.deleteAppointment(id);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Record removed from history'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  void _saveProfileChanges() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: const Row(
          children: [
            Icon(LucideIcons.checkCircle2, color: Colors.white, size: 20),
            SizedBox(width: 10),
            Text('Profile saved successfully!', style: TextStyle(fontWeight: FontWeight.w700)),
          ],
        ),
        backgroundColor: const Color(0xFF10B981),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = _isDarkModeOverride ?? (Theme.of(context).brightness == Brightness.dark);

    return Scaffold(
      key: _scaffoldKey,
      backgroundColor: isDark ? const Color(0xFF020617) : const Color(0xFFF8FAFC),
      drawer: PatientDrawerMenu(
        onNavigateTab: (index) {
          Navigator.of(context).pop();
          _onNavTap(index);
        },
        onOpenAIModal: () {
          Navigator.of(context).pop();
          _openAIAssistant();
        },
        onOpenEmergency: () {
          Navigator.of(context).pop();
          _openEmergencySheet();
        },
      ),
      appBar: PatientNavbar(
        currentLanguage: _currentLanguage,
        onOpenDrawer: () => _scaffoldKey.currentState?.openDrawer(),
        onSelectLanguage: () => _showLanguagePicker(),
        onNavigateTab: (index) => _onNavTap(index),
      ),
      body: Stack(
        children: [
          Column(
            children: [
              // Sticky search & filter header (shown on Home, Doctors, Elite)
              if (_currentNavIndex <= 2) _buildStickyHeader(isDark),

              // Active View
              Expanded(
                child: Align(
                  alignment: Alignment.topCenter,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 1200),
                    child: SizedBox(
                      width: double.infinity,
                      child: _buildCurrentView(isDark),
                    ),
                  ),
                ),
              ),
            ],
          ),

          // Floating Action Buttons (Emergency + AI Assistant)
          Positioned(
            right: 18,
            bottom: 16,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Red Emergency Button - Circular with glowing pulse
                Tooltip(
                  message: 'Emergency 24/7',
                  child: InkWell(
                    onTap: _openEmergencySheet,
                    customBorder: const CircleBorder(),
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: AppColors.emergency,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.35),
                          width: 1.2,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.emergency.withValues(alpha: 0.45),
                            blurRadius: 14,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: const Center(
                        child: Icon(
                          LucideIcons.shieldAlert,
                          color: Colors.white,
                          size: 20,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),

                // Blue AI Assistant Button - Luminous static primary baby blue
                Tooltip(
                  message: 'DocLink AI Assistant',
                  child: InkWell(
                    onTap: () => _openAIAssistant(),
                    customBorder: const CircleBorder(),
                    child: Container(
                      width: 52,
                      height: 52,
                      decoration: BoxDecoration(
                        color: AppColors.primary,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.4),
                          width: 1.5,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.primary.withValues(alpha: 0.45),
                            blurRadius: 16,
                            offset: const Offset(0, 5),
                          ),
                        ],
                      ),
                      child: const Center(
                        child: Icon(
                          LucideIcons.bot,
                          color: Colors.white,
                          size: 26,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: PatientMobileTabBar(
        currentIndex: _currentNavIndex,
        onTabTap: _onNavTap,
      ),
    );
  }

  Widget _buildStickyHeader(bool isDark) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0B132B) : Colors.white,
        border: Border(
          bottom: BorderSide(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
            width: 1.0,
          ),
        ),
      ),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1200),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // 1. Modern App Search Bar
                _buildModernSearchBar(isDark),

                const SizedBox(height: 10),

                // 2. Favorable Filter Bar (Specialty, Nearby, Emergency, Reset)
                _buildModernFilterBar(isDark),

                // 3. Search Auto-Complete Suggestions Dropdown
                if (_showSearchSuggestions &&
                    _searchController.text.trim().isNotEmpty &&
                    _filteredDoctors.isNotEmpty)
                  _buildSearchSuggestionsDropdown(isDark),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// Modern, favorable healthcare app search bar
  Widget _buildModernSearchBar(bool isDark) {
    final strong = isDark ? Colors.white : AppColors.slate900;

    return Container(
      height: 50,
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF131D38) : Colors.white,
        borderRadius: BorderRadius.circular(25),
        border: Border.all(
          color: isDark ? const Color(0xFF2A3756) : const Color(0xFFE2E8F0),
          width: 1.2,
        ),
      ),
      child: Row(
        children: [
          const SizedBox(width: 8),
          // Search Icon Orb
          Container(
            width: 36,
            height: 36,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                colors: [Color(0xFF0084FF), Color(0xFF38B6FF)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
            ),
            child: const Center(
              child: Icon(LucideIcons.search, size: 16, color: Colors.white),
            ),
          ),
          const SizedBox(width: 10),
          // Input Field (no inner grey box/shade)
          Expanded(
            child: TextField(
              controller: _searchController,
              onTap: () {
                if (_searchController.text.trim().isNotEmpty) {
                  setState(() => _showSearchSuggestions = true);
                }
              },
              onChanged: (text) {
                setState(() {
                  _showSearchSuggestions = text.trim().isNotEmpty;
                });
              },
              onSubmitted: (query) {
                FocusScope.of(context).unfocus();
                setState(() => _showSearchSuggestions = false);
                final matches = _filteredDoctors;
                if (matches.length == 1) {
                  _openDoctorProfile(matches.first);
                }
              },
              style: TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: strong,
              ),
              decoration: InputDecoration(
                hintText: 'Search doctor, specialty, clinic, or symptom...',
                hintStyle: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  color: isDark ? AppColors.slate400 : AppColors.slate400,
                ),
                filled: false,
                fillColor: Colors.transparent,
                hoverColor: Colors.transparent,
                focusColor: Colors.transparent,
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                errorBorder: InputBorder.none,
                disabledBorder: InputBorder.none,
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(vertical: 10),
              ),
            ),
          ),
          if (_searchController.text.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: InkWell(
                onTap: () {
                  _searchController.clear();
                  setState(() => _showSearchSuggestions = false);
                },
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: Icon(LucideIcons.x, size: 13, color: AppColors.slate500),
                  ),
                ),
              ),
            ),
          // Action button inside search bar
          Padding(
            padding: const EdgeInsets.only(right: 6),
            child: InkWell(
              onTap: () {
                FocusScope.of(context).unfocus();
                setState(() => _showSearchSuggestions = false);
                _loadLiveDataFromBackend();
              },
              borderRadius: BorderRadius.circular(20),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF0084FF), Color(0xFF38B6FF)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Search',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: Colors.white,
                        letterSpacing: 0.2,
                      ),
                    ),
                    SizedBox(width: 4),
                    Icon(LucideIcons.arrowRight, size: 13, color: Colors.white),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Modern, favorable filter bar: Specialty, Nearby, and Emergency in proper visible order
  Widget _buildModernFilterBar(bool isDark) {
    final strong = isDark ? Colors.white : AppColors.slate900;
    final isSpecialtyActive = _selectedSpecialty != 'all';
    final isAnyFilterActive = isSpecialtyActive ||
        _showNearbyOnly ||
        _showEmergencyOnly ||
        _searchController.text.trim().isNotEmpty;

    return Row(
      children: [
        // 1. Specialty Dropdown Pill (Decreased width, 100% Pure Text)
        Expanded(
          flex: 8,
          child: Container(
            height: 36,
            padding: const EdgeInsets.symmetric(horizontal: 8),
            decoration: BoxDecoration(
              gradient: isSpecialtyActive
                  ? const LinearGradient(
                      colors: [Color(0xFF0084FF), Color(0xFF38B6FF)],
                    )
                  : null,
              color: isSpecialtyActive
                  ? null
                  : (isDark ? const Color(0xFF131D38) : Colors.white),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: isSpecialtyActive
                    ? const Color(0xFF0084FF)
                    : (isDark ? const Color(0xFF2A3756) : const Color(0xFFE2E8F0)),
                width: 1.2,
              ),
            ),
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                value: _selectedSpecialty,
                isExpanded: true,
                icon: Icon(
                  LucideIcons.chevronDown,
                  size: 12,
                  color: isSpecialtyActive ? Colors.white : AppColors.primary,
                ),
                isDense: true,
                dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                borderRadius: BorderRadius.circular(16),
                menuMaxHeight: 400,
                selectedItemBuilder: (BuildContext context) {
                  return kSpecialtyDescriptors.map((desc) {
                    final label = desc.key == 'all'
                        ? 'Specialties'
                        : desc.easyName;
                    return Row(
                      children: [
                        Icon(
                          LucideIcons.stethoscope,
                          size: 13,
                          color: isSpecialtyActive ? Colors.white : AppColors.primary,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            label,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: isSpecialtyActive ? FontWeight.w900 : FontWeight.w700,
                              color: isSpecialtyActive ? Colors.white : strong,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    );
                  }).toList();
                },
                items: kSpecialtyDescriptors.map((desc) {
                  final isSelected = desc.key == _selectedSpecialty;
                  return DropdownMenuItem<String>(
                    value: desc.key,
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            desc.key == 'all'
                                ? 'All Specialties'
                                : '${desc.easyName} (${desc.formalName})',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                              color: isSelected
                                  ? AppColors.primary
                                  : (isDark ? Colors.white : AppColors.slate800),
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (isSelected)
                          const Icon(LucideIcons.check, size: 14, color: AppColors.primary),
                      ],
                    ),
                  );
                }).toList(),
                onChanged: (val) {
                  if (val != null) {
                    setState(() {
                      _selectedSpecialty = val;
                    });
                    _loadLiveDataFromBackend();
                  }
                },
              ),
            ),
          ),
        ),
        const SizedBox(width: 6),

        // 2. Nearby Toggle Pill
        Expanded(
          flex: 6,
          child: InkWell(
            onTap: _handleNearbyTapped,
            borderRadius: BorderRadius.circular(18),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              height: 36,
              padding: const EdgeInsets.symmetric(horizontal: 6),
              decoration: BoxDecoration(
                gradient: _showNearbyOnly
                    ? const LinearGradient(
                        colors: [Color(0xFF0084FF), Color(0xFF38B6FF)],
                      )
                    : null,
                color: _showNearbyOnly
                    ? null
                    : (isDark ? const Color(0xFF131D38) : Colors.white),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: _showNearbyOnly
                      ? const Color(0xFF0084FF)
                      : (isDark ? const Color(0xFF2A3756) : const Color(0xFFE2E8F0)),
                  width: 1.2,
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  if (_isLocatingNearby) ...[
                    const SizedBox(
                      width: 11,
                      height: 11,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                    ),
                    const SizedBox(width: 3),
                  ] else ...[
                    Icon(
                      LucideIcons.mapPin,
                      size: 13,
                      color: _showNearbyOnly ? Colors.white : AppColors.primary,
                    ),
                    const SizedBox(width: 3),
                  ],
                  Flexible(
                    child: Text(
                      _showNearbyOnly ? '≤2km' : 'Nearby',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: _showNearbyOnly ? Colors.white : strong,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(width: 6),

        // 3. Emergency Filter Pill
        Expanded(
          flex: 7,
          child: InkWell(
            onTap: () {
              setState(() {
                _showEmergencyOnly = !_showEmergencyOnly;
              });
              _loadLiveDataFromBackend();
            },
            borderRadius: BorderRadius.circular(18),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              height: 36,
              padding: const EdgeInsets.symmetric(horizontal: 6),
              decoration: BoxDecoration(
                gradient: _showEmergencyOnly
                    ? const LinearGradient(
                        colors: [Color(0xFFEF4444), Color(0xFFDC2626)],
                      )
                    : null,
                color: _showEmergencyOnly
                    ? null
                    : (isDark ? const Color(0xFF131D38) : Colors.white),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: _showEmergencyOnly ? const Color(0xFFEF4444) : const Color(0xFFFCA5A5),
                  width: 1.2,
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    LucideIcons.shieldAlert,
                    size: 13,
                    color: _showEmergencyOnly ? Colors.white : AppColors.red600,
                  ),
                  const SizedBox(width: 3),
                  Flexible(
                    child: Text(
                      'Emergency',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.1,
                        color: _showEmergencyOnly ? Colors.white : AppColors.red600,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),

        // 4. Reset Filters Button
        if (isAnyFilterActive) ...[
          const SizedBox(width: 5),
          InkWell(
            onTap: () {
              setState(() {
                _searchController.clear();
                _selectedSpecialty = 'all';
                _showNearbyOnly = false;
                _showEmergencyOnly = false;
                _showSearchSuggestions = false;
              });
              _loadLiveDataFromBackend();
            },
            borderRadius: BorderRadius.circular(18),
            child: Container(
              height: 36,
              padding: const EdgeInsets.symmetric(horizontal: 7),
              decoration: BoxDecoration(
                color: const Color(0xFFEF4444).withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFFEF4444).withValues(alpha: 0.3), width: 1.2),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(LucideIcons.rotateCcw, size: 12, color: Color(0xFFEF4444)),
                  SizedBox(width: 3),
                  Text(
                    'Reset',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFFEF4444),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }

  /// Live Search Suggestions Dropdown Card
  Widget _buildSearchSuggestionsDropdown(bool isDark) {
    return Container(
      margin: const EdgeInsets.only(top: 8),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF131D38) : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? const Color(0xFF2A3756) : AppColors.slate200,
        ),
        boxShadow: AppColors.shadowElevated,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: _filteredDoctors.take(4).map((doc) {
            return InkWell(
              onTap: () {
                FocusScope.of(context).unfocus();
                setState(() {
                  _searchController.text = doc.name;
                  _showSearchSuggestions = false;
                });
                _openDoctorProfile(doc);
              },
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                child: Row(
                  children: [
                    Container(
                      width: 32,
                      height: 32,
                      decoration: BoxDecoration(
                        color: AppColors.primary.withValues(alpha: 0.12),
                        shape: BoxShape.circle,
                      ),
                      child: Center(
                        child: Text(
                          doc.initials,
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Dr. ${doc.name}',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                              color: isDark ? Colors.white : AppColors.slate800,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          Text(
                            '${doc.specialty} • ${doc.city}${doc.distance != null ? ' (${doc.distance!.toStringAsFixed(1)} km)' : ''}',
                            style: const TextStyle(
                              fontSize: 10,
                              color: AppColors.slate400,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.primary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'View Profile',
                            style: TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w800,
                              color: AppColors.primary,
                            ),
                          ),
                          SizedBox(width: 3),
                          Icon(LucideIcons.chevronRight, size: 11, color: AppColors.primary),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }


  Widget _buildCurrentView(bool isDark) {
    switch (_currentNavIndex) {
      case 0:
        return _buildHomeView(isDark);
      case 1:
        return _buildDoctorsView(isDark);
      case 2:
        return _buildEliteView(isDark);
      case 3:
        return _buildAppointmentsView(isDark);
      case 4:
        return _buildProfileView(isDark);
      default:
        return _buildHomeView(isDark);
    }
  }

  // ==========================================
  // VIEW 0: HOME
  // ==========================================
  Widget _buildHomeView(bool isDark) {
    final filtered = _filteredDoctors;

    return RefreshIndicator(
      onRefresh: _loadLiveDataFromBackend,
      color: const Color(0xFF38B6FF),
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.only(bottom: 120),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. AI Disease Detector Hero Card
            DoctorDiscoveryHero(
              onOpenAIModal: (symptom) => _openAIAssistant(initialQuery: symptom),
              onStartChat: _openChatDrawer,
            ),


            // 3. Quick Action Help Cards (4 cards)
            QuickHelpCards(
              onAskAllDoctors: _openQuestionBoard,
              onChatWithDoctor: _openChatDrawer,
              onLiveTeleconsult: () {
                setState(() {
                  _selectedSpecialty = 'all';
                  _currentNavIndex = 1;
                });
              },
            ),

            // 4. Common Diseases & Health Conditions Explorer (Realistic 3D Medical Images)
            DiseaseConditionSection(
              selectedSpecialty: _selectedSpecialty,
              onSelectSpecialty: (specialty) {
                setState(() {
                  _selectedSpecialty = specialty;
                });
                _loadLiveDataFromBackend();
              },
              onClearFilter: () {
                setState(() {
                  _selectedSpecialty = 'all';
                });
                _loadLiveDataFromBackend();
              },
            ),

            // 5. Elite Top Choice Carousel
            EliteCarousel(
              eliteDoctors: _filteredEliteDoctors,
              onBookDoctor: (doctor) => _openBookingModal(doctor),
              onViewProfile: (doctor) => _openDoctorProfile(doctor),
            ),

            // 6. Available Specialists Directory
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 24, 16, 12),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 4,
                        height: 20,
                        decoration: BoxDecoration(
                          color: const Color(0xFF38B6FF),
                          borderRadius: BorderRadius.circular(2),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'AVAILABLE SPECIALISTS',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.8,
                          color: isDark ? Colors.white : AppColors.slate900,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFF38B6FF).withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          '${filtered.length}',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            color: Color(0xFF38B6FF),
                          ),
                        ),
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: () => _onNavTap(1),
                    child: const Text(
                      'VIEW ALL',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF38B6FF),
                        letterSpacing: 1,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            if (_showNearbyOnly)
              Container(
                margin: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: isDark
                        ? [const Color(0xFF0F2537), const Color(0xFF1E293B)]
                        : [const Color(0xFFEFF6FF), const Color(0xFFF0FDF4)],
                  ),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: AppColors.primary.withValues(alpha: 0.3),
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: AppColors.primary,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Icon(LucideIcons.navigation, size: 14, color: Colors.white),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'NEARBY SPECIALISTS • WITHIN 2 KM (2000M)',
                            style: TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                              color: AppColors.primary,
                            ),
                          ),
                          Text(
                            filtered.isNotEmpty
                                ? '${filtered.length} doctors within 2 km of your location (closest first)'
                                : 'No doctors found within 2,000 meters',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: isDark ? AppColors.slate300 : AppColors.slate700,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(LucideIcons.x, size: 16, color: AppColors.slate400),
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                      onPressed: () {
                        setState(() => _showNearbyOnly = false);
                      },
                    ),
                  ],
                ),
              ),

            if (_isLoadingDoctors)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(40),
                  child: CircularProgressIndicator(color: Color(0xFF38B6FF)),
                ),
              )
            else if (filtered.isEmpty)
              _buildEmptyDoctorState(isDark)
            else
              ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: (_showNearbyOnly || _showEmergencyOnly || _selectedSpecialty != 'all' || _searchController.text.isNotEmpty)
                    ? filtered.length
                    : (filtered.length > 4 ? 4 : filtered.length),
                itemBuilder: (context, index) {
                  final doctor = filtered[index];
                  return RepaintBoundary(
                    key: ValueKey('home_doc_${doctor.id}'),
                    child: WebDoctorCard(
                      doctor: doctor,
                      onBook: () => _openBookingModal(doctor),
                      onViewProfile: () => _openDoctorProfile(doctor),
                    ),
                  );
                },
              ),
          ],
        ),
      ),
    );
  }

  // ==========================================
  // VIEW 1: DOCTORS DIRECTORY (VIRTUALIZED)
  // ==========================================
  Widget _buildDoctorsView(bool isDark) {
    final filtered = _filteredDoctors;

    if (_isLoadingDoctors) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(40),
          child: CircularProgressIndicator(color: Color(0xFF38B6FF)),
        ),
      );
    }

    if (filtered.isEmpty) {
      return RefreshIndicator(
        onRefresh: () => _loadLiveDataFromBackend(forceRefresh: true),
        color: const Color(0xFF38B6FF),
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          child: _buildEmptyDoctorState(isDark),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () => _loadLiveDataFromBackend(forceRefresh: true),
      color: const Color(0xFF38B6FF),
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Web subtitle: `text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]`.
                      Text(
                        'CLINICAL SPECIALIST DIRECTORY',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 2.7,
                          color: isDark ? AppColors.slate400 : AppColors.slate400,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${filtered.length} Doctors Available',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.8,
                          color: isDark ? Colors.white : AppColors.slate900,
                        ),
                      ),
                    ],
                  ),
                  if (_showEmergencyOnly || _showNearbyOnly || _selectedSpecialty != 'all' || _searchController.text.isNotEmpty)
                    TextButton.icon(
                      onPressed: () {
                        setState(() {
                          _showEmergencyOnly = false;
                          _showNearbyOnly = false;
                          _selectedSpecialty = 'all';
                          _searchController.clear();
                          _recomputeFilteredDoctors();
                        });
                      },
                      icon: const Icon(LucideIcons.rotateCcw, size: 14),
                      label: const Text('Reset', style: TextStyle(fontSize: 12)),
                    ),
                ],
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            sliver: SliverList.builder(
              itemCount: filtered.length,
              itemBuilder: (context, index) {
                final doctor = filtered[index];
                return RepaintBoundary(
                  key: ValueKey('doc_${doctor.id}'),
                  child: WebDoctorCard(
                    doctor: doctor,
                    onBook: () => _openBookingModal(doctor),
                    onViewProfile: () => _openDoctorProfile(doctor),
                  ),
                );
              },
            ),
          ),
          const SliverPadding(
            padding: EdgeInsets.only(bottom: 120),
          ),
        ],
      ),
    );
  }

  // ==========================================
  // VIEW 2: ELITE (TOP CHOICE)
  // ==========================================
  Widget _buildEliteView(bool isDark) {
    final eliteDocs = _eliteDoctors.isNotEmpty
        ? _eliteDoctors
        : _doctors.where((d) => d.isElite || d.rating >= 4.8).toList();

    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Banner with Gold/Amber Theme
                Container(
                  padding: const EdgeInsets.all(22),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFFF59E0B), Color(0xFFD97706)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(24),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFFF59E0B).withValues(alpha: 0.3),
                        blurRadius: 18,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: const Row(
                              children: [
                                Icon(LucideIcons.crown, color: Color(0xFFF59E0B), size: 14),
                                SizedBox(width: 5),
                                Text(
                                  'OUR TOP CHOICE',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 1.2,
                                    color: Color(0xFFD97706),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Spacer(),
                          const Icon(LucideIcons.sparkles, color: Colors.white, size: 22),
                        ],
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'Medical Experts of Distinction',
                        style: TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                          letterSpacing: -0.5,
                        ),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Only doctors reaching the highest levels of patient satisfaction and clinical excellence are featured here. Guaranteed quality care for your family.',
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.white,
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 22),

                // Web micro-label recipe: `text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]`.
                Text(
                  'FEATURED SPECIALISTS (${eliteDocs.length})',
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 2.7,
                    color: isDark ? AppColors.slate400 : AppColors.slate400,
                  ),
                ),
                const SizedBox(height: 14),
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          sliver: SliverList.builder(
            itemCount: eliteDocs.length,
            itemBuilder: (context, index) {
              final doc = eliteDocs[index];
              return RepaintBoundary(
                key: ValueKey('elite_${doc.id}'),
                child: WebDoctorCard(
                  doctor: doc,
                  onBook: () => _openBookingModal(doc),
                  onViewProfile: () => _openDoctorProfile(doc),
                ),
              );
            },
          ),
        ),
        const SliverPadding(
          padding: EdgeInsets.only(bottom: 120),
        ),
      ],
    );
  }

  // ==========================================
  // VIEW 3: APPOINTMENTS
  // ==========================================
  Widget _buildAppointmentsView(bool isDark) {
    final list = _filteredAppointments;

    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        RichText(
                          text: TextSpan(
                            text: 'My ',
                            style: TextStyle(
                              fontSize: 24,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -0.5,
                              color: isDark ? Colors.white : AppColors.slate900,
                            ),
                            children: const [
                              TextSpan(
                                text: 'Appointments',
                                style: TextStyle(color: AppColors.primary),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'View your visit records and official receipts',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                            color: isDark ? AppColors.slate400 : AppColors.slate500,
                          ),
                        ),
                      ],
                    ),
                    ElevatedButton.icon(
                      onPressed: () => _onNavTap(1),
                      icon: const Icon(LucideIcons.plus, size: 14),
                      label: const Text(
                        'Book New',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Status Filter Tabs
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: ['All', 'Confirmed', 'Pending', 'Completed', 'Cancelled'].map((status) {
                      final isSelected = _appointmentFilter == status;
                      return GestureDetector(
                        onTap: () => setState(() => _appointmentFilter = status),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          margin: const EdgeInsets.only(right: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? AppColors.primary
                                : (isDark ? AppColors.slate800 : AppColors.slate100),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            status,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.3,
                              color: isSelected
                                  ? Colors.white
                                  : (isDark ? AppColors.slate400 : AppColors.slate500),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 16),
              ],
            ),
          ),
        ),

        if (_isLoadingAppointments)
          const SliverToBoxAdapter(
            child: Center(
              child: Padding(
                padding: EdgeInsets.all(40),
                child: CircularProgressIndicator(color: Color(0xFF38B6FF)),
              ),
            ),
          )
        else if (list.isEmpty)
          SliverToBoxAdapter(
            child: _buildEmptyAppointmentsState(isDark),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            sliver: SliverList.builder(
              itemCount: list.length,
              itemBuilder: (context, index) {
                final app = list[index];
                return RepaintBoundary(
                  key: ValueKey('app_${app.id}'),
                  child: _buildAppointmentCard(app, isDark),
                );
              },
            ),
          ),

        const SliverPadding(
          padding: EdgeInsets.only(bottom: 120),
        ),
      ],
    );
  }

  Widget _buildAppointmentCard(AppointmentModel app, bool isDark) {
    Color statusColor;
    IconData statusIcon;

    switch (app.status) {
      case 'Confirmed':
        statusColor = AppColors.secondary;
        statusIcon = LucideIcons.checkCircle;
        break;
      case 'Pending':
        statusColor = const Color(0xFFF59E0B);
        statusIcon = LucideIcons.clock;
        break;
      case 'Completed':
        statusColor = AppColors.primary;
        statusIcon = LucideIcons.fileText;
        break;
      default:
        statusColor = const Color(0xFFEF4444);
        statusIcon = LucideIcons.xCircle;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
        ),
        boxShadow: AppColors.shadowSoft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Doctor & Status Header
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      app.doctorName,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.3,
                        color: isDark ? Colors.white : AppColors.slate900,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      app.doctorSpecialty,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: AppColors.primary,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(statusIcon, color: statusColor, size: 13),
                    const SizedBox(width: 5),
                    Text(
                      app.status.toUpperCase(),
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        color: statusColor,
                        letterSpacing: 0.8,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),
          const Divider(height: 1),
          const SizedBox(height: 12),

          // Date, Time & Clinic
          Row(
            children: [
              const Icon(LucideIcons.calendar, size: 14, color: AppColors.slate400),
              const SizedBox(width: 8),
              Text(
                '${app.date} • ${app.timeSlot}',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: isDark ? AppColors.slate200 : AppColors.slate800,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              const Icon(LucideIcons.mapPin, size: 14, color: AppColors.slate400),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '${app.clinicName}, ${app.city}',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: isDark ? AppColors.slate300 : AppColors.slate700,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),

          // Real-time Queue Progress (Confirmed Appointments)
          if (app.status == 'Confirmed') ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF0F2537) : const Color(0xFFF0FDF4),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: AppColors.secondary.withValues(alpha: 0.3),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 7,
                            height: 7,
                            decoration: const BoxDecoration(
                              color: AppColors.secondary,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 6),
                          const Text(
                            'CONFIRMED • READY FOR VISIT',
                            style: TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                              color: AppColors.secondary,
                            ),
                          ),
                        ],
                      ),
                      const Text(
                        'Queue #3 • ~15m wait',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: AppColors.primary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: 0.65,
                      backgroundColor: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
                      valueColor: const AlwaysStoppedAnimation<Color>(AppColors.secondary),
                      minHeight: 5,
                    ),
                  ),
                ],
              ),
            ),
          ],

          // Completed Session Banner
          if (app.status == 'Completed') ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF132035) : const Color(0xFFF0F9FF),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: AppColors.primary.withValues(alpha: 0.3),
                ),
              ),
              child: const Row(
                children: [
                  Icon(LucideIcons.checkCircle2, color: AppColors.primary, size: 14),
                  SizedBox(width: 8),
                  Text(
                    'Session Completed • Medical Report Ready',
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      color: AppColors.primary,
                    ),
                  ),
                ],
              ),
            ),
          ],

          // Pending Session Banner
          if (app.status == 'Pending') ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: isDark ? const Color(0xFF2A1F0D) : const Color(0xFFFEF3C7),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: const Color(0xFFF59E0B).withValues(alpha: 0.3),
                ),
              ),
              child: const Row(
                children: [
                  Icon(LucideIcons.clock, color: Color(0xFFF59E0B), size: 14),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Awaiting doctor acceptance • Receipt ready on confirm',
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFFB45309),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 14),

          // Action Buttons based on status
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              if (app.status == 'Confirmed') ...[
                ElevatedButton.icon(
                  onPressed: () => _openReceiptModal(app),
                  icon: const Icon(LucideIcons.receipt, size: 13),
                  label: const Text(
                    'View Receipt',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.5,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: isDark ? Colors.white : AppColors.slate900,
                    foregroundColor: isDark ? AppColors.slate900 : Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
                const SizedBox(width: 10),
                TextButton(
                  onPressed: () => _cancelAppointment(app),
                  child: const Text(
                    'Cancel Slot',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: AppColors.emergency,
                    ),
                  ),
                ),
              ] else if (app.status == 'Completed') ...[
                OutlinedButton.icon(
                  onPressed: () => _openReceiptModal(app),
                  icon: const Icon(LucideIcons.receipt, size: 13),
                  label: const Text(
                    'Receipt',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800),
                  ),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: isDark ? Colors.white : AppColors.slate900,
                    side: BorderSide(color: isDark ? AppColors.slate600 : AppColors.slate300),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
                const SizedBox(width: 8),
                ElevatedButton.icon(
                  onPressed: () => _openFeedbackModal(app),
                  icon: const Icon(LucideIcons.star, size: 13, color: Colors.white),
                  label: const Text(
                    'Rate Doctor',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton(
                  onPressed: () => _deleteAppointment(app.id),
                  icon: const Icon(LucideIcons.trash2, size: 14, color: AppColors.slate400),
                  tooltip: 'Delete from history',
                ),
              ] else if (app.status == 'Pending') ...[
                OutlinedButton(
                  onPressed: () => _cancelAppointment(app),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.emergency,
                    side: const BorderSide(color: AppColors.emergency),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: const Text(
                    'Cancel Booking',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
              ] else ...[
                TextButton.icon(
                  onPressed: () => _deleteAppointment(app.id),
                  icon: const Icon(LucideIcons.trash2, size: 13, color: AppColors.slate400),
                  label: const Text(
                    'Remove from History',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: AppColors.slate400,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  // ==========================================
  // VIEW 4: PROFILE
  // ==========================================
  Widget _buildProfileView(bool isDark) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // User Card
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(
                color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
              ),
              boxShadow: AppColors.shadowDeep,
            ),
            child: Row(
              children: [
                Stack(
                  children: [
                    Container(
                      width: 72,
                      height: 72,
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [AppColors.primary, Color(0xFF0072CE)],
                        ),
                        shape: BoxShape.circle,
                        boxShadow: AppColors.shadowModal,
                      ),
                      child: const Center(
                        child: Text(
                          'MI',
                          style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ),
                    Positioned(
                      right: 0,
                      bottom: 0,
                      child: Container(
                        padding: const EdgeInsets.all(7),
                        decoration: BoxDecoration(
                          color: AppColors.secondary,
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: isDark ? AppColors.slate900 : Colors.white,
                            width: 2,
                          ),
                        ),
                        child: const Icon(LucideIcons.camera, size: 14, color: Colors.white),
                      ),
                    ),
                  ],
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _nameController.text,
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.4,
                          color: isDark ? Colors.white : AppColors.slate900,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        _emailController.text,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: AppColors.slate400,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppColors.secondary.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '$_userCity • Verified Patient',
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.3,
                            color: AppColors.secondary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // HEALTH VITALS QUICK BAR (Clinical Guardian)
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'HEALTH VITALS & BIOMARKERS',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.2,
                  color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                ),
              ),
              InkWell(
                onTap: () => _openVitalsLog('bp'),
                borderRadius: BorderRadius.circular(8),
                child: const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                  child: Row(
                    children: [
                      Icon(LucideIcons.plus, size: 13, color: AppColors.primary),
                      SizedBox(width: 4),
                      Text(
                        'LOG VITAL',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w900,
                          color: AppColors.primary,
                          letterSpacing: 0.5,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Vitals 4-Card Grid
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 2.1,
            children: [
              _buildVitalQuickCard(
                type: 'bp',
                title: 'Blood Pressure',
                value: _patientVitals['bp'] ?? '120/80',
                unit: 'mmHg',
                status: 'Optimal',
                icon: LucideIcons.activity,
                accentColor: const Color(0xFF38B6FF),
                isDark: isDark,
              ),
              _buildVitalQuickCard(
                type: 'sugar',
                title: 'Blood Sugar',
                value: _patientVitals['sugar'] ?? '95',
                unit: 'mg/dL',
                status: 'Normal',
                icon: LucideIcons.droplets,
                accentColor: AppColors.secondary,
                isDark: isDark,
              ),
              _buildVitalQuickCard(
                type: 'heart',
                title: 'Heart Rate',
                value: _patientVitals['heart'] ?? '72',
                unit: 'BPM',
                status: 'Resting',
                icon: LucideIcons.heartPulse,
                accentColor: const Color(0xFFEF4444),
                isDark: isDark,
              ),
              _buildVitalQuickCard(
                type: 'spo2',
                title: 'Oxygen (SpO2)',
                value: _patientVitals['spo2'] ?? '99',
                unit: '%',
                status: 'Normal',
                icon: LucideIcons.wind,
                accentColor: const Color(0xFFF59E0B),
                isDark: isDark,
              ),
            ],
          ),

          const SizedBox(height: 24),

          // APPEARANCE SETTINGS SECTION
          Text(
            'APPEARANCE & THEME',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.2,
              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
            ),
          ),
          const SizedBox(height: 10),

          Container(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
              ),
              boxShadow: AppColors.shadowSoft,
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: isDark
                            ? AppColors.primary.withValues(alpha: 0.15)
                            : const Color(0xFFFEF3C7),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Icon(
                        isDark ? LucideIcons.moon : LucideIcons.sun,
                        color: isDark ? AppColors.primary : const Color(0xFFD97706),
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Theme Mode',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: isDark ? Colors.white : AppColors.slate900,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Currently: ${isDark ? 'Dark Theme' : 'Light Theme'}',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: isDark ? AppColors.primary : const Color(0xFFD97706),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                // Smooth Theme Toggle Switch
                GestureDetector(
                  onTap: () {
                    setState(() {
                      _isDarkModeOverride = !isDark;
                    });
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 250),
                    width: 58,
                    height: 32,
                    padding: const EdgeInsets.all(3),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(20),
                      color: isDark ? AppColors.primary : const Color(0xFFCBD5E1),
                    ),
                    child: AnimatedAlign(
                      duration: const Duration(milliseconds: 250),
                      alignment: isDark ? Alignment.centerRight : Alignment.centerLeft,
                      child: Container(
                        width: 26,
                        height: 26,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white,
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black26,
                              blurRadius: 4,
                              offset: Offset(0, 1),
                            ),
                          ],
                        ),
                        child: Icon(
                          isDark ? LucideIcons.moon : LucideIcons.sun,
                          size: 14,
                          color: isDark ? AppColors.primary : const Color(0xFFD97706),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // Guest Banner (if browsing as guest)
          if (_isGuest)
            Container(
              margin: const EdgeInsets.only(bottom: 20),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AppColors.primary.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: AppColors.primary.withValues(alpha: 0.3),
                  width: 1.5,
                ),
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.info, color: AppColors.primary, size: 24),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'You are browsing as a guest',
                          style: TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 12,
                            letterSpacing: 0.8,
                            color: AppColors.infoText,
                          ),
                        ),
                        SizedBox(height: 2),
                        Text(
                          'Log in or sign up to save medical history and manage visits.',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: AppColors.slate500,
                          ),
                        ),
                      ],
                    ),
                  ),
                  ElevatedButton(
                    onPressed: () => context.go('/patient/login'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF38B6FF),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: const Text('Sign In', style: TextStyle(fontSize: 11)),
                  ),
                ],
              ),
            ),

          // Personal Details Section
          Text(
            'PERSONAL DETAILS',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.2,
              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
            ),
          ),
          const SizedBox(height: 10),

          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(
                color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
              ),
              boxShadow: AppColors.shadowCard,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildProfileField(
                  label: 'Full Name',
                  controller: _nameController,
                  icon: LucideIcons.user,
                  isDark: isDark,
                ),
                const SizedBox(height: 16),
                _buildProfileField(
                  label: 'Phone Number',
                  controller: _phoneController,
                  icon: LucideIcons.phone,
                  isDark: isDark,
                ),
                const SizedBox(height: 16),

                // City Selector
                Text(
                  'City / Location',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.3,
                    color: isDark ? AppColors.slate300 : AppColors.slate700,
                  ),
                ),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(
                    color: isDark ? AppColors.slate800 : AppColors.slate50,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: isDark ? AppColors.slate700 : AppColors.cardBorderLight,
                    ),
                    boxShadow: AppColors.shadowSoft,
                  ),
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      value: _userCity,
                      isExpanded: true,
                      dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                      items: _pakistaniCities.map((city) {
                        return DropdownMenuItem(value: city, child: Text(city));
                      }).toList(),
                      onChanged: (val) {
                        if (val != null) setState(() => _userCity = val);
                      },
                    ),
                  ),
                ),

                const SizedBox(height: 16),

                // Gender & Blood Group Row
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Gender',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.3,
                              color: isDark ? AppColors.slate300 : AppColors.slate700,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate800 : AppColors.slate50,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: isDark ? AppColors.slate700 : AppColors.cardBorderLight,
                              ),
                              boxShadow: AppColors.shadowSoft,
                            ),
                            child: DropdownButtonHideUnderline(
                              child: DropdownButton<String>(
                                value: _selectedGender,
                                isExpanded: true,
                                dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                                items: ['Male', 'Female', 'Other'].map((g) {
                                  return DropdownMenuItem(value: g, child: Text(g));
                                }).toList(),
                                onChanged: (val) {
                                  if (val != null) setState(() => _selectedGender = val);
                                },
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Blood Group',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.3,
                              color: isDark ? AppColors.slate300 : AppColors.slate700,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate800 : AppColors.slate50,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: isDark ? AppColors.slate700 : AppColors.cardBorderLight,
                              ),
                              boxShadow: AppColors.shadowSoft,
                            ),
                            child: DropdownButtonHideUnderline(
                              child: DropdownButton<String>(
                                value: _selectedBloodGroup,
                                isExpanded: true,
                                dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                                items: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) {
                                  return DropdownMenuItem(value: b, child: Text(b));
                                }).toList(),
                                onChanged: (val) {
                                  if (val != null) setState(() => _selectedBloodGroup = val);
                                },
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Save Changes Button
                SizedBox(
                  width: double.infinity,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF38B6FF), Color(0xFF0F172A)],
                        begin: Alignment.centerLeft,
                        end: Alignment.centerRight,
                      ),
                      borderRadius: BorderRadius.circular(20),
                      border: const Border(
                        bottom: BorderSide(color: Color(0x33000000), width: 4),
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF38B6FF).withValues(alpha: 0.35),
                          offset: const Offset(0, 10),
                          blurRadius: 25,
                          spreadRadius: -5,
                        ),
                      ],
                    ),
                    child: ElevatedButton(
                      onPressed: _saveProfileChanges,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.transparent,
                        foregroundColor: Colors.white,
                        shadowColor: Colors.transparent,
                        surfaceTintColor: Colors.transparent,
                        elevation: 0,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(20),
                        ),
                      ),
                      child: const Text(
                        'SAVE PROFILE CHANGES',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // Settings Section
          Text(
            'PREFERENCES & SECURITY',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.2,
              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
            ),
          ),
          const SizedBox(height: 10),

          Container(
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(
                color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
              ),
              boxShadow: AppColors.shadowSoft,
            ),
            child: Column(
              children: [
                _buildMenuRow(
                  icon: LucideIcons.server,
                  title: 'Server & Data Connectivity',
                  trailing: PatientApiService.isStandaloneMode
                      ? 'Standalone'
                      : (PatientApiService.isServerReachable ? 'Live Online' : 'Standalone'),
                  onTap: () => _showServerSettingsDialog(isDark),
                  isDark: isDark,
                ),
                const Divider(height: 1),
                _buildMenuRow(
                  icon: LucideIcons.globe,
                  title: 'Language',
                  trailing: _currentLanguage == 'EN' ? 'English' : (_currentLanguage == 'UR' ? 'اردو' : 'سنڌي'),
                  onTap: _showLanguagePicker,
                  isDark: isDark,
                ),
                const Divider(height: 1),
                _buildMenuRow(
                  icon: LucideIcons.shieldCheck,
                  title: 'Medical Records & Privacy',
                  trailing: 'Encrypted',
                  onTap: () {},
                  isDark: isDark,
                ),
                const Divider(height: 1),
                _buildMenuRow(
                  icon: LucideIcons.logOut,
                  title: 'Sign Out',
                  titleColor: const Color(0xFFEF4444),
                  onTap: () => context.go('/patient/login'),
                  isDark: isDark,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVitalQuickCard({
    required String type,
    required String title,
    required String value,
    required String unit,
    required String status,
    required IconData icon,
    required Color accentColor,
    required bool isDark,
  }) {
    return InkWell(
      onTap: () => _openVitalsLog(type),
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
          ),
          boxShadow: AppColors.shadowSoft,
        ),
        child: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: accentColor.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: accentColor, size: 16),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      color: isDark ? AppColors.slate400 : AppColors.slate500,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 2),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.baseline,
                    textBaseline: TextBaseline.alphabetic,
                    children: [
                      Text(
                        value,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          color: isDark ? Colors.white : AppColors.slate900,
                        ),
                      ),
                      const SizedBox(width: 3),
                      Text(
                        unit,
                        style: const TextStyle(
                          fontSize: 8.5,
                          fontWeight: FontWeight.w700,
                          color: AppColors.slate400,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildProfileField({
    required String label,
    required TextEditingController controller,
    required IconData icon,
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
            letterSpacing: 0.3,
            color: isDark ? AppColors.slate300 : AppColors.slate700,
          ),
        ),
        const SizedBox(height: 6),
        Container(
          height: 48,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate800 : AppColors.slate50,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isDark ? AppColors.slate700 : AppColors.cardBorderLight,
            ),
            boxShadow: AppColors.shadowSoft,
          ),
          child: Row(
            children: [
              Icon(icon, size: 16, color: const Color(0xFF94A3B8)),
              const SizedBox(width: 10),
              Expanded(
                child: TextField(
                  controller: controller,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: isDark ? AppColors.slate200 : AppColors.slate800,
                  ),
                  decoration: const InputDecoration(
                    border: InputBorder.none,
                    isDense: true,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildMenuRow({
    required IconData icon,
    required String title,
    String? trailing,
    Color? titleColor,
    required VoidCallback onTap,
    required bool isDark,
  }) {
    return Material(
      color: Colors.transparent,
      child: ListTile(
        onTap: onTap,
        leading: Icon(icon, size: 18, color: titleColor ?? const Color(0xFF38B6FF)),
        title: Text(
          title,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: titleColor ?? (isDark ? Colors.white : const Color(0xFF0F172A)),
          ),
        ),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (trailing != null)
              Text(
                trailing,
                style: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
              ),
            const SizedBox(width: 4),
            const Icon(LucideIcons.chevronRight, size: 14, color: Color(0xFF94A3B8)),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyDoctorState(bool isDark) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(40),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 68,
              height: 68,
              decoration: BoxDecoration(
                color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: const Icon(LucideIcons.searchX, color: Color(0xFF38B6FF), size: 32),
            ),
            const SizedBox(height: 16),
            Builder(
              builder: (context) {
                if (_showNearbyOnly) {
                  return Column(
                    children: [
                      Text(
                        'No doctors within 2 km (2000m)',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
                        ),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'No verified doctors were found within 2,000 meters of your location. Try expanding your search to view all doctors in $_userCity.',
                        style: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
                        textAlign: TextAlign.center,
                      ),
                    ],
                  );
                }

                final query = _searchController.text.trim();
                final knownSpecialties = _specialties.where((s) => s != 'all').toList();
                final isSpecSearch = query.length >= 2 && isLikelySpecialtySearch(query, knownSpecialties);
                final emptySpecialtyLabel = isSpecSearch ? getMatchingSpecialtyLabel(query, knownSpecialties) : '';

                return Column(
                  children: [
                    Text(
                      isSpecSearch
                          ? 'No doctors found for "$emptySpecialtyLabel"'
                          : 'No matching specialists found',
                      style: TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                        color: isDark ? Colors.white : const Color(0xFF0F172A),
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      isSpecSearch
                          ? 'Try a different specialty, check spelling, or browse all doctors below.'
                          : 'Try searching for another condition, specialty or city.',
                      style: const TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
                      textAlign: TextAlign.center,
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: 18),
            ElevatedButton(
              onPressed: () {
                setState(() {
                  _searchController.clear();
                  _selectedSpecialty = 'all';
                  _showEmergencyOnly = false;
                  _showNearbyOnly = false;
                });
                _loadLiveDataFromBackend();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF38B6FF),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              child: const Text('Reset All Filters'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyAppointmentsState(bool isDark) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 40),
        child: Column(
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: const Icon(LucideIcons.calendarDays, color: Color(0xFF38B6FF), size: 34),
            ),
            const SizedBox(height: 16),
            Text(
              'No Appointments Yet',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w700,
                color: isDark ? AppColors.slate500 : AppColors.slate400,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Book consultations with top-rated verified doctors across Pakistan.',
              style: TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 18),
            ElevatedButton.icon(
              onPressed: () => _onNavTap(1),
              icon: const Icon(LucideIcons.search, size: 16),
              label: const Text(
                'Find a Doctor Now',
                style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1.4),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 27.2, vertical: 13.6),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
                elevation: 4,
                shadowColor: Colors.black26,
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showLanguagePicker() {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return Container(
          padding: const EdgeInsets.all(22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Select Language / زبان منتخب کریں',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 16),
              ListTile(
                title: const Text('English (Default)'),
                trailing: _currentLanguage == 'EN'
                    ? const Icon(LucideIcons.check, color: Color(0xFF38B6FF))
                    : null,
                onTap: () {
                  setState(() => _currentLanguage = 'EN');
                  Navigator.of(ctx).pop();
                },
              ),
              ListTile(
                title: const Text('اردو (Urdu)'),
                trailing: _currentLanguage == 'UR'
                    ? const Icon(LucideIcons.check, color: Color(0xFF38B6FF))
                    : null,
                onTap: () {
                  setState(() => _currentLanguage = 'UR');
                  Navigator.of(ctx).pop();
                },
              ),
              ListTile(
                title: const Text('سنڌي (Sindhi)'),
                trailing: _currentLanguage == 'SD'
                    ? const Icon(LucideIcons.check, color: Color(0xFF38B6FF))
                    : null,
                onTap: () {
                  setState(() => _currentLanguage = 'SD');
                  Navigator.of(ctx).pop();
                },
              ),
            ],
          ),
        );
      },
    );
  }

  void _showServerSettingsDialog(bool isDark) {
    final controller = TextEditingController(
      text: PatientApiService.customUrl ?? PatientApiService.baseUrl,
    );
    bool isStandalone = PatientApiService.isStandaloneMode;
    bool isTesting = false;
    String? pingResult;
    Color pingColor = AppColors.primary;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (dialogCtx, setDialogState) {
          final strong = isDark ? Colors.white : AppColors.slate900;
          return Dialog(
            backgroundColor: isDark ? AppColors.cardDark : Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
            insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
            child: Container(
              constraints: const BoxConstraints(maxWidth: 480),
              padding: const EdgeInsets.all(22),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: AppColors.primary.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: const Icon(LucideIcons.server, color: AppColors.primary, size: 20),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Server Connectivity',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w900,
                                color: strong,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              isStandalone ? 'Mode: Standalone (No Backend Needed)' : 'Mode: Live Backend Server',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: isStandalone ? AppColors.primary : AppColors.secondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        icon: const Icon(LucideIcons.x, size: 18),
                        onPressed: () => Navigator.of(ctx).pop(),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  const Divider(height: 1),
                  const SizedBox(height: 18),

                  // Standalone Toggle
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.slate800 : AppColors.slate50,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: isDark ? AppColors.slate700 : AppColors.slate200,
                      ),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Work Without Backend',
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                  color: strong,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'Run 100% offline with built-in specialists, local appointments & clinical AI.',
                                style: TextStyle(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w500,
                                  color: isDark ? AppColors.slate400 : AppColors.slate600,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Switch(
                          value: isStandalone,
                          activeThumbColor: AppColors.primary,
                          onChanged: (val) {
                            setDialogState(() {
                              isStandalone = val;
                            });
                          },
                        ),
                      ],
                    ),
                  ),

                  if (!isStandalone) ...[
                    const SizedBox(height: 16),
                    Text(
                      'Backend Server API URL',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: isDark ? AppColors.slate300 : AppColors.slate700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      controller: controller,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: strong,
                      ),
                      decoration: InputDecoration(
                        hintText: 'http://localhost:5000/api',
                        filled: true,
                        fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide: BorderSide.none,
                        ),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        OutlinedButton.icon(
                          onPressed: isTesting
                              ? null
                              : () async {
                                  setDialogState(() {
                                    isTesting = true;
                                    pingResult = null;
                                  });
                                  await PatientApiService.setCustomUrl(controller.text);
                                  final online = await PatientApiService.checkServerReachability();
                                  setDialogState(() {
                                    isTesting = false;
                                    if (online) {
                                      pingResult = 'Server Connected! (200 OK)';
                                      pingColor = AppColors.secondary;
                                    } else {
                                      pingResult = 'Server Unreachable (Operating in Standalone)';
                                      pingColor = const Color(0xFFF59E0B);
                                    }
                                  });
                                },
                          icon: isTesting
                              ? const SizedBox(
                                  width: 12,
                                  height: 12,
                                  child: CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(LucideIcons.wifi, size: 14),
                          label: const Text('Test Connection', style: TextStyle(fontSize: 11)),
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                        ),
                        if (pingResult != null) ...[
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              pingResult!,
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                color: pingColor,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],

                  const SizedBox(height: 20),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () async {
                        await PatientApiService.setStandaloneMode(isStandalone);
                        if (!isStandalone) {
                          await PatientApiService.setCustomUrl(controller.text);
                        }
                        if (ctx.mounted) {
                          Navigator.of(ctx).pop();
                        }
                        if (!mounted) return;
                        setState(() {});
                        _loadLiveDataFromBackend(forceRefresh: true);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Row(
                              children: [
                                const Icon(LucideIcons.checkCircle2, color: Colors.white, size: 16),
                                const SizedBox(width: 8),
                                Text(
                                  isStandalone
                                      ? 'Running in Standalone Mode (No Backend Needed)'
                                      : 'Backend connection settings saved',
                                ),
                              ],
                            ),
                            backgroundColor: isStandalone ? AppColors.primary : AppColors.secondary,
                            behavior: SnackBarBehavior.floating,
                          ),
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: const Text(
                        'APPLY SETTINGS',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 0.8),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
