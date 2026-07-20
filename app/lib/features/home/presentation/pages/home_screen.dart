import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/promo_images.dart';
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

/// doclink.life patient home — all features visible immediately after splash.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, this.onSwitchToDoctors, this.onSwitchToElite});

  final VoidCallback? onSwitchToDoctors;
  final VoidCallback? onSwitchToElite;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with AutomaticKeepAliveClientMixin {
  final _searchController = TextEditingController();
  final _aiController = TextEditingController();
  final _scrollController = ScrollController();
  List<DoctorModel> _eliteDoctors = [];
  List<DoctorModel> _allDoctors = [];
  bool _loadingDoctors = true;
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
    _aiController.dispose();
    _scrollController.dispose();
    super.dispose();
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
    final previewDoctors = _allDoctors.take(8).toList();

    return Container(
      color: AppColors.lightBackground,
      width: double.infinity,
      height: double.infinity,
      child: RefreshIndicator(
        onRefresh: _loadDoctors,
        child: ListView(
          controller: _scrollController,
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.only(bottom: 24),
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
            _AiHeroCard(controller: _aiController, onAskAi: _openAi),
            const SizedBox(height: 8),
            _TeleconsultPromoCard(),
            const SizedBox(height: 12),
            _HealthRoadmapCard(),
            const SizedBox(height: 8),
            _EliteSectionHeader(onViewAll: widget.onSwitchToElite),
            SizedBox(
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
                              onBook: () => _bookDoctor(doctor),
                              onTap: () => Navigator.of(context).push(
                                MaterialPageRoute<void>(
                                  builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
                                ),
                              ),
                            );
                          },
                        ),
            ),
            _DirectorySectionHeader(count: _allDoctors.length),
            if (_loadingDoctors)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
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
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                  child: WebDoctorListCard(
                    doctor: doctor,
                    onBook: () => _bookDoctor(doctor),
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
                      ),
                    ),
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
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
            _AccessibilityVoiceGuide(),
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
}

