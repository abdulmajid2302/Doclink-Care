import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/patient_auth_guard.dart';
import '../../../../shared/widgets/web_doctor_grid_card.dart';
import '../../../ai_health/presentation/pages/ai_health_screen.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../../../service_locator.dart';
import '../../../doctors/data/models/doctor_model.dart';
import '../../../doctors/data/repositories/doctors_repository_impl.dart';
import '../../../doctors/presentation/pages/doctor_detail_screen.dart';
import '../../../medical_directory/presentation/pages/medical_directory_screen.dart';
import '../../../near_me/presentation/pages/near_me_screen.dart';

/// doclink.life patient home dashboard (guest + authenticated).
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _sectionTab = 0;
  final _searchController = TextEditingController();
  final _aiController = TextEditingController();
  List<DoctorModel> _eliteDoctors = [];
  List<DoctorModel> _allDoctors = [];
  bool _loadingDoctors = true;

  @override
  void initState() {
    super.initState();
    _loadDoctors();
  }

  Future<void> _loadDoctors() async {
    setState(() => _loadingDoctors = true);
    final repo = getIt<DoctorsRepository>();
    final eliteResult = await repo.getEliteDoctors();
    final allResult = await repo.getDoctors();
    if (!mounted) return;
    setState(() {
      eliteResult.fold((_) => _eliteDoctors = [], (d) => _eliteDoctors = d);
      allResult.fold((_) => _allDoctors = [], (d) => _allDoctors = d);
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
      result.fold((_) {}, (doctors) => setState(() {
            _allDoctors = doctors;
            _sectionTab = 1;
          }));
    });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthBloc>().state;
    final displayName = auth is AuthAuthenticated ? auth.user.fullName : AppStrings.guestFriend;

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      floatingActionButton: FloatingActionButton(
        backgroundColor: AppColors.docLinkBlue,
        onPressed: () => Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => const AiHealthScreen()),
        ),
        child: const Icon(Icons.smart_toy_outlined),
      ),
      body: SafeArea(
        child: CustomScrollView(
          slivers: [
            SliverToBoxAdapter(
              child: _TopBar(
                onJoinAsDoctor: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(AppStrings.comingSoon)),
                  );
                },
                onSignIn: () => PatientAuthGuard.ensureAuthenticated(context),
                onSignUp: () => PatientAuthGuard.openSignUp(context),
              ),
            ),
            SliverToBoxAdapter(child: _GreetingRow(name: displayName, selectedTab: _sectionTab, onTab: (i) => setState(() => _sectionTab = i))),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                child: _SearchBar(
                  controller: _searchController,
                  onSearch: _runSearch,
                  onNearMe: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(builder: (_) => const NearMeScreen()),
                  ),
                ),
              ),
            ),
            if (_sectionTab == 0) ...[
              SliverToBoxAdapter(child: _AiHeroCard(controller: _aiController)),
              SliverToBoxAdapter(child: _PromoRow()),
              SliverToBoxAdapter(child: _SectionTitle(icon: Icons.star, iconColor: AppColors.eliteGold, title: AppStrings.eliteSpecialists, subtitle: AppStrings.eliteRecommended)),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 260,
                  child: _loadingDoctors
                      ? const Center(child: CircularProgressIndicator())
                      : ListView.separated(
                          scrollDirection: Axis.horizontal,
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          itemCount: _eliteDoctors.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 12),
                          itemBuilder: (context, index) {
                            final doctor = _eliteDoctors[index];
                            return WebEliteDoctorCard(
                              doctor: doctor,
                              onBook: () => _bookDoctor(context, doctor),
                            );
                          },
                        ),
                ),
              ),
            ],
            SliverToBoxAdapter(
              child: _SectionTitle(
                icon: Icons.medical_services_outlined,
                iconColor: AppColors.docLinkBlue,
                title: AppStrings.medicalDirectory,
                subtitle: AppStrings.showingVerifiedExperts,
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              sliver: _loadingDoctors
                  ? const SliverFillRemaining(child: Center(child: CircularProgressIndicator()))
                  : SliverGrid(
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 2,
                        childAspectRatio: 0.62,
                        crossAxisSpacing: 12,
                        mainAxisSpacing: 12,
                      ),
                      delegate: SliverChildBuilderDelegate(
                        (context, index) {
                          final doctors = _sectionTab == 2
                              ? _allDoctors.where((d) => d.isElite || d.rating >= 4).toList()
                              : _allDoctors;
                          if (index >= doctors.length) return null;
                          final doctor = doctors[index];
                          return WebDoctorGridCard(
                            doctor: doctor,
                            onBook: () => _bookDoctor(context, doctor),
                            onTap: () => Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => DoctorDetailScreen(doctorId: doctor.id),
                              ),
                            ),
                          );
                        },
                        childCount: (_sectionTab == 2
                                ? _allDoctors.where((d) => d.isElite || d.rating >= 4)
                                : _allDoctors)
                            .length,
                      ),
                    ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(24),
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
          ],
        ),
      ),
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar({
    required this.onJoinAsDoctor,
    required this.onSignIn,
    required this.onSignUp,
  });

  final VoidCallback onJoinAsDoctor;
  final VoidCallback onSignIn;
  final VoidCallback onSignUp;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Align(
            alignment: Alignment.centerRight,
            child: TextButton.icon(
              onPressed: onJoinAsDoctor,
              icon: const Icon(Icons.medical_services_outlined, size: 18),
              label: Text(
                AppStrings.joinAsDoctor,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
              style: TextButton.styleFrom(foregroundColor: AppColors.docLinkGreen),
            ),
          ),
          Row(
            children: [
              Image.asset(
                AppConstants.docLinkLogoAsset,
                width: 36,
                height: 36,
                errorBuilder: (_, __, ___) =>
                    const Icon(Icons.local_hospital, color: AppColors.docLinkGreen),
              ),
              const SizedBox(width: 8),
              RichText(
                text: const TextSpan(
                  style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
                  children: [
                    TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
                    TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
                  ],
                ),
              ),
              const Spacer(),
              TextButton(onPressed: onSignIn, child: Text(AppStrings.signIn)),
              const SizedBox(width: 4),
              ElevatedButton(
                onPressed: onSignUp,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.docLinkBlue,
                  foregroundColor: AppColors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                ),
                child: Text(AppStrings.signup),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _GreetingRow extends StatelessWidget {
  const _GreetingRow({required this.name, required this.selectedTab, required this.onTab});

  final String name;
  final int selectedTab;
  final ValueChanged<int> onTab;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: Column(
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AppColors.docLinkBlue,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.monitor_heart_outlined, color: AppColors.white),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${AppStrings.hiGuest.split(',').first}, $name',
                      style: Theme.of(context).textTheme.displaySmall?.copyWith(
                            color: AppColors.docLinkBlue,
                            fontWeight: FontWeight.w800,
                          )),
                  Text('• ${AppStrings.secureAccess}',
                      style: Theme.of(context).textTheme.bodyMedium),
                ],
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _NavChip(label: AppStrings.home, selected: selectedTab == 0, onTap: () => onTab(0)),
              _NavChip(label: AppStrings.doctors, selected: selectedTab == 1, onTap: () => onTab(1)),
              _NavChip(label: AppStrings.professionalElite, selected: selectedTab == 2, onTap: () => onTab(2)),
            ],
          ),
        ],
      ),
    );
  }
}

