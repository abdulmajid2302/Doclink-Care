import 'dart:async';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_dimensions.dart';
import '../../services/patient_api_service.dart';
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
  String _currentLanguage = 'EN';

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

  final List<String> _specialties = [
    'all',
    'Cardiologist',
    'Dermatologist',
    'Orthopedic',
    'Pediatrician',
    'Neurologist',
    'General Physician',
    'Dentist',
    'Psychiatrist',
    'Gynecologist',
    'ENT Specialist',
    'Eye Specialist',
    'Urologist',
  ];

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
    final query = _searchController.text.trim().toLowerCase();
    return _doctors.where((doc) {
      if (_showEmergencyOnly && !doc.isAvailableEmergency) {
        return false;
      }
      if (_showNearbyOnly && doc.city.toLowerCase() != _userCity.toLowerCase()) {
        return false;
      }
      if (_selectedSpecialty != 'all' &&
          !doc.specialty.toLowerCase().contains(_selectedSpecialty.toLowerCase())) {
        return false;
      }
      if (query.isNotEmpty) {
        final matchesName = doc.name.toLowerCase().contains(query);
        final matchesSpecialty = doc.specialty.toLowerCase().contains(query);
        final matchesClinic = doc.clinicName.toLowerCase().contains(query);
        final matchesCity = doc.city.toLowerCase().contains(query);
        final matchesBio = doc.bio?.toLowerCase().contains(query) ?? false;
        if (!matchesName && !matchesSpecialty && !matchesClinic && !matchesCity && !matchesBio) {
          return false;
        }
      }
      return true;
    }).toList();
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
    showDialog(
      context: context,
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
      color: isDark ? const Color(0xFF0F172A) : Colors.white,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1200),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Column(
              children: [
                // Search Input Bar
                Container(
                  height: 48,
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
                    border: Border.all(
                      color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.03),
                        blurRadius: 10,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: Row(
                    children: [
                      const SizedBox(width: 16),
                      const Icon(LucideIcons.search, size: 18, color: Color(0xFF38B6FF)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: _searchController,
                          onChanged: (_) => setState(() {}),
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: isDark ? Colors.white : const Color(0xFF0F172A),
                          ),
                          decoration: const InputDecoration(
                            hintText: 'Search for doctors, clinic or specialty...',
                            hintStyle: TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
                            border: InputBorder.none,
                            isDense: true,
                          ),
                        ),
                      ),
                      if (_searchController.text.isNotEmpty)
                        IconButton(
                          icon: const Icon(LucideIcons.x, size: 16, color: Color(0xFF94A3B8)),
                          onPressed: () {
                            _searchController.clear();
                            setState(() {});
                          },
                        ),
                      const SizedBox(width: 8),
                    ],
                  ),
                ),

                const SizedBox(height: 10),

                // Filters Row: Specialty selector, Near Me toggle, Emergency toggle
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      // Specialty Dropdown Button
                      Container(
                        height: 34,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          color: _selectedSpecialty != 'all'
                              ? const Color(0xFF38B6FF).withValues(alpha: 0.15)
                              : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: _selectedSpecialty != 'all'
                                ? const Color(0xFF38B6FF)
                                : Colors.transparent,
                          ),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: _selectedSpecialty,
                            icon: const Icon(LucideIcons.chevronDown, size: 14, color: Color(0xFF38B6FF)),
                            isDense: true,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: _selectedSpecialty != 'all'
                                  ? const Color(0xFF38B6FF)
                                  : (isDark ? Colors.white70 : const Color(0xFF475569)),
                            ),
                            dropdownColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                            items: _specialties.map((s) {
                              return DropdownMenuItem(
                                value: s,
                                child: Text(s == 'all' ? 'All Specialties' : s),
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

                      // Near Me Toggle
                      InkWell(
                        onTap: () {
                          setState(() {
                            _showNearbyOnly = !_showNearbyOnly;
                          });
                        },
                        borderRadius: BorderRadius.circular(20),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          height: 34,
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            color: _showNearbyOnly
                                ? const Color(0xFF38B6FF)
                                : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: _showNearbyOnly
                                  ? const Color(0xFF38B6FF)
                                  : (isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                LucideIcons.mapPin,
                                size: 14,
                                color: _showNearbyOnly ? Colors.white : const Color(0xFF38B6FF),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                _showNearbyOnly ? 'Near Me: $_userCity' : 'Near Me',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                  color: _showNearbyOnly
                                      ? Colors.white
                                      : (isDark ? Colors.white70 : const Color(0xFF475569)),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),

                      // Emergency Duty Filter Toggle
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
                          height: 34,
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            color: _showEmergencyOnly
                                ? const Color(0xFFEF4444)
                                : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: _showEmergencyOnly
                                  ? const Color(0xFFEF4444)
                                  : (isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0)),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                LucideIcons.shieldAlert,
                                size: 14,
                                color: _showEmergencyOnly ? Colors.white : const Color(0xFFEF4444),
                              ),
                              const SizedBox(width: 6),
                              Text(
                                'Emergency 24/7',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                  color: _showEmergencyOnly
                                      ? Colors.white
                                      : (isDark ? Colors.white70 : const Color(0xFF475569)),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),

                      // Refresh Live Data Button
                      InkWell(
                        onTap: _loadLiveDataFromBackend,
                        borderRadius: BorderRadius.circular(20),
                        child: Container(
                          height: 34,
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          decoration: BoxDecoration(
                            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                LucideIcons.refreshCw,
                                size: 13,
                                color: isDark ? Colors.white70 : const Color(0xFF475569),
                              ),
                              const SizedBox(width: 5),
                              Text(
                                'Refresh',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: isDark ? Colors.white70 : const Color(0xFF475569),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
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

            // 3. Elite Top Choice Carousel
            EliteCarousel(
              eliteDoctors: _eliteDoctors.isNotEmpty ? _eliteDoctors : _doctors.where((d) => d.isElite).toList(),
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
                      Text(
                        'AVAILABLE SPECIALISTS',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.5,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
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
                itemCount: filtered.length > 4 ? 4 : filtered.length,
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
                      Text(
                        'CLINICAL SPECIALIST DIRECTORY',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.5,
                          color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${filtered.length} Doctors Available',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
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

                Text(
                  'FEATURED SPECIALISTS (${eliteDocs.length})',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.5,
                    color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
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
                              color: isDark ? Colors.white : const Color(0xFF0F172A),
                            ),
                            children: const [
                              TextSpan(
                                text: 'Appointments',
                                style: TextStyle(color: Color(0xFF38B6FF)),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'View your visit records and official receipts',
                          style: TextStyle(
                            fontSize: 13,
                            color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                    ElevatedButton.icon(
                      onPressed: () => _onNavTap(1),
                      icon: const Icon(LucideIcons.plus, size: 15),
                      label: const Text('Book New', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF38B6FF),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 18),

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
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? const Color(0xFF38B6FF)
                                : (isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9)),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            status,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: isSelected
                                  ? Colors.white
                                  : (isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B)),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),

                const SizedBox(height: 18),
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
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF0F172A) : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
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
                        fontSize: 17,
                        fontWeight: FontWeight.w900,
                        color: isDark ? Colors.white : const Color(0xFF0F172A),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      app.doctorSpecialty,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFF38B6FF),
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(statusIcon, color: statusColor, size: 12),
                    const SizedBox(width: 4),
                    Text(
                      app.status.toUpperCase(),
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        color: statusColor,
                        letterSpacing: 1,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: 14),
          const Divider(height: 1),
          const SizedBox(height: 14),

          // Date, Time & Clinic
          Row(
            children: [
              const Icon(LucideIcons.calendar, size: 15, color: Color(0xFF94A3B8)),
              const SizedBox(width: 8),
              Text(
                '${app.date} • ${app.timeSlot}',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: isDark ? const Color(0xFFE2E8F0) : const Color(0xFF334155),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              const Icon(LucideIcons.mapPin, size: 15, color: Color(0xFF94A3B8)),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '${app.clinicName}, ${app.city}',
                  style: TextStyle(
                    fontSize: 13,
                    color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),

          const SizedBox(height: 14),

          // Action Buttons based on status
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              if (app.status == 'Confirmed') ...[
                OutlinedButton.icon(
                  onPressed: () => _openReceiptModal(app),
                  icon: const Icon(LucideIcons.receipt, size: 14),
                  label: const Text('View Receipt', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFF38B6FF),
                    side: const BorderSide(color: Color(0xFF38B6FF)),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
                const SizedBox(width: 8),
                TextButton(
                  onPressed: () => _cancelAppointment(app),
                  child: const Text('Cancel', style: TextStyle(fontSize: 12, color: Color(0xFFEF4444))),
                ),
              ] else if (app.status == 'Pending') ...[
                OutlinedButton(
                  onPressed: () => _cancelAppointment(app),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFFEF4444),
                    side: const BorderSide(color: Color(0xFFEF4444)),
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  child: const Text('Cancel Booking', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
                ),
              ] else ...[
                TextButton.icon(
                  onPressed: () => _deleteAppointment(app.id),
                  icon: const Icon(LucideIcons.trash2, size: 14, color: Color(0xFF94A3B8)),
                  label: const Text('Remove', style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8))),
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
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF0F172A) : Colors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.03),
                  blurRadius: 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Row(
              children: [
                Stack(
                  children: [
                    Container(
                      width: 68,
                      height: 68,
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [Color(0xFF38B6FF), Color(0xFF0072CE)],
                        ),
                        shape: BoxShape.circle,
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
                        padding: const EdgeInsets.all(5),
                        decoration: BoxDecoration(
                          color: const Color(0xFF10B981),
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: isDark ? const Color(0xFF0F172A) : Colors.white,
                            width: 2,
                          ),
                        ),
                        child: const Icon(LucideIcons.camera, size: 11, color: Colors.white),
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
                          fontSize: 19,
                          fontWeight: FontWeight.w900,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        _emailController.text,
                        style: const TextStyle(
                          fontSize: 13,
                          color: Color(0xFF94A3B8),
                        ),
                      ),
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                        decoration: BoxDecoration(
                          color: const Color(0xFF10B981).withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          '$_userCity • Verified Patient',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: Color(0xFF10B981),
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
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFF38B6FF).withValues(alpha: 0.3)),
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.info, color: Color(0xFF38B6FF), size: 24),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'You are browsing as a guest',
                          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                        ),
                        const SizedBox(height: 2),
                        const Text(
                          'Log in or sign up to save medical history and manage visits.',
                          style: TextStyle(fontSize: 11, color: Color(0xFF64748B)),
                        ),
                      ],
                    ),
                  ),
                  ElevatedButton(
                    onPressed: () => context.go('/patient/login'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF38B6FF),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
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
              color: isDark ? const Color(0xFF0F172A) : Colors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
              ),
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
                const SizedBox(height: 14),
                _buildProfileField(
                  label: 'Phone Number',
                  controller: _phoneController,
                  icon: LucideIcons.phone,
                  isDark: isDark,
                ),
                const SizedBox(height: 14),

                // City Selector
                Text(
                  'City / Location',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                  ),
                ),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                    ),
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

                const SizedBox(height: 14),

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
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14),
                            decoration: BoxDecoration(
                              color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                              ),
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
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Blood Group',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14),
                            decoration: BoxDecoration(
                              color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
                              ),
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
                  child: ElevatedButton(
                    onPressed: _saveProfileChanges,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF38B6FF),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: const Text(
                      'SAVE PROFILE CHANGES',
                      style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1),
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
              color: isDark ? const Color(0xFF0F172A) : Colors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(
                color: isDark ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0),
              ),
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
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
          ),
        ),
        const SizedBox(height: 6),
        Container(
          height: 48,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: isDark ? const Color(0xFF334155) : const Color(0xFFE2E8F0),
            ),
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
                    color: isDark ? Colors.white : const Color(0xFF0F172A),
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
            Text(
              'No matching specialists found',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: isDark ? Colors.white : const Color(0xFF0F172A),
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Try searching for another condition, specialty or city.',
              style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
              textAlign: TextAlign.center,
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
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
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
                fontSize: 18,
                fontWeight: FontWeight.w900,
                color: isDark ? Colors.white : const Color(0xFF0F172A),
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
              label: const Text('Find a Doctor Now'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF38B6FF),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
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
