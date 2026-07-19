import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:intl/intl.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/greeting_helper.dart';
import '../../../../shared/widgets/doctor_card.dart';
import '../../../../shared/widgets/quick_access_card.dart';
import '../../../../shared/widgets/section_header.dart';
import '../../../ai_health/presentation/pages/ai_health_screen.dart';
import '../../../appointments/presentation/pages/booking_flow_screen.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../../doctors/presentation/bloc/doctors_bloc.dart';
import '../../../elite_specialists/presentation/pages/elite_specialists_screen.dart';
import '../../../medical_directory/presentation/pages/medical_directory_screen.dart';
import '../../../near_me/presentation/pages/near_me_screen.dart';
import '../../../records/presentation/pages/health_records_screen.dart';
import '../../../search/presentation/pages/search_screen.dart';
import '../../data/models/appointment_model.dart';
import '../bloc/home_bloc.dart';
import '../bloc/home_event.dart';
import '../bloc/home_state.dart';
import '../widgets/home_skeleton_loader.dart';
import 'appointment_detail_screen.dart';

/// Patient home dashboard matching doclink.life layout.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  @override
  void initState() {
    super.initState();
    context.read<DoctorsBloc>().add(LoadEliteDoctorsEvent());
  }

  Future<void> _refresh() async {
    context.read<HomeBloc>().add(const RefreshHomeDataEvent());
    context.read<DoctorsBloc>().add(LoadEliteDoctorsEvent());
    await Future<void>.delayed(AppConstants.refreshIndicator);
  }

  void _push(Widget screen) {
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => screen));
  }

  @override
  Widget build(BuildContext context) {
    final authState = context.watch<AuthBloc>().state;
    final userName =
        authState is AuthAuthenticated ? authState.user.fullName : AppStrings.appName;

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              expandedHeight: 120,
              pinned: true,
              backgroundColor: AppColors.navy,
              flexibleSpace: FlexibleSpaceBar(
                background: Container(
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(
                      colors: [AppColors.navy, AppColors.primaryBlue],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                  ),
                  padding: const EdgeInsets.fromLTRB(16, 48, 16, 16),
                  child: Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: AppColors.white.withValues(alpha: 0.2),
                        child: Text(
                          userName.isNotEmpty ? userName[0].toUpperCase() : 'D',
                          style: const TextStyle(color: AppColors.white),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              GreetingHelper.timeBasedGreeting(),
                              style: TextStyle(color: AppColors.white.withValues(alpha: 0.7)),
                            ),
                            Text(
                              userName,
                              style: const TextStyle(
                                color: AppColors.white,
                                fontSize: 20,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: () {},
                        icon: const Icon(Icons.notifications_none, color: AppColors.white),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.all(AppDimensions.lg),
              sliver: SliverToBoxAdapter(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      height: 180,
                      child: GridView.count(
                        crossAxisCount: 2,
                        crossAxisSpacing: 12,
                        mainAxisSpacing: 12,
                        physics: const NeverScrollableScrollPhysics(),
                        children: [
                          QuickAccessCard(
                            title: AppStrings.findDoctor,
                            icon: Icons.search,
                            color: AppColors.primaryBlue,
                            onTap: () => _push(const SearchScreen()),
                          ),
                          QuickAccessCard(
                            title: AppStrings.aiHealthCheck,
                            icon: Icons.psychology_outlined,
                            color: AppColors.secondaryGreen,
                            onTap: () => _push(const AiHealthScreen()),
                          ),
                          QuickAccessCard(
                            title: AppStrings.myAppointments,
                            icon: Icons.calendar_month_outlined,
                            color: AppColors.docLinkBlue,
                            onTap: () => _push(const SearchScreen()),
                          ),
                          QuickAccessCard(
                            title: AppStrings.healthRecords,
                            icon: Icons.folder_outlined,
                            color: AppColors.warningAmber,
                            onTap: () => _push(const HealthRecordsScreen()),
                          ),
                        ],
                      ),
                    ),
                    SectionHeader(
                      title: AppStrings.eliteSpecialists,
                      onViewAll: () => _push(const EliteSpecialistsScreen()),
                    ),
                    SizedBox(
                      height: 280,
                      child: BlocBuilder<DoctorsBloc, DoctorsState>(
                        builder: (context, state) {
                          if (state is DoctorsLoaded && state.isElite) {
                            return ListView.separated(
                              scrollDirection: Axis.horizontal,
                              itemCount: state.doctors.length.clamp(0, 8),
                              separatorBuilder: (_, __) => const SizedBox(width: 12),
                              itemBuilder: (context, index) {
                                final doctor = state.doctors[index];
                                return DoctorCard(
                                  doctor: doctor,
                                  compact: true,
                                  showEliteBadge: true,
                                  onBook: () => _push(BookingFlowScreen(doctor: doctor)),
                                );
                              },
                            );
                          }
                          return const Center(child: CircularProgressIndicator());
                        },
                      ),
                    ),
                    _PromoBanner(
                      title: AppStrings.aiRecommendation,
                      color: AppColors.secondaryGreen,
                      onTap: () => _push(const AiHealthScreen()),
                    ),
                    _PromoBanner(
                      title: AppStrings.medicalDirectory,
                      color: AppColors.primaryBlue,
                      onTap: () => _push(const MedicalDirectoryScreen()),
                    ),
                    _PromoBanner(
                      title: AppStrings.doctorsNearMe,
                      color: AppColors.docLinkBlue,
                      onTap: () => _push(const NearMeScreen()),
                    ),
                    SectionHeader(title: AppStrings.recentActivityTitle),
                    BlocBuilder<HomeBloc, HomeState>(
                      builder: (context, state) {
                        if (state is HomeLoading) {
                          return const HomeSkeletonLoader();
                        }
                        if (state is HomeLoaded) {
                          return Column(
                            children: [
                              ...state.appointments.take(3).map(
                                    (appointment) => _RecentAppointmentCard(
                                      appointment: appointment,
                                      onTap: () => _push(
                                        AppointmentDetailScreen(appointment: appointment),
                                      ),
                                    ),
                                  ),
                              if (state.appointments.isEmpty)
                                Text(AppStrings.emptyAppointmentsMessage),
                            ],
                          );
                        }
                        return TextButton(
                          onPressed: () =>
                              context.read<HomeBloc>().add(const GetHomeDataEvent()),
                          child: Text(AppStrings.retry),
                        );
                      },
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PromoBanner extends StatelessWidget {
  const _PromoBanner({
    required this.title,
    required this.color,
    required this.onTap,
  });

  final String title;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppDimensions.md),
      child: Material(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
          child: Padding(
            padding: const EdgeInsets.all(AppDimensions.lg),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: AppColors.navy,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ),
                Icon(Icons.arrow_forward_ios, size: 16, color: color),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _RecentAppointmentCard extends StatelessWidget {
  const _RecentAppointmentCard({required this.appointment, required this.onTap});

  final AppointmentModel appointment;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final date = appointment.appointmentDate;
    final label = date != null ? DateFormat('MMM d').format(date) : AppStrings.pending;
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        onTap: onTap,
        title: Text(appointment.doctorName),
        subtitle: Text('$label • ${appointment.specialization}'),
        trailing: Text(appointment.status.toUpperCase()),
      ),
    );
  }
}
