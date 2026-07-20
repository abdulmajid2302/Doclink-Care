import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/patient_auth_guard.dart';
import '../../../../service_locator.dart';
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

/// doclink.life patient home dashboard — full featured default screen.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, this.onSwitchToDoctors, this.onSwitchToElite});

  final VoidCallback? onSwitchToDoctors;
  final VoidCallback? onSwitchToElite;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _searchController = TextEditingController();
  final _aiController = TextEditingController();
  List<DoctorModel> _eliteDoctors = [];
  List<DoctorModel> _allDoctors = [];
  bool _loadingDoctors = true;
  String? _loadError;

  @override
  void initState() {
    super.initState();
    _loadDoctors();
  }

  Future<void> _loadDoctors() async {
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
    _aiController.dispose();
    super.dispose();
  }

  Future<void> _bookDoctor(BuildContext context, DoctorModel doctor) async {
    if (!await PatientAuthGuard.ensureAuthenticated(context)) return;
    if (!context.mounted) return;
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => BookingFlowScreen(doctor: doctor)),
    );
  }

  void _runSearch() {
    final query = _searchController.text.trim();
    getIt<DoctorsRepository>().getDoctors(searchQuery: query.isEmpty ? null : query).then((result) {
      if (!mounted) return;
      result.fold((_) {}, (doctors) {
        setState(() => _allDoctors = doctors);
        widget.onSwitchToDoctors?.call();
      });
    });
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
    final previewDoctors = _allDoctors.take(6).toList();

    return ColoredBox(
      color: AppColors.lightBackground,
      child: RefreshIndicator(
        onRefresh: _loadDoctors,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
          SliverToBoxAdapter(
            child: PatientWebHeader(
              onSignIn: () => PatientAuthGuard.ensureAuthenticated(context),
              onSignUp: () => PatientAuthGuard.openSignUp(context),
              onJoinAsDoctor: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(AppStrings.comingSoon)),
                );
              },
            ),
          ),
          SliverToBoxAdapter(
            child: PatientSearchSection(
              controller: _searchController,
              onSearch: _runSearch,
              onNearMe: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const NearMeScreen()),
              ),
              onCategory: _showCategories,
            ),
          ),
          SliverToBoxAdapter(child: _AiHeroCard(controller: _aiController)),
          SliverToBoxAdapter(child: _PromoSection()),
          SliverToBoxAdapter(child: _EliteSectionHeader(onViewAll: widget.onSwitchToElite)),
          SliverToBoxAdapter(
            child: SizedBox(
              height: 280,
              child: _loadingDoctors
                  ? const Center(child: CircularProgressIndicator())
                  : _eliteDoctors.isEmpty
                      ? Center(child: Text(AppStrings.noDoctorsFound))
                      : ListView.separated(
                          scrollDirection: Axis.horizontal,
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          itemCount: _eliteDoctors.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 12),
                          itemBuilder: (context, index) {
                            final doctor = _eliteDoctors[index];
                            return _EliteCarouselCard(
                              doctor: doctor,
                              onBook: () => _bookDoctor(context, doctor),
                              onTap: () => Navigator.of(context).push(
                                MaterialPageRoute<void>(
                                  builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
                                ),
                              ),
                            );
                          },
                        ),
            ),
          ),
          SliverToBoxAdapter(child: _DirectorySectionHeader(count: _allDoctors.length)),
          if (_loadingDoctors)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
              ),
            )
          else if (_loadError != null && previewDoctors.isEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    Text(_loadError!, textAlign: TextAlign.center),
                    const SizedBox(height: 12),
                    ElevatedButton(onPressed: _loadDoctors, child: const Text('Retry')),
                  ],
                ),
              ),
            )
          else if (previewDoctors.isEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Text(AppStrings.noDoctorsFound, textAlign: TextAlign.center),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              sliver: SliverList.separated(
                itemCount: previewDoctors.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final doctor = previewDoctors[index];
                  return WebDoctorListCard(
                    doctor: doctor,
                    onBook: () => _bookDoctor(context, doctor),
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
                      ),
                    ),
                  );
                },
              ),
            ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              child: OutlinedButton.icon(
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const MedicalDirectoryScreen()),
                ),
                icon: const Icon(Icons.arrow_forward),
                label: Text(AppStrings.viewEntireDirectory),
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: PatientHomeFooter(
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
          ),
        ],
        ),
      ),
    );
  }
}

