import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/patient_auth_guard.dart';
import '../../../../service_locator.dart';
import '../../../../shared/widgets/patient_home_footer.dart';
import '../../../../shared/widgets/patient_search_section.dart';
import '../../../../shared/widgets/patient_web_header.dart';
import '../../../../shared/widgets/web_doctor_list_card.dart';
import '../../../appointments/presentation/pages/appointments_list_screen.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../doctors/data/models/doctor_model.dart';
import '../../../doctors/data/repositories/doctors_repository_impl.dart';
import '../../../doctors/presentation/pages/doctor_detail_screen.dart';
import '../../../near_me/presentation/pages/near_me_screen.dart';
import '../../../profile/presentation/pages/profile_screen.dart';

/// Doctors tab — full directory list like doclink.life.
class PatientDoctorsTab extends StatefulWidget {
  const PatientDoctorsTab({super.key});

  @override
  State<PatientDoctorsTab> createState() => _PatientDoctorsTabState();
}

class _PatientDoctorsTabState extends State<PatientDoctorsTab> {
  final _searchController = TextEditingController();
  List<DoctorModel> _doctors = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({String? query}) async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final result = await getIt<DoctorsRepository>().getDoctors(
      searchQuery: query?.isEmpty == true ? null : query,
    );
    if (!mounted) return;
    result.fold(
      (failure) => setState(() {
        _doctors = [];
        _error = failure.message;
        _loading = false;
      }),
      (doctors) => setState(() {
        _doctors = doctors;
        _loading = false;
      }),
    );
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

  void _showCategories() {
    final specialties = _doctors.map((d) => d.specialization).toSet().toList()..sort();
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
                  _load(query: specialty);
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
    return ColoredBox(
      color: AppColors.lightBackground,
      child: RefreshIndicator(
        onRefresh: () => _load(query: _searchController.text.trim()),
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
              onSearch: () => _load(query: _searchController.text.trim()),
              onNearMe: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const NearMeScreen()),
              ),
              onCategory: _showCategories,
            ),
          ),
          SliverToBoxAdapter(child: _DirectoryHeader(count: _doctors.length)),
          if (_loading)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.all(48),
                child: Center(child: CircularProgressIndicator()),
              ),
            )
          else if (_error != null)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    Text(_error!, textAlign: TextAlign.center),
                    const SizedBox(height: 12),
                    ElevatedButton(onPressed: _load, child: const Text('Retry')),
                  ],
                ),
              ),
            )
          else if (_doctors.isEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Text(AppStrings.noDoctorsFound, textAlign: TextAlign.center),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
              sliver: SliverList.separated(
                itemCount: _doctors.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final doctor = _doctors[index];
                  return WebDoctorListCard(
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
          SliverToBoxAdapter(
            child: PatientHomeFooter(
              onFindDoctors: () {},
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

class _DirectoryHeader extends StatelessWidget {
  const _DirectoryHeader({required this.count});

  final int count;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.medical_services_outlined, color: AppColors.docLinkBlue, size: 28),
          const SizedBox(width: 10),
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
                  style: const TextStyle(
                    color: AppColors.docLinkBlue,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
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
            icon: const Icon(Icons.error_outline, size: 16),
            label: Text(AppStrings.emergencyNow, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800)),
          ),
        ],
      ),
    );
  }
}
