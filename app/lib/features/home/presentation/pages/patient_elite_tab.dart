import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/patient_auth_guard.dart';
import '../../../../service_locator.dart';
import '../../../../shared/widgets/patient_search_section.dart';
import '../../../../shared/widgets/patient_web_header.dart';
import '../../../../shared/widgets/web_doctor_grid_card.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../doctors/data/models/doctor_model.dart';
import '../../../doctors/data/repositories/doctors_repository_impl.dart';
import '../../../near_me/presentation/pages/near_me_screen.dart';

/// Elite specialists tab matching doclink.life.
class PatientEliteTab extends StatefulWidget {
  const PatientEliteTab({super.key});

  @override
  State<PatientEliteTab> createState() => _PatientEliteTabState();
}

class _PatientEliteTabState extends State<PatientEliteTab> {
  final _searchController = TextEditingController();
  List<DoctorModel> _doctors = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final result = await getIt<DoctorsRepository>().getEliteDoctors();
    if (!mounted) return;
    setState(() {
      result.fold((_) => _doctors = [], (d) => _doctors = d);
      _loading = false;
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _bookDoctor(DoctorModel doctor) async {
    if (!await PatientAuthGuard.ensureAuthenticated(context)) return;
    if (!mounted) return;
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => BookingFlowScreen(doctor: doctor)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: AppColors.lightBackground,
      child: RefreshIndicator(
        onRefresh: _load,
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
              onSearch: () {},
              onNearMe: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const NearMeScreen()),
              ),
              onCategory: () {},
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              child: Row(
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: const BoxDecoration(
                      color: AppColors.eliteGold,
                      shape: BoxShape.circle,
                    ),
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
                          style: TextStyle(
                            color: AppColors.warningAmber,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (_loading)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.all(48),
                child: Center(child: CircularProgressIndicator()),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              sliver: SliverGrid(
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  childAspectRatio: 0.72,
                  crossAxisSpacing: 12,
                  mainAxisSpacing: 12,
                ),
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    final doctor = _doctors[index];
                    return WebEliteDoctorCard(
                      doctor: doctor,
                      onBook: () => _bookDoctor(doctor),
                    );
                  },
                  childCount: _doctors.length,
                ),
              ),
            ),
          const SliverToBoxAdapter(child: SizedBox(height: 24)),
        ],
        ),
      ),
    );
  }
}