class _AiHeroCard extends StatelessWidget {
  const _AiHeroCard({required this.controller, required this.onAskAi});
  final TextEditingController controller;
  final VoidCallback onAskAi;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0B1220), Color(0xFF162032)],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
        borderRadius: BorderRadius.circular(28),
        boxShadow: [
          BoxShadow(
            color: AppColors.navy.withValues(alpha: 0.25),
            blurRadius: 28,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
            decoration: BoxDecoration(
              color: AppColors.docLinkBlue.withValues(alpha: 0.18),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.auto_awesome, color: AppColors.docLinkBlue.withValues(alpha: 0.9), size: 13),
                const SizedBox(width: 6),
                Text(
                  AppStrings.smartDiscovery,
                  style: TextStyle(
                    color: AppColors.docLinkBlue.withValues(alpha: 0.95),
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          RichText(
            textAlign: TextAlign.center,
            text: const TextSpan(
              style: TextStyle(fontSize: 34, fontWeight: FontWeight.w800, height: 1.05),
              children: [
                TextSpan(text: 'AI Disease\n', style: TextStyle(color: AppColors.white)),
                TextSpan(text: 'Detector', style: TextStyle(color: AppColors.docLinkBlue)),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text(
            AppStrings.aiDiseaseSubtitle,
            textAlign: TextAlign.center,
            style: TextStyle(color: AppColors.white.withValues(alpha: 0.72), height: 1.45, fontSize: 14),
          ),
          const SizedBox(height: 20),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFF1A2332),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.white.withValues(alpha: 0.06)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppStrings.whatBringsYouIn,
                  style: TextStyle(color: AppColors.white.withValues(alpha: 0.55), fontSize: 13),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: controller,
                  style: const TextStyle(color: AppColors.white),
                  decoration: InputDecoration(
                    hintText: 'e.g. headache, fever, chest pain…',
                    hintStyle: TextStyle(color: AppColors.white.withValues(alpha: 0.35)),
                    filled: true,
                    fillColor: Colors.white.withValues(alpha: 0.06),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: onAskAi,
                    icon: const Icon(Icons.smart_toy_outlined, size: 20),
                    label: Text(AppStrings.askAi),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.docLinkBlue,
                      foregroundColor: AppColors.white,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      textStyle: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TeleconsultPromoCard extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      height: 168,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF4BC9F2), Color(0xFF38B6FF), Color(0xFF2A9BDB)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: AppColors.docLinkBlue.withValues(alpha: 0.35),
            blurRadius: 24,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned(
            right: -8,
            bottom: 0,
            top: 12,
            width: 140,
            child: CachedNetworkImage(
              imageUrl: PromoImages.teleconsultDoctor,
              fit: BoxFit.cover,
              alignment: Alignment.topCenter,
              placeholder: (_, __) => const Center(child: Icon(Icons.person, color: Colors.white54, size: 64)),
              errorWidget: (_, __, ___) => const Icon(Icons.medical_services, color: Colors.white54, size: 72),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.22),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(Icons.phone_in_talk_outlined, color: AppColors.white, size: 22),
                ),
                const Spacer(),
                Text(
                  AppStrings.liveTeleconsults,
                  style: const TextStyle(color: AppColors.white, fontWeight: FontWeight.w800, fontSize: 15, letterSpacing: 0.5),
                ),
                Text(
                  AppStrings.instantExpertAccess,
                  style: TextStyle(color: AppColors.white.withValues(alpha: 0.9), fontSize: 11, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _HealthRoadmapCard extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(color: AppColors.navy.withValues(alpha: 0.05), blurRadius: 20, offset: const Offset(0, 8)),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned(
            right: 0,
            top: 0,
            bottom: 0,
            width: 130,
            child: CachedNetworkImage(
              imageUrl: PromoImages.healthRoadmapDoctor,
              fit: BoxFit.cover,
              alignment: Alignment.topCenter,
              placeholder: (_, __) => ColoredBox(color: AppColors.lightBlueHighlight),
              errorWidget: (_, __, ___) => ColoredBox(
                color: AppColors.lightBlueHighlight,
                child: Icon(Icons.person, color: AppColors.docLinkBlue.withValues(alpha: 0.4), size: 48),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 120, 20),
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
                      style: const TextStyle(color: AppColors.secondaryGreen, fontWeight: FontWeight.w800, fontSize: 12),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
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
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: AppColors.lightBlueHighlight,
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.docLinkBlue.withValues(alpha: 0.25)),
          ),
          child: Icon(icon, color: AppColors.docLinkBlue, size: 18),
        ),
        const SizedBox(height: 6),
        Text(number, style: const TextStyle(fontSize: 8, fontWeight: FontWeight.w800, color: AppColors.textGray)),
        Text(label, style: const TextStyle(fontSize: 7, fontWeight: FontWeight.w700, color: AppColors.textGray)),
      ],
    );
  }
}

class _AccessibilityVoiceGuide extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
      child: Material(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(16),
        elevation: 2,
        shadowColor: AppColors.navy.withValues(alpha: 0.08),
        child: InkWell(
          onTap: () {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(AppStrings.comingSoon)),
            );
          },
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppColors.docLinkBlue.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.headset_mic_outlined, color: AppColors.docLinkBlue, size: 20),
                ),
                const SizedBox(width: 12),
                const Text(
                  'ACCESSIBILITY\nVOICE GUIDE',
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, height: 1.3, color: AppColors.navy),
                ),
              ],
            ),
          ),
        ),
      ),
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
                  style: const TextStyle(color: AppColors.warningAmber, fontSize: 10, fontWeight: FontWeight.w700),
                ),
              ],
            ),
          ),
          if (onViewAll != null) TextButton(onPressed: onViewAll, child: Text(AppStrings.viewAll)),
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
              ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppStrings.emergencyNow)));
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
            BoxShadow(color: AppColors.navy.withValues(alpha: 0.05), blurRadius: 16, offset: const Offset(0, 6)),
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
              clipBehavior: Clip.antiAlias,
              child: doctor.profileImage?.isNotEmpty == true
                  ? CachedNetworkImage(imageUrl: doctor.profileImage!, fit: BoxFit.cover)
                  : Center(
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
                style: ElevatedButton.styleFrom(backgroundColor: AppColors.navy, foregroundColor: AppColors.white),
                child: Text(AppStrings.bookNowUpper),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