class _NavChip extends StatelessWidget {
  const _NavChip({required this.label, required this.selected, required this.onTap});

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: AppColors.white,
        backgroundColor: AppColors.white.withValues(alpha: 0.5),
      ),
    );
  }
}

class _SearchBar extends StatelessWidget {
  const _SearchBar({required this.controller, required this.onSearch, required this.onNearMe});

  final TextEditingController controller;
  final VoidCallback onSearch;
  final VoidCallback onNearMe;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(999),
        boxShadow: [
          BoxShadow(color: AppColors.navy.withValues(alpha: 0.08), blurRadius: 24, offset: const Offset(0, 8)),
        ],
      ),
      child: Row(
        children: [
          const SizedBox(width: 16),
          const Icon(Icons.search, color: AppColors.docLinkBlue),
          Expanded(
            child: TextField(
              controller: controller,
              decoration: InputDecoration(
                hintText: AppStrings.searchDoctorsHint,
                border: InputBorder.none,
              ),
              onSubmitted: (_) => onSearch(),
            ),
          ),
          TextButton(onPressed: onSearch, child: Text(AppStrings.allCategories, style: const TextStyle(fontSize: 11))),
          Container(width: 1, height: 24, color: AppColors.borderGray),
          TextButton.icon(
            onPressed: onNearMe,
            icon: const Icon(Icons.near_me, size: 16),
            label: Text(AppStrings.nearMe, style: const TextStyle(fontSize: 11)),
          ),
        ],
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
      margin: const EdgeInsets.all(16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0B1220), Color(0xFF1E293B)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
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
            child: Text(AppStrings.smartDiscovery,
                style: const TextStyle(color: AppColors.docLinkBlue, fontSize: 10, fontWeight: FontWeight.w700)),
          ),
          const SizedBox(height: 12),
          RichText(
            text: const TextSpan(
              style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: AppColors.white),
              children: [
                TextSpan(text: 'AI Disease '),
                TextSpan(text: 'Detector', style: TextStyle(color: AppColors.docLinkBlue)),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Text(AppStrings.aiDiseaseSubtitle, style: TextStyle(color: AppColors.white.withValues(alpha: 0.75))),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: controller,
                  style: const TextStyle(color: AppColors.white),
                  decoration: InputDecoration(
                    hintText: AppStrings.whatBringsYouIn,
                    hintStyle: TextStyle(color: AppColors.white.withValues(alpha: 0.5)),
                    filled: true,
                    fillColor: Colors.white.withValues(alpha: 0.08),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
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
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _PromoRow extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Expanded(
            child: Container(
              height: 120,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: LinearGradient(colors: [AppColors.docLinkBlue, AppColors.docLinkBlueDark]),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.videocam_outlined, color: AppColors.white),
                  Text(AppStrings.liveTeleconsults, style: const TextStyle(color: AppColors.white, fontWeight: FontWeight.w800, fontSize: 12)),
                  Text(AppStrings.instantExpertAccess, style: TextStyle(color: AppColors.white.withValues(alpha: 0.8), fontSize: 10)),
                ],
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Container(
              height: 120,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.white,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: AppColors.borderLight),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(AppStrings.healthRoadmap, style: TextStyle(color: AppColors.secondaryGreen, fontWeight: FontWeight.w800, fontSize: 11)),
                  const Spacer(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _Step(AppStrings.roadmapSymptoms),
                      _Step(AppStrings.roadmapMatch),
                      _Step(AppStrings.roadmapBook),
                      _Step(AppStrings.roadmapCare),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Step extends StatelessWidget {
  const _Step(this.label);
  final String label;

  @override
  Widget build(BuildContext context) {
    return Text(label, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: AppColors.textGray));
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.subtitle,
  });

  final IconData icon;
  final Color iconColor;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 24, 16, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: iconColor, size: 20),
              const SizedBox(width: 8),
              Text(title, style: Theme.of(context).textTheme.displaySmall?.copyWith(fontWeight: FontWeight.w800)),
            ],
          ),
          Text(subtitle, style: TextStyle(color: iconColor, fontSize: 11, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }
}
