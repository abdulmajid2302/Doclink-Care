import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import 'data/patient_repository.dart';
import '../../core/theme/web_type.dart';
import '../../core/theme/app_responsive.dart';
import '../../core/utils/doctor_search.dart';
import 'models/doctor_model.dart';
import 'models/appointment_model.dart';
import 'widgets/patient_appointments_view.dart';
import 'widgets/patient_navbar.dart';
import 'widgets/patient_profile_view.dart';
import 'widgets/patient_search_header.dart';
import 'widgets/doctor_discovery_hero.dart';
import 'widgets/quick_help_cards.dart';
import 'widgets/elite_carousel.dart';
import 'widgets/common_diseases_section.dart';
import 'data/common_diseases.dart';
import 'widgets/web_doctor_card.dart';
import 'widgets/doctor_list_card.dart';
import 'models/next_slots.dart';
import 'widgets/patient_mobile_tab_bar.dart';
import 'widgets/patient_sidebar.dart';
import 'widgets/booking_modal.dart';
import 'widgets/ai_assistant_modal.dart';
import 'widgets/doctor_profile_modal.dart';
import 'widgets/emergency_sheet.dart';
import 'widgets/appointment_receipt_modal.dart';
import 'widgets/feedback_modal.dart';
import 'widgets/health_passport_questionnaire.dart';
import 'widgets/health_passport_view.dart';
import 'widgets/healthcare_journey_view.dart';
import '../../core/l10n/app_lang.dart';
import '../../shared/widgets/announcement_banner.dart';
import '../../shared/widgets/language_switcher.dart';
import '../../shared/widgets/legal_links.dart';

class PatientDashboard extends ConsumerStatefulWidget {
  final int initialTabIndex;

  const PatientDashboard({
    super.key,
    this.initialTabIndex = 0,
  });

  @override
  ConsumerState<PatientDashboard> createState() => _PatientDashboardState();
}

class _PatientDashboardState extends ConsumerState<PatientDashboard> {
  late int _currentNavIndex;
  final TextEditingController _searchController = TextEditingController();
  Timer? _searchDebounceTimer;
  String _selectedSpecialty = 'all';
  bool _showNearbyOnly = false;
  bool _showEmergencyOnly = false;
  final String _userCity = 'Hyderabad';
  double? _userLat;
  double? _userLng;
  bool _isLocatingNearby = false;
  String get _currentLanguage => AppLanguage.lang.code;
  bool _showSearchSuggestions = false;

  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();

  // Loading & Live Data
  bool _isLoadingDoctors = true;
  bool _isLoadingAppointments = false;
  ApiException? _doctorsError;
  ApiException? _appointmentsError;
  ProviderSubscription<SessionState>? _sessionSub;
  List<DoctorModel> _doctors = [];
  List<DoctorModel> _eliteDoctors = [];

  /// Next free times per doctor id (null = nothing free this week).
  final Map<String, NextSlots?> _nextSlots = {};
  bool _nextSlotsLoading = false;
  List<AppointmentModel> _appointments = [];

  bool? _isDarkModeOverride;

  /// Guests can browse doctors and use the AI, exactly as on the web.
  bool get _isGuest => !ref.read(sessionProvider).hasRole(UserRole.patient);

  // Appointments Filter
  String? _cancellingAppointmentId;
  bool _reviewPromptShown = false;

  /// The Health Passport questionnaire is offered once per dashboard session,
  /// exactly like the web's `basicsPromptedRef` guard.
  bool _basicsPromptShown = false;

  /// Which passport sub-tab the next visit opens on — the healthcare
  /// journey's "access request" action jumps straight to Sharing
  /// (the web's `passport:openTab` sessionStorage hand-off).
  String _passportSeed = 'records';

  final List<String> _specialties = kSpecialtyDescriptors.map((d) => d.key).toList();

