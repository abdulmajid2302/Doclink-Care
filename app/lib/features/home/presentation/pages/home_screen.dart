import 'package:flutter/material.dart';
import 'package:shimmer/shimmer.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/patient_auth_guard.dart';
import '../../../../service_locator.dart';
import '../../../../shared/theme/doclink_web_styles.dart';
import '../../../../shared/widgets/patient_discovery_widgets.dart';
import '../../../../shared/widgets/patient_home_footer.dart';
import '../../../../shared/widgets/patient_search_section.dart';
import '../../../../shared/widgets/patient_web_header.dart';
import '../../../../shared/widgets/web_doctor_list_card.dart';
import '../../../ai_health/presentation/pages/ai_health_screen.dart';
import '../../../appointments/presentation/pages/appointments_list_screen.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../doctors/data/models/doctor_model.dart';
import '../../../doctors/data/repositories/doctors_repository_impl.dart';
import '../../../doctors/presentation/pages/doctor_detail_screen.dart';
import '../../../medical_directory/presentation/pages/medical_directory_screen.dart';
import '../../../near_me/presentation/pages/near_me_screen.dart';
import '../../../profile/presentation/pages/profile_screen.dart';

/// Patient home tab — mirrors `DoctorDiscovery.jsx` on doclink.life.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, this.onSwitchToDoctors, this.onSwitchToElite});

  final VoidCallback? onSwitchToDoctors;
  final VoidCallback? onSwitchToElite;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with AutomaticKeepAliveClientMixin {
  static const _homeDoctorLimit = 3;

  final _searchController = TextEditingController();
  final _scrollController = ScrollController();
  List<DoctorModel> _eliteDoctors = [];
  List<DoctorModel> _allDoctors = [];
  bool _loadingDoctors = true;
  bool _showEmergencyOnly = false;
  String? _loadError;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadDoctors());
  }

  Future<void> _loadDoctors() async {
    if (!mounted) return;
    setState(() {
      _loadingDoctors = true;
      _loadError = null;
    });
    final repo = getIt<DoctorsRepository>();
    final eliteResult = await repo.getEliteDoctors();
    final allResult = await repo.getDoctors();
    if (!mounted) return;
    setState(() {
      eliteResult.fold((f) {
        _eliteDoctors = [];
        _loadError ??= f.message;
      }, (d) => _eliteDoctors = d);
      allResult.fold((f) {
        _allDoctors = [];
        _loadError ??= f.message;
      }, (d) => _allDoctors = d);
      _loadingDoctors = false;
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  List<DoctorModel> get _filteredDoctors {
    var list = _allDoctors;
    final query = _searchController.text.trim().toLowerCase();
    if (query.isNotEmpty) {
      list = list.where((d) {
        return d.name.toLowerCase().contains(query) ||
            d.specialization.toLowerCase().contains(query) ||
            d.city.toLowerCase().contains(query);
      }).toList();
    }
    if (_showEmergencyOnly) {
      list = list.where((d) => d.isEmergencyAvailable).toList();
    }
    return list;
  }

  Future<void> _bookDoctor(DoctorModel doctor) async {
    if (!await PatientAuthGuard.ensureAuthenticated(context)) return;
    if (!mounted) return;
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => BookingFlowScreen(doctor: doctor)),
    );
  }

  void _runSearch() {
    final query = _searchController.text.trim();
    getIt<DoctorsRepository>().getDoctors(searchQuery: query.isEmpty ? null : query).then((result) {
      if (!mounted) return;
      result.fold((_) {}, (doctors) => setState(() => _allDoctors = doctors));
    });
  }

  void _openAi() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const AiHealthScreen()),
    );
  }

  void _openDoctorProfile(DoctorModel doctor) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => DoctorDetailScreen(doctorId: doctor.id)),
    );
  }

  Future<void> _openClinicMap(DoctorModel doctor) async {
    final query = Uri.encodeComponent(
      '${doctor.clinicName ?? 'Clinic'}, ${doctor.address ?? ''} ${doctor.city} (${doctor.name})',
    );
    final uri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$query');
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  void _showCategories() {
    final specialties = _allDoctors.map((d) => d.specialization).toSet().toList()..sort();
    showModalBottomSheet<void>(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.all(16),
          children: [
            Text(AppStrings.allCategories, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 12),
            ...specialties.map(
              (specialty) => ListTile(
                title: Text(specialty),
                onTap: () {
                  Navigator.pop(context);
                  _searchController.text = specialty;
                  _runSearch();
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final filtered = _filteredDoctors;
    final previewDoctors = filtered.take(_homeDoctorLimit).toList();
    final subtitleCount = _showEmergencyOnly
        ? AppStrings.emergencyOnly
        : (filtered.isEmpty
            ? AppStrings.showingVerifiedExperts
            : 'SHOWING ${filtered.length} VERIFIED EXPERTS');

    return ColoredBox(
      color: DocLinkWebStyles.slate50,
      child: RefreshIndicator(
        onRefresh: _loadDoctors,
        child: ListView(
          controller: _scrollController,
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.only(bottom: 72 + MediaQuery.paddingOf(context).bottom),
          children: [
            PatientWebHeader(
              onSignIn: () => PatientAuthGuard.ensureAuthenticated(context),
              onSignUp: () => PatientAuthGuard.openSignUp(context),
              onJoinAsDoctor: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(AppStrings.comingSoon)),
                );
              },
            ),
            PatientSearchSection(
              controller: _searchController,
              onSearch: _runSearch,
              onNearMe: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const NearMeScreen()),
              ),
              onCategory: _showCategories,
            ),
            PatientAiHeroCard(onTap: _openAi),
            PatientTeleconsultCard(
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(AppStrings.comingSoon)),
                );
              },
            ),
            const PatientHealthRoadmapCard(),
            if (_eliteDoctors.isNotEmpty) ...[
              PatientDiscoverySectionHeader(
                title: AppStrings.eliteSpecialists,
                subtitle: AppStrings.eliteRecommended,
                icon: Icons.star_rounded,
                badgeColor: AppColors.warningAmber,
              ),
              SizedBox(
                height: 340,
                child: _loadingDoctors
                    ? _horizontalSkeleton()
                    : ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
                        itemCount: _eliteDoctors.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 24),
                        itemBuilder: (context, index) {
                          final doctor = _eliteDoctors[index];
                          return PatientEliteCarouselCard(
                            doctor: doctor,
                            onBook: () => _bookDoctor(doctor),
                            onTap: () => _openDoctorProfile(doctor),
                          );
                        },
                      ),
              ),
            ],
            PatientDiscoverySectionHeader(
              title: AppStrings.medicalDirectory,
              subtitle: subtitleCount,
              icon: Icons.medical_services_outlined,
              badgeColor: AppColors.docLinkBlue,
              rotateBadge: true,
              trailing: Material(
                color: _showEmergencyOnly ? AppColors.errorRed : AppColors.white,
                borderRadius: BorderRadius.circular(999),
                child: InkWell(
                  onTap: () => setState(() => _showEmergencyOnly = !_showEmergencyOnly),
                  borderRadius: BorderRadius.circular(999),
                  child: Ink(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: _showEmergencyOnly ? AppColors.errorRed : const Color(0xFFFECACA),
                      ),
                      boxShadow: _showEmergencyOnly
                          ? [
                              BoxShadow(
                                color: AppColors.errorRed.withValues(alpha: 0.25),
                                blurRadius: 16,
                                offset: const Offset(0, 4),
                              ),
                            ]
                          : null,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.error_outline,
                          size: 14,
                          color: _showEmergencyOnly ? Colors.white : AppColors.errorRed,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          AppStrings.emergencyNow,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.2,
                            color: _showEmergencyOnly ? Colors.white : AppColors.errorRed,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            if (_loadingDoctors)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Column(
                  children: List.generate(3, (_) => Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: _doctorCardSkeleton(),
                  )),
                ),
              )
            else if (_loadError != null && previewDoctors.isEmpty)
              Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    Text(_loadError!, textAlign: TextAlign.center),
                    const SizedBox(height: 12),
                    ElevatedButton(onPressed: _loadDoctors, child: const Text('Retry')),
                  ],
                ),
              )
            else if (previewDoctors.isEmpty)
              Padding(
                padding: const EdgeInsets.all(32),
                child: Text(AppStrings.noDoctorsFound, textAlign: TextAlign.center),
              )
            else
              ...previewDoctors.map(
                (doctor) => Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 20),
                  child: WebDoctorListCard(
                    doctor: doctor,
                    onBook: () => _bookDoctor(doctor),
                    onTap: () => _openDoctorProfile(doctor),
                    onLocation: () => _openClinicMap(doctor),
                  ),
                ),
              ),
            if (filtered.length > _homeDoctorLimit)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                child: Center(
                  child: OutlinedButton.icon(
                    onPressed: widget.onSwitchToDoctors ?? () {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(builder: (_) => const MedicalDirectoryScreen()),
                      );
                    },
                    icon: const Icon(Icons.arrow_forward),
                    label: Text(AppStrings.viewEntireDirectory),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: DocLinkWebStyles.slate900,
                      backgroundColor: AppColors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 20),
                      side: BorderSide(color: DocLinkWebStyles.slate100, width: 2),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                      textStyle: const TextStyle(
                        fontWeight: FontWeight.w900,
                        fontSize: 10,
                        letterSpacing: 3,
                      ),
                    ),
                  ),
                ),
              ),
            PatientHomeFooter(
              onFindDoctors: () => widget.onSwitchToDoctors?.call(),
              onBookSessions: () => PatientAuthGuard.ensureAuthenticated(context),
              onAppointmentHistory: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const AppointmentsListScreen()),
              ),
              onPatientProfile: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const ProfileScreen()),
              ),
              onDoctorPortal: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(AppStrings.comingSoon)),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _horizontalSkeleton() {
    return ListView.separated(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      itemCount: 3,
      separatorBuilder: (_, __) => const SizedBox(width: 24),
      itemBuilder: (_, __) => Shimmer.fromColors(
        baseColor: DocLinkWebStyles.slate100,
        highlightColor: Colors.white,
        child: Container(
          width: 260,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(DocLinkWebStyles.radiusXl),
          ),
        ),
      ),
    );
  }

  Widget _doctorCardSkeleton() {
    return Shimmer.fromColors(
      baseColor: DocLinkWebStyles.slate100,
      highlightColor: Colors.white,
      child: Container(
        height: 220,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(DocLinkWebStyles.radius2Rem),
        ),
      ),
    );
  }
}