class _AiHeroCard extends StatelessWidget {
  const _AiHeroCard({required this.controller});
  final TextEditingController controller;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0B1220), Color(0xFF1E293B)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: AppColors.navy.withValues(alpha: 0.2),
            blurRadius: 24,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.docLinkBlue.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.auto_awesome, color: AppColors.docLinkBlue, size: 12),
                const SizedBox(width: 4),
                Text(
                  AppStrings.smartDiscovery,
                  style: const TextStyle(color: AppColors.docLinkBlue, fontSize: 10, fontWeight: FontWeight.w700),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          RichText(
            text: const TextSpan(
              style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800, color: AppColors.white, height: 1.1),
              children: [
                TextSpan(text: 'AI Disease '),
                TextSpan(text: 'Detector', style: TextStyle(color: AppColors.docLinkBlue)),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Text(AppStrings.aiDiseaseSubtitle, style: TextStyle(color: AppColors.white.withValues(alpha: 0.75))),
          const SizedBox(height: 18),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: Colors.white.withValues(alpha: 0.08)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppStrings.whatBringsYouIn,
                  style: TextStyle(color: AppColors.white.withValues(alpha: 0.55), fontSize: 12),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: controller,
                        style: const TextStyle(color: AppColors.white),
                        decoration: InputDecoration(
                          hintText: AppStrings.whatBringsYouIn,
                          hintStyle: TextStyle(color: AppColors.white.withValues(alpha: 0.4)),
                          filled: true,
                          fillColor: Colors.white.withValues(alpha: 0.08),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                            borderSide: BorderSide.none,
                          ),
                          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton.icon(
                      onPressed: () => Navigator.of(context).push(
                        MaterialPageRoute<void>(builder: (_) => const AiHealthScreen()),
                      ),
                      icon: const Icon(Icons.smart_toy_outlined, size: 18),
                      label: Text(AppStrings.askAi),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.docLinkBlue,
                        foregroundColor: AppColors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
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
  }
}

class _PromoSection extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      child: Column(
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF38B6FF), Color(0xFF2A9BDB)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: AppColors.docLinkBlue.withValues(alpha: 0.25),
                  blurRadius: 20,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: const Icon(Icons.videocam_outlined, color: AppColors.white),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        AppStrings.liveTeleconsults,
                        style: const TextStyle(color: AppColors.white, fontWeight: FontWeight.w800, fontSize: 14),
                      ),
                      Text(
                        AppStrings.instantExpertAccess,
                        style: TextStyle(color: AppColors.white.withValues(alpha: 0.85), fontSize: 11),
                      ),
                    ],
                  ),
                ),
                const Icon(Icons.local_hospital_outlined, color: Colors.white24, size: 72),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppColors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: AppColors.borderLight),
              boxShadow: [
                BoxShadow(
                  color: AppColors.navy.withValues(alpha: 0.04),
                  blurRadius: 16,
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
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: AppColors.greenLight,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.verified_user_outlined, color: AppColors.secondaryGreen, size: 18),
                    ),
                    const SizedBox(width: 10),
                    Text(
                      AppStrings.healthRoadmap,
                      style: const TextStyle(
                        color: AppColors.secondaryGreen,
                        fontWeight: FontWeight.w800,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _RoadmapStep('01', AppStrings.roadmapSymptoms, Icons.monitor_heart_outlined),
                    _RoadmapStep('02', AppStrings.roadmapMatch, Icons.person_search_outlined),
                    _RoadmapStep('03', AppStrings.roadmapBook, Icons.calendar_month_outlined),
                    _RoadmapStep('04', AppStrings.roadmapCare, Icons.medical_services_outlined),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _RoadmapStep extends StatelessWidget {
  const _RoadmapStep(this.number, this.label, this.icon);
  final String number;
  final String label;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(
            color: AppColors.lightBlueHighlight,
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.docLinkBlue.withValues(alpha: 0.2)),
          ),
          child: Icon(icon, color: AppColors.docLinkBlue, size: 20),
        ),
        const SizedBox(height: 6),
        Text(number, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: AppColors.textGray)),
        Text(label, style: const TextStyle(fontSize: 8, fontWeight: FontWeight.w700, color: AppColors.textGray)),
      ],
    );
  }
}

class _EliteSectionHeader extends StatelessWidget {
  const _EliteSectionHeader({this.onViewAll});
  final VoidCallback? onViewAll;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 12),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: const BoxDecoration(color: AppColors.eliteGold, shape: BoxShape.circle),
            child: const Icon(Icons.star, color: AppColors.white),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppStrings.eliteSpecialists.toUpperCase(),
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: AppColors.navy,
                      ),
                ),
                Text(
                  AppStrings.eliteRecommended,
                  style: const TextStyle(
                    color: AppColors.warningAmber,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
          if (onViewAll != null)
            TextButton(onPressed: onViewAll, child: Text(AppStrings.viewAll)),
        ],
      ),
    );
  }
}

class _DirectorySectionHeader extends StatelessWidget {
  const _DirectorySectionHeader({required this.count});
  final int count;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
      child: Row(
        children: [
          const Icon(Icons.medical_services_outlined, color: AppColors.docLinkBlue, size: 24),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppStrings.medicalDirectory.toUpperCase(),
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: AppColors.navy,
                      ),
                ),
                Text(
                  count > 0 ? 'SHOWING $count VERIFIED EXPERTS' : AppStrings.showingVerifiedExperts,
                  style: const TextStyle(color: AppColors.docLinkBlue, fontSize: 11, fontWeight: FontWeight.w700),
                ),
              ],
            ),
          ),
          OutlinedButton.icon(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(AppStrings.emergencyNow)),
              );
            },
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.errorRed,
              side: const BorderSide(color: AppColors.errorRed),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
            ),
            icon: const Icon(Icons.error_outline, size: 14),
            label: Text(AppStrings.emergencyNow, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }
}

class _EliteCarouselCard extends StatelessWidget {
  const _EliteCarouselCard({
    required this.doctor,
    required this.onBook,
    required this.onTap,
  });

  final DoctorModel doctor;
  final VoidCallback onBook;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 180,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppColors.borderLight),
          boxShadow: [
            BoxShadow(
              color: AppColors.navy.withValues(alpha: 0.05),
              blurRadius: 16,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: AppColors.eliteGold.withValues(alpha: 0.25),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Center(
                child: Text(
                  doctor.name.isNotEmpty ? doctor.name[0].toUpperCase() : 'D',
                  style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: AppColors.navy),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text(doctor.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800)),
            Text(doctor.specialization.toUpperCase(), style: const TextStyle(color: AppColors.docLinkBlue, fontSize: 10, fontWeight: FontWeight.w700)),
            Row(
              children: [
                const Icon(Icons.star, color: AppColors.eliteGold, size: 14),
                Text(doctor.rating.toStringAsFixed(1)),
              ],
            ),
            const Spacer(),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: onBook,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.navy,
                  foregroundColor: AppColors.white,
                ),
                child: Text(AppStrings.bookNowUpper),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