  @override
  void initState() {
    super.initState();
    _currentNavIndex = widget.initialTabIndex;

    // High performance debounced search: avoids triggering full-tree rebuild on every keypress
    _searchController.addListener(_onSearchChanged);

    // Signing in or out changes what this screen may show.
    _sessionSub = ref.listenManual<SessionState>(sessionProvider, (previous, next) {
      if (!mounted) return;
      final wasPatient = previous?.hasRole(UserRole.patient) ?? false;
      final isPatient = next.hasRole(UserRole.patient);
      setState(() {
        if (!isPatient) {
          _appointments = [];
          _appointmentsError = null;
          // A new sign-in may prompt again.
          _basicsPromptShown = false;
        }
      });
      if (isPatient && !wasPatient) _loadAppointments();
      if (isPatient) _maybePromptBasics(next);
      // Say why the session ended (inactivity, expiry, suspension), like the
      // web's toast, when the patient is left on the public dashboard.
      if (next.notice != null) {
        final notice = ref.read(sessionProvider.notifier).takeNotice();
        if (notice != null) _showError(notice);
      }
    });

    _loadLiveDataFromBackend();

    // The profile may already be restored by the time this screen mounts —
    // offer the questionnaire right away in that case.
    _maybePromptBasics(ref.read(sessionProvider));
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

  /// Loads everything the dashboard shows. Each part reports its own error.
  Future<void> _loadLiveDataFromBackend({bool forceRefresh = false}) async {
    await Future.wait([
      _loadDoctors(forceRefresh: forceRefresh),
      _loadAppointments(),
    ]);
  }

  Future<void> _loadDoctors({bool forceRefresh = false}) async {
    final repo = ref.read(patientRepositoryProvider);
    if (mounted) {
      setState(() {
        _isLoadingDoctors = _doctors.isEmpty;
        _doctorsError = null;
      });
    }
    try {
      final doctors = await repo.fetchApprovedDoctors(forceRefresh: forceRefresh);
      // The featured list is optional: without it the Elite tab derives its
      // list from the directory, so its failure must not hide the directory.
      List<DoctorModel> elite;
      try {
        elite = await repo.fetchTopRatedDoctors(forceRefresh: forceRefresh);
      } on ApiException {
        elite = const [];
      }
      if (!mounted) return;
      setState(() {
        _doctors = doctors;
        _eliteDoctors = elite;
        _nextSlots.clear();
        _isLoadingDoctors = false;
        _recomputeFilteredDoctors();
      });
      unawaited(_loadNextSlots());
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _doctorsError = e;
        _isLoadingDoctors = false;
      });
      // A failed refresh keeps the list already on screen; say why it is stale.
      if (_doctors.isNotEmpty) _showError(e.message);
    }
  }

  Future<void> _loadAppointments() async {
    if (_isGuest) {
      if (mounted) {
        setState(() {
          _appointments = [];
          _appointmentsError = null;
          _isLoadingAppointments = false;
        });
      }
      return;
    }
    if (mounted) {
      setState(() {
        _isLoadingAppointments = _appointments.isEmpty;
        _appointmentsError = null;
      });
    }
    try {
      final list = await ref.read(patientRepositoryProvider).fetchAppointments();
      if (!mounted) return;
      setState(() {
        _appointments = list;
        _isLoadingAppointments = false;
      });
      _maybePromptForReview();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _appointmentsError = e;
        _isLoadingAppointments = false;
      });
      if (_appointments.isNotEmpty) _showError(e.message);
    }
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: const Color(0xFFEF4444),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  void _showSuccess(String message, {IconData icon = LucideIcons.checkCircle2}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Icon(icon, color: Colors.white, size: 20),
            const SizedBox(width: 10),
            Expanded(child: Text(message, style: const TextStyle(fontWeight: FontWeight.w700))),
          ],
        ),
        backgroundColor: const Color(0xFF10B981),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  /// Booking, chat and the question board need an account (the web sends
  /// guests to the login page in the same way).
  bool _requireSignIn(String action) {
    if (!_isGuest) return true;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Please sign in to {action}.'.trf({'action': action.tr})),
        behavior: SnackBarBehavior.floating,
      ),
    );
    context.go('/patient/login');
    return false;
  }

  @override
  void dispose() {
    _searchDebounceTimer?.cancel();
    _searchController.removeListener(_onSearchChanged);
    _sessionSub?.close();
    _searchController.dispose();
    super.dispose();
  }

  void _onNavTap(int index) {
    if (_currentNavIndex == index) return;
    setState(() {
      _currentNavIndex = index;
      // A normal navigation always opens the passport on its default tab;
      // only the journey's action can seed `sharing`.
      _passportSeed = 'records';
    });
  }

  /// Healthcare Journey "Open" buttons — same targets as the web's
  /// `actOn`: appointments, the doctor chat, the passport's Sharing tab
  /// and the doctor directory.
  void _onJourneyAction(String action) {
    switch (action) {
      case 'chat':
        context.go('/patient/chat');
      case 'passport-sharing':
        setState(() {
          _passportSeed = 'sharing';
          _currentNavIndex = 5;
        });
      case 'doctors':
        _onNavTap(1);
      default:
        _onNavTap(3);
    }
  }

  /// Loads next free times for the doctors shown (one request, max 30).
  Future<void> _loadNextSlots() async {
    final ids = <String>{
      for (final d in _eliteDoctors.take(12)) d.id,
      for (final d in _doctors.take(30)) d.id,
    }.where((id) => !_nextSlots.containsKey(id)).take(30).toList();
    if (ids.isEmpty || _nextSlotsLoading) return;
    setState(() => _nextSlotsLoading = true);
    try {
      final map = await ref.read(patientRepositoryProvider).fetchNextSlots(ids);
      if (!mounted) return;
      setState(() => _nextSlots.addAll(map));
    } on ApiException catch (_) {
      // Cards fall back to "See days"; booking still works.
      if (mounted) setState(() => _nextSlots.addAll({for (final id in ids) id: null}));
    } finally {
      if (mounted) setState(() => _nextSlotsLoading = false);
    }
  }

  Widget _doctorCard(DoctorModel doctor) => DoctorListCard(
        doctor: doctor,
        nextSlots: _nextSlots[doctor.id],
        slotsLoading: _nextSlotsLoading && !_nextSlots.containsKey(doctor.id),
        onBook: () => _openBookingModal(doctor),
        onBookAt: (date, slot) => _openBookingModal(doctor, initialDate: date, initialTime: slot.time),
        onUrgentBook: () => _openBookingModal(doctor, initialUrgent: true),
        onViewProfile: () => _openDoctorProfile(doctor),
      );

  void _openBookingModal(DoctorModel doctor, {bool initialUrgent = false, String? initialDate, String? initialTime}) {
    if (!_requireSignIn('book an appointment')) return;
    BookingModal.show(
      context: context,
      doctor: doctor,
      initialUrgent: initialUrgent,
      initialDate: initialDate,
      initialTime: initialTime,
      // Like the web: refresh the list and switch to Appointments behind the
      // "Request Sent!" dialog, which the booking window shows itself.
      onBookingConfirmed: (_) {
        setState(() => _currentNavIndex = 3);
        _loadAppointments();
      },
    );
  }

  void _openDoctorProfile(DoctorModel doctor) {
    DoctorProfileModal.show(
      context,
      doctor: doctor,
      onBook: () {
        Navigator.of(context, rootNavigator: true).pop();
        _openBookingModal(doctor);
      },
      onBookUrgent: () {
        Navigator.of(context, rootNavigator: true).pop();
        _openBookingModal(doctor, initialUrgent: true);
      },
      onChat: () {
        Navigator.of(context, rootNavigator: true).pop();
        _openChatDrawer(doctor);
      },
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
            content: Row(
              children: [
                Icon(LucideIcons.mapPinOff, color: Colors.white, size: 16),
                SizedBox(width: 8),
                Expanded(
                  child: Text('Device location service is off. Applying standard 2 km (2000m) radius filter.'.tr),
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
                        ? 'Showing {n} verified doctor(s) within 2 km (2000m)'.trf({'n': nearbyCount})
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
    // The assistant closes itself before handing over the chosen doctor.
    AIAssistantModal.show(
      context,
      initialQuery: initialQuery,
      availableDoctors: _doctors,
      onBookDoctor: _openBookingModal,
    );
  }

  void _openQuestionBoard() {
    if (!_requireSignIn('ask a question')) return;
    context.push('/patient/ask');
  }

  void _openChatDrawer([DoctorModel? doctor]) {
    if (!_requireSignIn('chat with a doctor')) return;
    context.push(doctor == null
        ? '/patient/chat'
        : Uri(path: '/patient/chat', queryParameters: {'doctor': doctor.id}).toString());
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
      onSubmit: (rating, comment) => _submitReview(appointment, rating, comment),
    );
  }

  Future<void> _submitReview(AppointmentModel appointment, int rating, String comment) async {
    try {
      await ref.read(patientRepositoryProvider).submitReview(
            appointmentId: appointment.id,
            rating: rating,
            comment: comment,
          );
      _showSuccess(
        'Thank you! {n}-star review submitted for Dr. {name}.'.trf({'n': rating, 'name': appointment.doctorName}),
        icon: LucideIcons.star,
      );
      // The doctor's rating changed, so cached lists are stale.
      ref.read(patientRepositoryProvider).invalidateDoctorCache();
      await _loadAppointments();
    } on ApiException catch (e) {
      _showError(e.message);
    }
  }

  /// web: "Confirm cancellation?" with Keep slot / Cancel now.
  void _cancelAppointment(AppointmentModel appointment) {
    _confirmDestructive(
      icon: LucideIcons.alertCircle,
      title: 'Confirm cancellation?'.tr,
      message: 'This will notify the doctor and cancel your time slot.'.tr,
      keepLabel: 'Keep slot',
      confirmLabel: 'Cancel now'.tr,
      onConfirm: () async {
        setState(() => _cancellingAppointmentId = appointment.id);
        try {
          await ref.read(patientRepositoryProvider).cancelAppointment(
                appointment.id,
                reason: 'Cancelled by patient',
              );
          _showSuccess('Appointment cancelled successfully');
        } on ApiException catch (e) {
          _showError(e.message);
        }
        if (mounted) setState(() => _cancellingAppointmentId = null);
        // Show what the server now holds, whether or not it worked.
        await _loadAppointments();
      },
    );
  }

  /// web: "Remove from history?" with Keep / Delete.
  void _confirmDeleteAppointment(String id) {
    _confirmDestructive(
      icon: LucideIcons.trash2,
      title: 'Remove from history?'.tr,
      message: 'This record will be permanently removed from your history.'.tr,
      keepLabel: 'Keep',
      confirmLabel: 'Delete'.tr,
      onConfirm: () => _deleteAppointment(id),
    );
  }

  void _confirmDestructive({
    required IconData icon,
    required String title,
    required String message,
    required String keepLabel,
    required String confirmLabel,
    required VoidCallback onConfirm,
  }) {
    const red = Color(0xFFEF4444);
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
        child: Padding(
          padding: const EdgeInsets.all(17),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(icon, size: 17, color: red),
                  const SizedBox(width: 6.8),
                  Expanded(
                    child: Text(
                      title.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10.2,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.02,
                        color: red,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10.2),
              Text(
                message,
                style: const TextStyle(
                  fontSize: 10.2,
                  fontWeight: FontWeight.w500,
                  color: AppColors.slate500,
                ),
              ),
              const SizedBox(height: 10.2),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: () => Navigator.of(ctx).pop(),
                    child: Text(
                      keepLabel.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.0,
                        color: AppColors.slate400,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6.8),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: red,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6.8)),
                      padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                    ),
                    onPressed: () {
                      Navigator.of(ctx).pop();
                      onConfirm();
                    },
                    child: Text(
                      confirmLabel.tr.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.0,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _deleteAppointment(String id) async {
    try {
      await ref.read(patientRepositoryProvider).deleteAppointment(id);
      _showSuccess('Record removed from history');
    } on ApiException catch (e) {
      _showError(e.message);
    }
    await _loadAppointments();
  }

  /// Shown when a request failed and there is nothing to display instead.
  Widget _buildErrorState(bool isDark, ApiException error, VoidCallback onRetry) {
    final offline = error.kind == ApiErrorKind.network || error.kind == ApiErrorKind.timeout;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(40),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 68,
              height: 68,
              decoration: BoxDecoration(
                color: const Color(0xFFDC2626).withValues(alpha: 0.08),
                shape: BoxShape.circle,
              ),
              child: Icon(
                offline ? LucideIcons.wifiOff : LucideIcons.alertTriangle,
                color: const Color(0xFFDC2626),
                size: 30,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              offline ? 'Connection problem'.tr : 'Could not load this'.tr,
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w900,
                letterSpacing: -0.4,
                color: isDark ? Colors.white : AppColors.slate900,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              error.message,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
            ),
            const SizedBox(height: 18),
            ElevatedButton.icon(
              onPressed: onRetry,
              icon: const Icon(LucideIcons.refreshCw, size: 16),
              label: Text(
                'Try Again'.tr,
                style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1.4),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 27.2, vertical: 13.6),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Shown to guests on tabs that need an account.
  Widget _buildSignInPrompt(bool isDark, {required String title, required String message}) {
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(24, 60, 24, 120),
      child: Column(
        children: [
          Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
              shape: BoxShape.circle,
            ),
            child: const Icon(LucideIcons.lock, color: Color(0xFF38B6FF), size: 32),
          ),
          const SizedBox(height: 16),
          Text(
            title.tr,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w900,
              letterSpacing: -0.4,
              color: isDark ? Colors.white : AppColors.slate900,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8)),
          ),
          const SizedBox(height: 18),
          ElevatedButton.icon(
            onPressed: () => context.go('/patient/login'),
            icon: const Icon(LucideIcons.logIn, size: 16),
            label: Text(
              'Sign In'.tr,
              style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 1.4),
            ),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primary,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 27.2, vertical: 13.6),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
            ),
          ),
          const SizedBox(height: 10),
          TextButton(
            onPressed: () => context.go('/patient/signup'),
            child: Text('Create an account'.tr),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = _isDarkModeOverride ?? (Theme.of(context).brightness == Brightness.dark);

    // Web `lg` (>= 1024 px): PatientShell drops the top navbar and the
    // bottom tab bar and shows the fixed left sidebar instead.
    if (AppResponsive.of(context).isDesktop) {
      return Scaffold(
        backgroundColor:
            isDark ? const Color(0xFF020617) : const Color(0xFFF8FAFC),
        body: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            PatientSidebar(
              currentIndex: _currentNavIndex,
              onNavigateTab: _onNavTap,
              onOpenAIModal: _openAIAssistant,
              onOpenEmergency: _openEmergencySheet,
            ),
            Expanded(child: _buildBody(isDark)),
          ],
        ),
      );
    }

    return Scaffold(
      key: _scaffoldKey,
      backgroundColor: isDark ? const Color(0xFF020617) : const Color(0xFFF8FAFC),
      // The drawer closes itself before calling these, so they must not pop
      // again: a second pop removed the dashboard route and left a blank page.
      drawer: PatientDrawerMenu(
        onNavigateTab: _onNavTap,
        onOpenAIModal: _openAIAssistant,
        onOpenEmergency: _openEmergencySheet,
      ),
      appBar: PatientNavbar(
        currentLanguage: _currentLanguage,
        onOpenDrawer: () => _scaffoldKey.currentState?.openDrawer(),
        onSelectLanguage: () => _showLanguagePicker(),
        onNavigateTab: (index) => _onNavTap(index),
      ),
      body: _buildBody(isDark),
      bottomNavigationBar: PatientMobileTabBar(
        currentIndex: _currentNavIndex,
        onTabTap: _onNavTap,
        isLoggedIn: !_isGuest,
      ),
    );
  }

  /// Shared page body — sticky search header, active view and the floating
  /// AI / emergency buttons. Used by both the mobile shell (navbar + drawer +
  /// bottom tabs) and the desktop shell (persistent sidebar), exactly as the
  /// web renders `<Outlet />` under either chrome.
  Widget _buildBody(bool isDark) {
    return Stack(
      children: [
        Column(
          children: [
            // Admin broadcasts (web shows the banner above the page content).
            const AnnouncementBanner(role: 'patients'),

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

        // Floating buttons — same order, size and colours as the web
        // (`p-2.5 rounded-xl`, AI above emergency).
        Positioned(
          right: 9,
          bottom: 11,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _buildFloatingButton(
                tooltip: 'AI Assistant'.tr,
                icon: LucideIcons.bot,
                color: const Color(0xFF38B6FF),
                shadow: const Color(0x591A73E8), // rgba(26,115,232,0.35)
                onTap: () => _openAIAssistant(),
              ),
              const SizedBox(height: 6.8),
              _buildFloatingButton(
                tooltip: 'Emergency'.tr,
                icon: LucideIcons.triangleAlert,
                color: const Color(0xFFDC2626),
                shadow: const Color(0x59DC2626), // rgba(220,38,38,0.35)
                onTap: _openEmergencySheet,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildFloatingButton({
    required String tooltip,
    required IconData icon,
    required Color color,
    required Color shadow,
    required VoidCallback onTap,
  }) {
    final radius = BorderRadius.circular(10.2);
    return Tooltip(
      message: tooltip,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: radius,
          boxShadow: [BoxShadow(color: shadow, blurRadius: 24, offset: const Offset(0, 8))],
        ),
        child: Material(
          color: color,
          borderRadius: radius,
          child: InkWell(
            borderRadius: radius,
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.all(8.5), // p-2.5
              child: Icon(icon, size: 13.6, color: Colors.white), // w-4
            ),
          ),
        ),
      ),
    );
  }

  /// Search + filters under the navbar (web: "Premium Discovery Hub").
  Widget _buildStickyHeader(bool isDark) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF020617) : Colors.white,
        boxShadow: isDark ? null : AppColors.shadowSoft,
      ),
      child: Center(
        child: ConstrainedBox(
          // web: `max-w-4xl`
          constraints: const BoxConstraints(maxWidth: 761.6),
          child: Padding(
            // web: nav gutter `px-3`, then `mt-1 pt-1 pb-1`
            padding: const EdgeInsets.fromLTRB(10.2, 6.8, 10.2, 6.8),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                PatientSearchHeader(
                  controller: _searchController,
                  selectedSpecialty: _selectedSpecialty,
                  showNearbyOnly: _showNearbyOnly,
                  isLocating: _isLocatingNearby,
                  onNearMeTap: _handleNearbyTapped,
                  onSpecialtySelected: (key) {
                    setState(() {
                      _selectedSpecialty = key;
                      _showSearchSuggestions = false;
                    });
                  },
                  onSearchTap: () {
                    if (_searchController.text.trim().isNotEmpty) {
                      setState(() => _showSearchSuggestions = true);
                    }
                  },
                  onSearchChanged: (text) {
                    setState(() => _showSearchSuggestions = text.trim().isNotEmpty);
                  },
                  onSearchSubmitted: (query) {
                    FocusScope.of(context).unfocus();
                    setState(() => _showSearchSuggestions = false);
                    final matches = _filteredDoctors;
                    if (matches.length == 1) {
                      _openDoctorProfile(matches.first);
                    }
                  },
                ),

                // Search auto-complete suggestions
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
                          doc.initials.tr,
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
                            '${doc.specialty.tr} • ${doc.city.tr}${doc.distance != null ? ' (${doc.distance!.toStringAsFixed(1)} km)' : ''}',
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
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'View Profile'.tr,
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
        if (_isGuest) {
          return _buildSignInPrompt(
            isDark,
            title: 'Sign in to see your appointments'.tr,
            message: 'Your bookings, receipts and prescriptions appear here once you sign in.'.tr,
          );
        }
        return _buildAppointmentsView(isDark);
      case 4:
        if (_isGuest) {
          return _buildSignInPrompt(
            isDark,
            title: 'Sign in to manage your profile'.tr,
            message: 'Log in or sign up to save medical history and manage visits.'.tr,
          );
        }
        return PatientProfileView(
          isDarkMode: isDark,
          onToggleTheme: () => setState(() => _isDarkModeOverride = !isDark),
        );
      case 5:
        if (_isGuest) {
          return _buildSignInPrompt(
            isDark,
            title: 'Sign in to see your Health Passport'.tr,
            message:
                    'Log in or sign up and answer a few quick questions — your doctor reads them before every visit.'
                        .tr,
          );
        }
        return HealthPassportView(
          isDarkMode: isDark,
          initialTab: _passportSeed,
        );
      case 6:
        if (_isGuest) {
          return _buildSignInPrompt(
            isDark,
            title: 'Sign in to see your Healthcare Journey'.tr,
            message:
                    'Log in or sign up — every visit, record and reply of your care appears on one timeline.'
                        .tr,
          );
        }
        return HealthcareJourneyView(
          isDarkMode: isDark,
          onAction: _onJourneyAction,
        );
      default:
        return _buildHomeView(isDark);
    }
  }

  // ==========================================
  // VIEW 0: HOME
  // ==========================================
  /// From a disease card: show doctors for that condition's specialty.
  void _findDoctorsForDisease(CommonDisease disease) {
    setState(() {
      _searchController.text = disease.specialty;
      _selectedSpecialty = 'all';
      _showEmergencyOnly = false;
      _currentNavIndex = 1; // Doctors
    });
  }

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

            // 5. Elite Top Choice Carousel
            EliteCarousel(
              eliteDoctors: _filteredEliteDoctors,
              onBookDoctor: (doctor) => _openBookingModal(doctor),
              onViewProfile: (doctor) => _openDoctorProfile(doctor),
              onUrgentBook: (doctor) => _openBookingModal(doctor, initialUrgent: true),
              onBookAt: (doctor, date, slot) => _openBookingModal(doctor, initialDate: date, initialTime: slot.time),
              nextSlots: _nextSlots,
              slotsLoading: _nextSlotsLoading,
            ),

            // 6. Common diseases (after Elite Specialists)
            CommonDiseasesSection(onFindDoctors: _findDoctorsForDisease),

            // Medical Directory header with the "Emergency Now" filter
            MedicalDirectoryHeader(
              count: filtered.length,
              showEmergencyOnly: _showEmergencyOnly,
              onToggleEmergency: () {
                setState(() => _showEmergencyOnly = !_showEmergencyOnly);
              },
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
                          Text(
                            'NEARBY SPECIALISTS • WITHIN 2 KM (2000M)'.tr,
                            style: TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                              color: AppColors.primary,
                            ),
                          ),
                          Text(
                            filtered.isNotEmpty
                                ? '{n} doctors within 2 km of your location (closest first)'.trf({'n': filtered.length})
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
            else if (_doctorsError != null && _doctors.isEmpty)
              _buildErrorState(isDark, _doctorsError!, () => _loadDoctors(forceRefresh: true))
            else if (filtered.isEmpty)
              _buildEmptyDoctorState(isDark)
            else
              ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                padding: const EdgeInsets.symmetric(horizontal: kDirectoryGutter),
                itemCount: filtered.length,
                itemBuilder: (context, index) {
                  final doctor = filtered[index];
                  return RepaintBoundary(
                    key: ValueKey('home_doc_${doctor.id}'),
                    child: _doctorCard(doctor),
                  );
                },
              ),

            // web: "View Entire Directory" under the list when it is long
            if (!_isLoadingDoctors && filtered.length > 3)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 54.4), // py-16
                child: Center(child: _buildViewDirectoryButton(isDark)),
              ),

            // The page ends with who we are, the medical disclaimer and the legal pages.
            const AppFooter(),
          ],
        ),
      ),
    );
  }

  /// Header of the Elite tab: same calm style as "Top-rated doctors" on Home.
  Widget _buildEliteHeader() {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      key: const Key('elite-header'),
      margin: const EdgeInsets.fromLTRB(16, 16, 16, 20),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: isDark ? AppColors.slate900 : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
      ),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(14)),
          child: const Icon(Icons.star_rounded, size: 26, color: Color(0xFFFBBF24)),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Top-rated doctors'.tr,
                style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                    color: isDark ? AppColors.slate100 : AppColors.slate900)),
            const SizedBox(height: 4),
            Text('Doctors with the best ratings from patients who visited them through DocLink.'.tr,
                style: TextStyle(fontSize: 13.5, height: 1.45, color: isDark ? AppColors.slate400 : AppColors.slate500)),
          ]),
        ),
      ]),
    );
  }

  /// `px-10 py-5 rounded-full border-2 border-slate-200 shadow-2xl
  /// font-black uppercase text-[10px] tracking-[0.3em] gap-6`.
  Widget _buildViewDirectoryButton(bool isDark) {
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(999),
        boxShadow: AppColors.shadowModal,
      ),
      child: Material(
        color: isDark ? AppColors.slate900 : Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(999),
          side: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate200, width: 2),
        ),
        child: InkWell(
          customBorder: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
          onTap: () => _onNavTap(1),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 34, vertical: 17),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Flexible(
                  child: Text(
                    'VIEW ENTIRE DIRECTORY'.tr,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 3.0,
                      color: isDark ? Colors.white : AppColors.slate900,
                    ),
                  ),
                ),
                const SizedBox(width: 20.4),
                Icon(LucideIcons.arrowRight, size: 24, color: isDark ? Colors.white : AppColors.slate900),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// A coloured page banner (web: `rounded-[2rem] p-8 mb-8 text-white`).
  Widget _buildPageBanner({
    required Color color,
    required double radius,
    String? pill,
    required String title,
    required double titleSize,
    required String subtitle,
  }) {
    return Container(
      // page gutter `px-4`
      margin: const EdgeInsets.fromLTRB(13.6, 13.6, 13.6, 27.2),
      padding: const EdgeInsets.all(27.2),
      width: double.infinity,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(radius),
        boxShadow: pill != null ? AppColors.shadowModal : null,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (pill != null) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.2),
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: Colors.white.withValues(alpha: 0.3)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 6.8,
                    height: 6.8,
                    decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                  ),
                  const SizedBox(width: 6.8),
                  Flexible(
                    child: Text(
                      pill.tr.toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.0,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 13.6),
          ],
          Text(
            title.tr.toUpperCase(),
            style: WebType.heading(
              size: titleSize,
              letterSpacing: -titleSize * 0.05, // tracking-tighter
              height: pill != null ? 1.0 : 1.2,
              color: Colors.white,
            ),
          ),
          SizedBox(height: pill != null ? 13.6 : 3.4),
          Text(
            subtitle.tr.toUpperCase(),
            style: TextStyle(
              fontSize: 11.9,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.19,
              height: 1.45,
              color: Colors.white.withValues(alpha: pill != null ? 0.9 : 0.8),
            ),
          ),
        ],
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
          child: (_doctorsError != null && _doctors.isEmpty)
              ? _buildErrorState(isDark, _doctorsError!, () => _loadDoctors(forceRefresh: true))
              : _buildEmptyDoctorState(isDark),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () => _loadLiveDataFromBackend(forceRefresh: true),
      color: const Color(0xFF38B6FF),
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          // web: a blue banner while a search term is active
          if (_searchController.text.trim().isNotEmpty)
            SliverToBoxAdapter(
              child: _buildPageBanner(
                color: const Color(0xFF38B6FF),
                radius: 27.2,
                title: 'Elite {search} Specialists'.trf({'search': _searchController.text.trim()}),
                titleSize: 25.5,
                subtitle: 'Showing top results for your search'.tr,
              ),
            ),
          SliverToBoxAdapter(
            child: MedicalDirectoryHeader(
              count: filtered.length,
              showEmergencyOnly: _showEmergencyOnly,
              onToggleEmergency: () {
                setState(() => _showEmergencyOnly = !_showEmergencyOnly);
              },
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: kDirectoryGutter),
            sliver: SliverList.builder(
              itemCount: filtered.length,
              itemBuilder: (context, index) {
                final doctor = filtered[index];
                return RepaintBoundary(
                  key: ValueKey('doc_${doctor.id}'),
                  child: _doctorCard(doctor),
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
          child: _buildEliteHeader(),
        ),
        if (eliteDocs.isEmpty)
          SliverToBoxAdapter(
            child: _isLoadingDoctors
                ? const Center(
                    child: Padding(
                      padding: EdgeInsets.all(40),
                      child: CircularProgressIndicator(color: Color(0xFF38B6FF)),
                    ),
                  )
                : (_doctorsError != null
                    ? _buildErrorState(isDark, _doctorsError!, () => _loadDoctors(forceRefresh: true))
                    : _buildEmptyDoctorState(isDark)),
          ),
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: kDirectoryGutter),
          sliver: SliverList.builder(
            itemCount: eliteDocs.length,
            itemBuilder: (context, index) {
              final doc = eliteDocs[index];
              return RepaintBoundary(
                key: ValueKey('elite_${doc.id}'),
                child: _doctorCard(doc),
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
    return PatientAppointmentsView(
      appointments: _appointments,
      isLoading: _isLoadingAppointments,
      cancellingId: _cancellingAppointmentId,
      errorBuilder: _appointmentsError == null
          ? null
          : (_) => _buildErrorState(isDark, _appointmentsError!, _loadAppointments),
      onFindDoctor: () => _onNavTap(1),
      onViewReceipt: _openReceiptModal,
      onViewReport: _openPrescription,
      onCancel: _cancelAppointment,
      onDelete: (app) => _confirmDeleteAppointment(app.id),
      onViewDoctor: (app) {
        for (final d in _doctors) {
          if (d.id == app.doctorId) {
            _openDoctorProfile(d);
            return;
          }
        }
      },
    );
  }

  /// The doctor's report for a completed appointment (web: PrescriptionView).
  void _openPrescription(AppointmentModel app) {
    final rx = app.prescription ?? const <String, dynamic>{};
    String text(Object? v) => v?.toString().trim() ?? '';
    final medicines = rx['medicines'] is List ? rx['medicines'] as List : const [];

    Widget section(String label, String value) {
      if (value.isEmpty) return const SizedBox.shrink();
      return Padding(
        padding: const EdgeInsets.only(bottom: 13.6),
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
            const SizedBox(height: 3.4),
            Text(
              value,
              style: const TextStyle(
                fontSize: 11.9,
                fontWeight: FontWeight.w600,
                height: 1.5,
                color: AppColors.slate800,
              ),
            ),
          ],
        ),
      );
    }

    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.white,
        insetPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 27.2),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(34)),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(27.2),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'MEDICAL REPORT'.tr,
                        style: WebType.heading(
                          size: 17,
                          letterSpacing: -0.425,
                          color: AppColors.slate900,
                        ),
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(ctx).pop(),
                      icon: const Icon(LucideIcons.x, size: 18, color: AppColors.slate400),
                    ),
                  ],
                ),
                Text(
                  [app.doctorName, app.displayDate].where((s) => s.isNotEmpty).join(' · '),
                  style: const TextStyle(
                    fontSize: 10.2,
                    fontWeight: FontWeight.w700,
                    color: AppColors.slate500,
                  ),
                ),
                const SizedBox(height: 17),
                section('Symptoms', text(rx['symptoms'])),
                section('Diagnosis', text(rx['diagnosis'])),
                if (medicines.isNotEmpty) ...[
                  Text(
                    'MEDICINES'.tr,
                    style: TextStyle(
                      fontSize: 9,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.9,
                      color: AppColors.slate400,
                    ),
                  ),
                  const SizedBox(height: 6.8),
                  for (final m in medicines)
                    if (m is Map)
                      Container(
                        width: double.infinity,
                        margin: const EdgeInsets.only(bottom: 6.8),
                        padding: const EdgeInsets.all(10.2),
                        decoration: BoxDecoration(
                          color: AppColors.slate50,
                          borderRadius: BorderRadius.circular(10.2),
                          border: Border.all(color: AppColors.slate100),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              text(m['name']),
                              style: const TextStyle(
                                fontSize: 11.9,
                                fontWeight: FontWeight.w800,
                                color: AppColors.slate900,
                              ),
                            ),
                            Text(
                              [text(m['dosage']), text(m['timing']), text(m['duration'])]
                                  .where((s) => s.isNotEmpty)
                                  .join(' · '),
                              style: const TextStyle(
                                fontSize: 10.2,
                                fontWeight: FontWeight.w600,
                                color: AppColors.slate500,
                              ),
                            ),
                          ],
                        ),
                      ),
                  const SizedBox(height: 6.8),
                ],
                section('Additional notes', text(rx['additionalNotes'])),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// After loading, ask for a review of a completed visit that has none —
  /// but only once per visit (remembered on this device), so the patient is
  /// not interrupted every time they open the app. They can still rate the
  /// visit from its appointment card.
  Future<void> _maybePromptForReview() async {
    if (_reviewPromptShown || !mounted) return;
    final pending = _appointments.where((a) => a.isCompleted && !a.isReviewed).toList();
    if (pending.isEmpty) return;
    _reviewPromptShown = true;
    Set<String> asked = {};
    SharedPreferences? prefs;
    try {
      prefs = await SharedPreferences.getInstance();
      asked = (prefs.getStringList('review_prompted_ids') ?? const []).toSet();
    } catch (_) {}
    final next = pending.where((a) => !asked.contains(a.id)).firstOrNull;
    if (next == null || !mounted) return;
    try {
      await prefs?.setStringList('review_prompted_ids', [...asked, next.id].take(200).toList());
    } catch (_) {}
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _openFeedbackModal(next);
    });
  }

  /// Offers the Health Passport questionnaire once per session while the
  /// signed-in patient still has `basicsCompleted` false — the web's
  /// first-login prompt, after the profile has actually loaded.
  void _maybePromptBasics(SessionState state) {
    if (_basicsPromptShown || !mounted) return;
    if (state.user.isEmpty) return;
    // Only prompt when the server has told us the record is unfinished
    // (the key exists only in a fresh profile payload).
    if (!state.user.containsKey('basicsCompleted')) return;
    if (state.user['basicsCompleted'] == true) return;
    _basicsPromptShown = true;
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (!mounted) return;
      final saved = await HealthPassportQuestionnaire.show(
        context,
        initial: ref.read(sessionProvider).user,
      );
      if (saved == true && mounted) {
        await ref.read(sessionProvider.notifier).refreshProfile();
      }
    });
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
                        'No doctors within 2 km (2000m)'.tr,
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: isDark ? Colors.white : const Color(0xFF0F172A),
                        ),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'No verified doctors were found within 2,000 meters of your location. Try expanding your search to view all doctors in {city}.'.trf({'city': _userCity}),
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
                          ? 'No doctors found for "{label}"'.trf({'label': emptySpecialtyLabel})
                          : 'No matching specialists found'.tr,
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
                          : 'Try searching for another condition, specialty or city.'.tr,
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
              child: Text('Reset All Filters'.tr),
            ),
          ],
        ),
      ),
    );
  }

  /// English / اردو / سنڌي — changes the whole app at once.
  void _showLanguagePicker() => LanguageSwitcher.showPicker(context);

}
