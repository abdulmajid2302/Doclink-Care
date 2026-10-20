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
    _doctors = List.from(DoctorModel.sampleDoctors);
    _eliteDoctors = List.from(DoctorModel.sampleDoctors.where((d) => d.rating >= 4.5));
    _appointments = List.from(AppointmentModel.sampleAppointments);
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
    setState(() {
      _isLoadingDoctors = true;
      _isLoadingAppointments = true;
    });
    try {
      final results = await Future.wait([
        PatientApiService.fetchApprovedDoctors(
          specialty: _selectedSpecialty == 'all' ? null : _selectedSpecialty,
          emergencyNow: _showEmergencyOnly ? true : null,
          forceRefresh: forceRefresh,
        ),
        PatientApiService.fetchTopRatedDoctors(forceRefresh: forceRefresh),
        PatientApiService.fetchAppointments(),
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
      debugPrint('[PatientDashboard] _loadLiveDataFromBackend error: $e');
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

  void _openBookingModal(DoctorModel doctor) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => BookingModal(
        doctor: doctor,
        onBookingConfirmed: (newAppointment) async {
          // 1. Instantly update UI
          setState(() {
            _appointments.insert(0, newAppointment);
            _currentNavIndex = 3; // Navigate to Appointments view
          });

          // 2. Perform live backend booking
          final confirmed = await PatientApiService.bookAppointment(
            doctor: doctor,
            date: newAppointment.date,
            timeSlot: newAppointment.timeSlot,
            consultationType: newAppointment.consultationType,
            patientName: newAppointment.patientName,
            patientPhone: newAppointment.patientPhone,
            problem: newAppointment.problem,
          );

          if (confirmed != null && mounted) {
            setState(() {
              final idx = _appointments.indexWhere((a) => a.id == newAppointment.id);
              if (idx != -1) _appointments[idx] = confirmed;
            });
          }

          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Row(
                  children: [
                    const Icon(LucideIcons.checkCircle2, color: Colors.white, size: 20),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Appointment confirmed with ${doctor.name}!',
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
    final isDark = Theme.of(context).brightness == Brightness.dark;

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
            right: 20,
            bottom: 20,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Red Emergency Button
                FloatingActionButton.small(
                  heroTag: 'emergency_fab',
                  onPressed: _openEmergencySheet,
                  backgroundColor: const Color(0xFFEF4444),
                  elevation: 8,
                  child: const Icon(LucideIcons.alertTriangle, color: Colors.white, size: 20),
                ),
                const SizedBox(height: 12),

                // Blue AI Assistant Button
                FloatingActionButton(
                  heroTag: 'ai_assistant_fab',
                  onPressed: () => _openAIAssistant(),
                  backgroundColor: const Color(0xFF38B6FF),
                  elevation: 8,
                  child: const Icon(LucideIcons.bot, color: Colors.white, size: 28),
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
            color: isDark ? const Color(0xFF1E293B) : AppColors.slate200,
            width: 1.0,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.35 : 0.04),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1200),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: LayoutBuilder(
              builder: (context, constraints) {
                final isWide = constraints.maxWidth >= 768;

                return Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (isWide)
                      _buildUnifiedCommandBarDesktop(isDark)
                    else
                      _buildMobileSearchAndFilters(isDark),

                    // Quick 1-Tap Search Suggestion Chips
                    _buildQuickSearchTags(isDark, isWide),

                    // Search Auto-Complete Suggestions Dropdown
                    if (_showSearchSuggestions &&
                        _searchController.text.trim().isNotEmpty &&
                        _filteredDoctors.isNotEmpty)
                      _buildSearchSuggestionsDropdown(isDark),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }

  /// Desktop & Tablet (>= 768px): Unified, all-in-one command bar integrating
  /// search query, text-only specialty dropdown, nearby toggle, emergency filter, and action trigger.
  Widget _buildUnifiedCommandBarDesktop(bool isDark) {
    final strong = isDark ? Colors.white : AppColors.slate900;
    final isAnyFilterActive = _selectedSpecialty != 'all' ||
        _showNearbyOnly ||
        _showEmergencyOnly ||
        _searchController.text.trim().isNotEmpty;

    return Container(
      height: 52,
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF131D38) : Colors.white,
        borderRadius: BorderRadius.circular(26),
        border: Border.all(
          color: isDark ? const Color(0xFF2A3756) : AppColors.slate200,
          width: 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.06),
            blurRadius: 18,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          // 1. Search Query Input Field
          Expanded(
            flex: 5,
            child: Row(
              children: [
                const SizedBox(width: 14),
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: AppColors.primary.withValues(alpha: 0.12),
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: Icon(LucideIcons.search, size: 15, color: AppColors.primary),
                  ),
                ),
                const SizedBox(width: 10),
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
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: strong,
                    ),
                    decoration: InputDecoration(
                      hintText: 'Search doctor, specialty, illness, or clinic...',
                      hintStyle: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w500,
                        color: isDark ? AppColors.slate400 : AppColors.slate400,
                      ),
                      border: InputBorder.none,
                      isDense: true,
                      contentPadding: const EdgeInsets.symmetric(vertical: 8),
                    ),
                  ),
                ),
                if (_searchController.text.isNotEmpty)
                  IconButton(
                    icon: const Icon(LucideIcons.x, size: 14, color: AppColors.slate400),
                    onPressed: () {
                      _searchController.clear();
                      setState(() => _showSearchSuggestions = false);
                    },
                    tooltip: 'Clear search',
                  ),
              ],
            ),
          ),

          // Vertical Divider
          Container(
            width: 1.2,
            height: 28,
            color: isDark ? const Color(0xFF2A3756) : AppColors.slate200,
          ),

          // 2. Specialty Dropdown Selector (Clean Text-Only, No Images)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: DropdownButtonHideUnderline(
              child: DropdownButton<String>(
                value: _selectedSpecialty,
                icon: const Icon(LucideIcons.chevronDown, size: 12, color: AppColors.primary),
                isDense: true,
                dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                borderRadius: BorderRadius.circular(16),
                menuMaxHeight: 400,
                selectedItemBuilder: (BuildContext context) {
                  return kSpecialtyDescriptors.map((desc) {
                    final isFiltered = _selectedSpecialty != 'all';
                    final label = desc.key == 'all'
                        ? 'All Specialties'
                        : desc.easyName;

                    return Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          isFiltered ? LucideIcons.stethoscope : LucideIcons.layers,
                          size: 14,
                          color: isFiltered ? AppColors.primary : AppColors.slate400,
                        ),
                        const SizedBox(width: 6),
                        ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 130),
                          child: Text(
                            label,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: isFiltered ? FontWeight.w900 : FontWeight.w700,
                              color: isFiltered ? AppColors.primary : strong,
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
                    child: Container(
                      constraints: const BoxConstraints(maxWidth: 260),
                      padding: const EdgeInsets.symmetric(vertical: 4),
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

          // Vertical Divider
          Container(
            width: 1.2,
            height: 28,
            color: isDark ? const Color(0xFF2A3756) : AppColors.slate200,
          ),

          // 3. Nearby Toggle Pill
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: InkWell(
              onTap: _handleNearbyTapped,
              borderRadius: BorderRadius.circular(20),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: _showNearbyOnly
                      ? AppColors.primary
                      : (_showNearbyOnly ? AppColors.primary.withValues(alpha: 0.1) : Colors.transparent),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: _showNearbyOnly
                        ? AppColors.primary
                        : (isDark ? const Color(0xFF2A3756) : AppColors.slate300),
                    width: 1.0,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (_isLocatingNearby) ...[
                      const SizedBox(
                        width: 10,
                        height: 10,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                      ),
                      const SizedBox(width: 5),
                    ] else ...[
                      Icon(
                        LucideIcons.mapPin,
                        size: 13,
                        color: _showNearbyOnly ? Colors.white : AppColors.primary,
                      ),
                      const SizedBox(width: 5),
                    ],
                    Text(
                      _showNearbyOnly ? 'Nearby: ≤2km' : 'Nearby (2km)',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: _showNearbyOnly ? Colors.white : strong,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Vertical Divider
          Container(
            width: 1.2,
            height: 28,
            color: isDark ? const Color(0xFF2A3756) : AppColors.slate200,
          ),

          // 4. Emergency 24/7 Filter Pill
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: InkWell(
              onTap: () {
                setState(() {
                  _showEmergencyOnly = !_showEmergencyOnly;
                });
                _loadLiveDataFromBackend();
              },
              borderRadius: BorderRadius.circular(20),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
                decoration: BoxDecoration(
                  color: _showEmergencyOnly
                      ? AppColors.emergency
                      : (_showEmergencyOnly ? AppColors.emergency.withValues(alpha: 0.1) : Colors.transparent),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: _showEmergencyOnly ? AppColors.emergency : const Color(0xFFFCA5A5),
                    width: 1.0,
                  ),
                  boxShadow: _showEmergencyOnly
                      ? [
                          BoxShadow(
                            color: AppColors.emergency.withValues(alpha: 0.35),
                            blurRadius: 10,
                            offset: const Offset(0, 3),
                          ),
                        ]
                      : null,
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      LucideIcons.shieldAlert,
                      size: 13,
                      color: _showEmergencyOnly ? Colors.white : AppColors.red600,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      'Emergency 24/7',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.3,
                        color: _showEmergencyOnly ? Colors.white : AppColors.red600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Optional: Reset All Quick Button
          if (isAnyFilterActive) ...[
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: InkWell(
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
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                  decoration: BoxDecoration(
                    color: const Color(0xFFEF4444).withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFEF4444).withValues(alpha: 0.25)),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(LucideIcons.x, size: 12, color: Color(0xFFEF4444)),
                      SizedBox(width: 4),
                      Text(
                        'Reset',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFFEF4444),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],

          // 5. Refresh / Action Trigger Button
          Padding(
            padding: const EdgeInsets.only(right: 6),
            child: InkWell(
              onTap: _loadLiveDataFromBackend,
              borderRadius: BorderRadius.circular(20),
              child: Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: AppColors.primary,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.primary.withValues(alpha: 0.35),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: const Center(
                  child: Icon(LucideIcons.refreshCw, size: 15, color: Colors.white),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 1-Tap Quick Search Tag Chips for common ailments & live match counter
  Widget _buildQuickSearchTags(bool isDark, bool isWide) {
    final quickSpecialties = [
      {'key': 'general', 'label': 'Fever & Flu'},
      {'key': 'dermatology', 'label': 'Skin & Hair'},
      {'key': 'cardiology', 'label': 'Heart & Chest'},
      {'key': 'dentist', 'label': 'Dental'},
      {'key': 'pediatrics', 'label': 'Kids & Child'},
      {'key': 'orthopedics', 'label': 'Bones & Joints'},
      {'key': 'neurology', 'label': 'Brain & Nerves'},
    ];

    final doctorCount = _filteredDoctors.length;
    final isFiltered = _selectedSpecialty != 'all' ||
        _showNearbyOnly ||
        _showEmergencyOnly ||
        _searchController.text.trim().isNotEmpty;

    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Row(
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(LucideIcons.sparkles, size: 12, color: AppColors.primary),
              const SizedBox(width: 5),
              Text(
                'Quick:',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: isDark ? AppColors.slate400 : AppColors.slate500,
                ),
              ),
              const SizedBox(width: 6),
            ],
          ),
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              child: Row(
                children: quickSpecialties.map((spec) {
                  final isSelected = _selectedSpecialty == spec['key'];
                  return Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: InkWell(
                      onTap: () {
                        setState(() {
                          if (isSelected) {
                            _selectedSpecialty = 'all';
                          } else {
                            _selectedSpecialty = spec['key']!;
                          }
                        });
                        _loadLiveDataFromBackend();
                      },
                      borderRadius: BorderRadius.circular(14),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 150),
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: isSelected
                              ? AppColors.primary
                              : (isDark ? const Color(0xFF192440) : const Color(0xFFF1F5F9)),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: isSelected
                                ? AppColors.primary
                                : (isDark ? const Color(0xFF2A3756) : AppColors.slate200),
                            width: 1,
                          ),
                        ),
                        child: Text(
                          spec['label']!,
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                            color: isSelected
                                ? Colors.white
                                : (isDark ? AppColors.slate300 : AppColors.slate700),
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
          ),
          const SizedBox(width: 8),
          // Live status badge
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: isFiltered
                  ? AppColors.primary.withValues(alpha: 0.12)
                  : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC)),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: isFiltered
                    ? AppColors.primary.withValues(alpha: 0.3)
                    : (isDark ? const Color(0xFF2A3756) : AppColors.slate200),
              ),
            ),
            child: Text(
              isFiltered ? '$doctorCount doctors matched' : '$doctorCount doctors available',
              style: TextStyle(
                fontSize: 10.5,
                fontWeight: isFiltered ? FontWeight.w800 : FontWeight.w600,
                color: isFiltered ? AppColors.primary : AppColors.slate500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Mobile (< 768px): Clean two-tier discovery console with comfortable 46px search bar
  /// and horizontal scrollable filter chips with pure-text dropdown.
  Widget _buildMobileSearchAndFilters(bool isDark) {
    final strong = isDark ? Colors.white : AppColors.slate900;

    return Column(
      children: [
        // 1. Mobile Search Bar
        Container(
          height: 46,
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF131D38) : Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: isDark ? const Color(0xFF2A3756) : AppColors.slate200,
              width: 1.2,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.05),
                blurRadius: 14,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Row(
            children: [
              const SizedBox(width: 12),
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: AppColors.primary.withValues(alpha: 0.12),
                  shape: BoxShape.circle,
                ),
                child: const Center(
                  child: Icon(LucideIcons.search, size: 14, color: AppColors.primary),
                ),
              ),
              const SizedBox(width: 10),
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
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: strong,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Search doctor, specialty, illness, or clinic...',
                    hintStyle: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                      color: isDark ? AppColors.slate400 : AppColors.slate400,
                    ),
                    border: InputBorder.none,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 8),
                  ),
                ),
              ),
              if (_searchController.text.isNotEmpty)
                IconButton(
                  icon: const Icon(LucideIcons.x, size: 14, color: AppColors.slate400),
                  onPressed: () {
                    _searchController.clear();
                    setState(() => _showSearchSuggestions = false);
                  },
                ),
            ],
          ),
        ),
        const SizedBox(height: 10),

        // 2. Mobile Filter Pills (Horizontal Scroll)
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          child: Row(
            children: [
              // Specialty Dropdown Pill (Text Only)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: _selectedSpecialty != 'all'
                      ? AppColors.primary
                      : (isDark ? const Color(0xFF131D38) : Colors.white),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: _selectedSpecialty != 'all'
                        ? AppColors.primary
                        : (isDark ? const Color(0xFF2A3756) : AppColors.slate200),
                  ),
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    value: _selectedSpecialty,
                    icon: Icon(
                      LucideIcons.chevronDown,
                      size: 11,
                      color: _selectedSpecialty != 'all' ? Colors.white : AppColors.primary,
                    ),
                    isDense: true,
                    dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    menuMaxHeight: 400,
                    selectedItemBuilder: (BuildContext context) {
                      return kSpecialtyDescriptors.map((desc) {
                        final isFiltered = _selectedSpecialty != 'all';
                        final label = desc.key == 'all'
                            ? 'All Specialties'
                            : desc.easyName;
                        return Text(
                          label,
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: isFiltered ? Colors.white : strong,
                          ),
                        );
                      }).toList();
                    },
                    items: kSpecialtyDescriptors.map((desc) {
                      final isSelected = desc.key == _selectedSpecialty;
                      return DropdownMenuItem<String>(
                        value: desc.key,
                        child: Text(
                          desc.key == 'all' ? 'All Specialties' : '${desc.easyName} (${desc.formalName})',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                            color: isSelected ? AppColors.primary : (isDark ? Colors.white : AppColors.slate900),
                          ),
                          overflow: TextOverflow.ellipsis,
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
              const SizedBox(width: 8),

              // Nearby (2km) Toggle
              InkWell(
                onTap: _handleNearbyTapped,
                borderRadius: BorderRadius.circular(20),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                  decoration: BoxDecoration(
                    color: _showNearbyOnly
                        ? AppColors.primary
                        : (isDark ? const Color(0xFF131D38) : Colors.white),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: _showNearbyOnly
                          ? AppColors.primary
                          : (isDark ? const Color(0xFF2A3756) : AppColors.slate200),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        LucideIcons.mapPin,
                        size: 12,
                        color: _showNearbyOnly ? Colors.white : AppColors.primary,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        _showNearbyOnly ? 'Nearby: ≤2km' : 'Nearby (2km)',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          color: _showNearbyOnly ? Colors.white : strong,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),

              // Emergency 24/7 Filter
              InkWell(
                onTap: () {
                  setState(() {
                    _showEmergencyOnly = !_showEmergencyOnly;
                  });
                  _loadLiveDataFromBackend();
                },
                borderRadius: BorderRadius.circular(20),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                  decoration: BoxDecoration(
                    color: _showEmergencyOnly
                        ? AppColors.emergency
                        : (isDark ? const Color(0xFF131D38) : Colors.white),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: _showEmergencyOnly ? AppColors.emergency : const Color(0xFFFCA5A5),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        LucideIcons.shieldAlert,
                        size: 12,
                        color: _showEmergencyOnly ? Colors.white : AppColors.red600,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        'Emergency 24/7',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w900,
                          color: _showEmergencyOnly ? Colors.white : AppColors.red600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 8),

              // Refresh Button
              InkWell(
                onTap: _loadLiveDataFromBackend,
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF131D38) : Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isDark ? const Color(0xFF2A3756) : AppColors.slate200,
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        LucideIcons.refreshCw,
                        size: 12,
                        color: isDark ? Colors.white70 : AppColors.slate600,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        'Refresh',
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          color: isDark ? Colors.white70 : AppColors.slate600,
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              // Reset All Pill if any filter active
              if (_selectedSpecialty != 'all' || _showNearbyOnly || _showEmergencyOnly || _searchController.text.isNotEmpty) ...[
                const SizedBox(width: 8),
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
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEF4444).withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFFEF4444).withValues(alpha: 0.3)),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.x, size: 11, color: Color(0xFFEF4444)),
                        SizedBox(width: 4),
                        Text(
                          'Reset Filters',
                          style: TextStyle(
                            fontSize: 10.5,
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
          ),
        ),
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
        padding: const EdgeInsets.only(bottom: 90),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. AI Disease Detector Hero Card
            DoctorDiscoveryHero(
              onOpenAIModal: (symptom) => _openAIAssistant(initialQuery: symptom),
              onStartChat: _openChatDrawer,
            ),

            // 2. Quick Action Help Cards (4 cards)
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

            // 3. Common Diseases & Health Conditions Explorer (Realistic 3D Medical Images)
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

            // 4. Elite Top Choice Carousel
            EliteCarousel(
              eliteDoctors: _filteredEliteDoctors,
              onBookDoctor: (doctor) => _openBookingModal(doctor),
              onViewProfile: (doctor) => _openDoctorProfile(doctor),
            ),

            // 4. Available Specialists Directory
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
                      // Web results heading: `text-2xl font-black text-slate-900
                      // uppercase tracking-tighter` (sm:text-3xl/md:text-4xl are
                      // desktop-only) -> 20.4 / -1.02.
                      Text(
                        'AVAILABLE SPECIALISTS',
                        style: TextStyle(
                          fontSize: 20.4,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -1.02,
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
                      // Web heading: `text-2xl font-black tracking-tighter` -> 20.4 / -1.02.
                      Text(
                        '${filtered.length} Doctors Available',
                        style: TextStyle(
                          fontSize: 20.4,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -1.02,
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
            padding: EdgeInsets.only(bottom: 90),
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
          padding: EdgeInsets.only(bottom: 90),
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
            padding: const EdgeInsets.fromLTRB(13.6, 13.6, 13.6, 0),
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
                              fontSize: 25.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -1.275,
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
                        const SizedBox(height: 13.6),
                        Text(
                          'View your visit records and official receipts',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w500,
                            color: isDark ? AppColors.slate400 : AppColors.slate500,
                          ),
                        ),
                      ],
                    ),
                    ElevatedButton.icon(
                      onPressed: () => _onNavTap(1),
                      icon: const Icon(LucideIcons.plus, size: 15),
                      label: const Text(
                        'Book New',
                        style: TextStyle(
                          fontSize: 11.9,
                          fontWeight: FontWeight.w900,
                          color: Colors.white,
                        ),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 27.2),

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
                          margin: const EdgeInsets.only(right: 6.8),
                          padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 6.8),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? AppColors.primary
                                : (isDark ? AppColors.slate800 : AppColors.slate100),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            status,
                            style: TextStyle(
                              fontSize: 10.2,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.255,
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

                const SizedBox(height: 13.6),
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
            padding: const EdgeInsets.symmetric(horizontal: 13.6),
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
          padding: EdgeInsets.only(bottom: 90),
        ),
      ],
    );
  }

  Widget _buildAppointmentCard(AppointmentModel app, bool isDark) {
    Color statusColor;
    IconData statusIcon;

    switch (app.status) {
      case 'Confirmed':
        statusColor = const Color(0xFF10B981);
        statusIcon = LucideIcons.checkCircle;
        break;
      case 'Pending':
        statusColor = const Color(0xFFF59E0B);
        statusIcon = LucideIcons.clock;
        break;
      case 'Completed':
        statusColor = const Color(0xFF38B6FF);
        statusIcon = LucideIcons.fileText;
        break;
      default:
        statusColor = const Color(0xFFEF4444);
        statusIcon = LucideIcons.xCircle;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 13.6),
      padding: const EdgeInsets.all(13.6),
      decoration: BoxDecoration(
        color: isDark ? AppColors.cardDark : Colors.white,
        borderRadius: BorderRadius.circular(13.6),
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
                        fontSize: 13.6,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.34,
                        color: isDark ? Colors.white : AppColors.slate900,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      app.doctorSpecialty,
                      style: const TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.9,
                        color: AppColors.info,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 3.4),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(6.8),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(statusIcon, color: statusColor, size: 12),
                    const SizedBox(width: 4),
                    Text(
                      app.status.toUpperCase(),
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w900,
                        color: statusColor,
                        letterSpacing: 0.9,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: 10.2),
          const Divider(height: 1),
          const SizedBox(height: 10.2),

          // Date, Time & Clinic
          Row(
            children: [
              const Icon(LucideIcons.calendar, size: 13.6, color: AppColors.slate400),
              const SizedBox(width: 8.5),
              Text(
                '${app.date} • ${app.timeSlot}',
                style: TextStyle(
                  fontSize: 10.2,
                  fontWeight: FontWeight.w700,
                  color: isDark ? AppColors.slate200 : AppColors.slate800,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              const Icon(LucideIcons.mapPin, size: 15, color: AppColors.slate400),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '${app.clinicName}, ${app.city}',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: isDark ? AppColors.slate200 : AppColors.slate700,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),

          const SizedBox(height: 10.2),

          // Action Buttons based on status
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              if (app.status == 'Confirmed') ...[
                OutlinedButton.icon(
                  onPressed: () => _openReceiptModal(app),
                  icon: const Icon(LucideIcons.receipt, size: 10.2),
                  label: const Text(
                    'View Receipt',
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.9,
                    ),
                  ),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: isDark ? AppColors.slate100 : AppColors.slate900,
                    side: BorderSide(color: isDark ? AppColors.slate100 : AppColors.slate900),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.2)),
                  ),
                ),
                const SizedBox(width: 8),
                TextButton(
                  onPressed: () => _cancelAppointment(app),
                  child: const Text(
                    'Cancel',
                    style: TextStyle(
                      fontSize: 8,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                      color: AppColors.emergency,
                    ),
                  ),
                ),
              ] else if (app.status == 'Pending') ...[
                OutlinedButton(
                  onPressed: () => _cancelAppointment(app),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.emergency,
                    side: const BorderSide(color: AppColors.emergency),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.2)),
                  ),
                  child: const Text(
                    'Cancel Booking',
                    style: TextStyle(
                      fontSize: 8,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.8,
                    ),
                  ),
                ),
              ] else ...[
                TextButton.icon(
                  onPressed: () => _deleteAppointment(app.id),
                  icon: const Icon(LucideIcons.trash2, size: 11.9, color: AppColors.slate300),
                  label: const Text(
                    'Remove',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.0,
                      color: AppColors.slate300,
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
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 90),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // User Card
          Container(
            padding: const EdgeInsets.all(20.4),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              borderRadius: BorderRadius.circular(20.4),
              border: Border.all(
                color: isDark ? AppColors.cardBorderDark : AppColors.slate50,
              ),
              boxShadow: AppColors.shadowDeep,
            ),
            child: Row(
              children: [
                Stack(
                  children: [
                    Container(
                      width: 81.6,
                      height: 81.6,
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
                        padding: const EdgeInsets.all(10.2),
                        decoration: BoxDecoration(
                          color: AppColors.emerald,
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: isDark ? AppColors.slate900 : Colors.white,
                            width: 2,
                          ),
                        ),
                        child: const Icon(LucideIcons.camera, size: 17, color: Colors.white),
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
                          fontSize: 20.4,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.51,
                          color: isDark ? Colors.white : AppColors.slate900,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        _emailController.text,
                        style: const TextStyle(
                          fontSize: 11.9,
                          fontWeight: FontWeight.w700,
                          color: AppColors.slate400,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 5.1),
                        decoration: BoxDecoration(
                          color: AppColors.emerald.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(6.8),
                        ),
                        child: Text(
                          '$_userCity • Verified Patient',
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.25,
                            color: AppColors.emerald,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // Guest Banner (if browsing as guest)
          if (_isGuest)
            Container(
              margin: const EdgeInsets.only(bottom: 20),
              padding: const EdgeInsets.all(27.2),
              decoration: BoxDecoration(
                color: AppColors.primary.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(27.2),
                border: Border.all(
                  color: AppColors.primary.withValues(alpha: 0.3),
                  width: 2,
                  strokeAlign: BorderSide.strokeAlignInside,
                ),
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.info, color: AppColors.primary, size: 24),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'You are browsing as a guest',
                          style: TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 11.9,
                            letterSpacing: 1.19,
                            color: AppColors.infoText,
                          ),
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          'Log in or sign up to save medical history and manage visits.',
                          style: TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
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
              fontSize: 12,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.5,
              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
            ),
          ),
          const SizedBox(height: 12),

          Container(
            padding: const EdgeInsets.all(22),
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
                const SizedBox(height: 27.2),
                _buildProfileField(
                  label: 'Phone Number',
                  controller: _phoneController,
                  icon: LucideIcons.phone,
                  isDark: isDark,
                ),
                const SizedBox(height: 27.2),

                // City Selector
                Text(
                  'City / Location',
                  style: TextStyle(
                    fontSize: 11.9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.2975,
                    color: isDark ? AppColors.slate300 : AppColors.slate700,
                  ),
                ),
                const SizedBox(height: 6.8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 20.4),
                  decoration: BoxDecoration(
                              color: isDark ? AppColors.slate800 : AppColors.slate50,
                    borderRadius: BorderRadius.circular(13.6),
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

                const SizedBox(height: 27.2),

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
                              fontSize: 11.9,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.2975,
                              color: isDark ? AppColors.slate300 : AppColors.slate700,
                            ),
                          ),
                          const SizedBox(height: 6.8),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 20.4),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate800 : AppColors.slate50,
                              borderRadius: BorderRadius.circular(13.6),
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
                    const SizedBox(width: 20.4),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Blood Group',
                            style: TextStyle(
                              fontSize: 11.9,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.2975,
                              color: isDark ? AppColors.slate300 : AppColors.slate700,
                            ),
                          ),
                          const SizedBox(height: 6.8),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 20.4),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate800 : AppColors.slate50,
                              borderRadius: BorderRadius.circular(13.6),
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

                const SizedBox(height: 20.4),

                // Save Changes Button
                SizedBox(
                  width: double.infinity,
                  // Web: `w-full py-5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a]
                  // text-white rounded-[2rem] font-black uppercase tracking-widest
                  // shadow-[0_20px_50px_-15px_rgba(56,182,255,0.4)]
                  // border-b-[6px] border-black/20 text-sm`
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF38B6FF), Color(0xFF0F172A)],
                        begin: Alignment.centerLeft,
                        end: Alignment.centerRight,
                      ),
                      borderRadius: BorderRadius.circular(27.2),
                      border: const Border(
                        bottom: BorderSide(color: Color(0x33000000), width: 6),
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF38B6FF).withValues(alpha: 0.4),
                          offset: const Offset(0, 20),
                          blurRadius: 50,
                          spreadRadius: -15,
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
                        padding: const EdgeInsets.symmetric(vertical: 17),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(27.2),
                        ),
                      ),
                      child: const Text(
                        'SAVE PROFILE CHANGES',
                        style: TextStyle(
                          fontSize: 11.9,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.19,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 20),

          // Settings Section
          Text(
            'PREFERENCES & SECURITY',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w900,
              letterSpacing: 1.5,
              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
            ),
          ),
          const SizedBox(height: 12),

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
            fontSize: 11.9,
            fontWeight: FontWeight.w900,
            letterSpacing: 0.2975,
            color: isDark ? AppColors.slate300 : AppColors.slate700,
          ),
        ),
        const SizedBox(height: 6.8),
        Container(
          height: 48,
          padding: const EdgeInsets.symmetric(horizontal: 20.4),
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate800 : AppColors.slate50,
            borderRadius: BorderRadius.circular(13.6),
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
                    fontSize: 13.6,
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
}
