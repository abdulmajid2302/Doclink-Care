import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:fluttertoast/fluttertoast.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/greeting_helper.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../data/models/activity_model.dart';
import '../../data/models/appointment_model.dart';
import '../../data/models/home_stats_model.dart';
import '../bloc/home_bloc.dart';
import '../bloc/home_event.dart';
import '../bloc/home_state.dart';
import '../widgets/home_skeleton_loader.dart';
import 'appointment_detail_screen.dart';
import '../../../doctors/presentation/pages/doctors_list_screen.dart';
import '../../../records/presentation/pages/health_records_screen.dart';

/// Main home dashboard for authenticated DocLink patients.
class HomeScreen extends StatefulWidget {
  /// Creates a [HomeScreen].
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _fadeController;
  late final Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();
    _fadeController = AnimationController(
      vsync: this,
      duration: AppConstants.animationNormal,
    );
    _fadeAnimation = CurvedAnimation(
      parent: _fadeController,
      curve: Curves.easeOut,
    );
  }

  @override
  void dispose() {
    _fadeController.dispose();
    super.dispose();
  }

  Future<void> _onRefresh() async {
    context.read<HomeBloc>().add(const RefreshHomeDataEvent());
    await Future<void>.delayed(AppConstants.refreshIndicator);
  }

  void _openBooking() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const DoctorsListScreen()),
    );
  }

  void _openRecords() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const HealthRecordsScreen()),
    );
  }

  void _openAppointmentDetail(AppointmentModel appointment) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => AppointmentDetailScreen(appointment: appointment),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<HomeBloc, HomeState>(
      listener: (context, state) {
        if (state is HomeLoaded) {
          _fadeController.forward(from: 0);
        }
        if (state is HomeError) {
          Fluttertoast.showToast(
            msg: state.message,
            backgroundColor: AppColors.errorRed,
            textColor: AppColors.white,
          );
        }
      },
      builder: (context, state) {
        final authState = context.watch<AuthBloc>().state;
        final userName = authState is AuthAuthenticated
            ? authState.user.fullName
            : AppStrings.appName;
        final profileImage = authState is AuthAuthenticated
            ? authState.user.profileImage
            : null;

        return Scaffold(
          backgroundColor: AppColors.lightBackground,
          body: SafeArea(
            child: Column(
              children: [
                _HomeDashboardAppBar(
                  userName: userName,
                  profileImage: profileImage,
                ),
                if (state is HomeError)
                  _HomeErrorBanner(
                    message: state.message,
                    onRetry: () => context.read<HomeBloc>().add(const GetHomeDataEvent()),
                  ),
                Expanded(
                  child: RefreshIndicator(
                    color: AppColors.primaryBlue,
                    onRefresh: _onRefresh,
                    child: SingleChildScrollView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: const EdgeInsets.fromLTRB(
                        AppDimensions.lg,
                        AppDimensions.lg,
                        AppDimensions.lg,
                        AppConstants.homeBottomPadding,
                      ),
                      child: AnimatedSwitcher(
                        duration: AppConstants.animationNormal,
                        child: state is HomeLoading
                            ? const HomeSkeletonLoader(key: ValueKey('loading'))
                            : state is HomeLoaded
                                ? FadeTransition(
                                    key: const ValueKey('loaded'),
                                    opacity: _fadeAnimation,
                                    child: _HomeLoadedContent(
                                      appointments: state.appointments,
                                      stats: state.stats,
                                      activities: state.activities,
                                      onBookAppointment: _openBooking,
                                      onViewRecords: _openRecords,
                                      onAppointmentTap: _openAppointmentDetail,
                                    ),
                                  )
                                : _HomeEmptyPrompt(
                                    key: const ValueKey('empty'),
                                    onRetry: () => context.read<HomeBloc>().add(const GetHomeDataEvent()),
                                  ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _HomeDashboardAppBar extends StatelessWidget {
  const _HomeDashboardAppBar({
    required this.userName,
    required this.profileImage,
  });

  final String userName;
  final String? profileImage;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: AppConstants.homeAppBarHeight,
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.primaryBlue, AppColors.primaryBlueDark],
        ),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: AppColors.white.withValues(alpha: 0.2),
            backgroundImage: profileImage != null && profileImage!.isNotEmpty
                ? CachedNetworkImageProvider(profileImage!)
                : null,
            child: profileImage == null || profileImage!.isEmpty
                ? Text(
                    GreetingHelper.initialsFromName(userName),
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: AppColors.white,
                          fontWeight: FontWeight.bold,
                        ),
                  )
                : null,
          ),
          const SizedBox(width: AppDimensions.md),
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  GreetingHelper.timeBasedGreeting(),
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppColors.white.withValues(alpha: 0.85),
                      ),
                ),
                Text(
                  GreetingHelper.helloMessage(userName),
                  style: Theme.of(context).textTheme.displaySmall?.copyWith(
                        color: AppColors.white,
                        fontWeight: FontWeight.bold,
                      ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () {},
            icon: const Icon(Icons.notifications_none_rounded, color: AppColors.white),
            tooltip: AppStrings.notifications,
          ),
        ],
      ),
    );
  }
}

class _HomeErrorBanner extends StatelessWidget {
  const _HomeErrorBanner({
    required this.message,
    required this.onRetry,
  });

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.all(AppDimensions.lg),
      padding: const EdgeInsets.all(AppDimensions.md),
      decoration: BoxDecoration(
        color: AppColors.redLight,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.errorRed.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline, color: AppColors.errorRed),
          const SizedBox(width: AppDimensions.sm),
          Expanded(
            child: Text(
              message,
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: AppColors.textDark,
                  ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            child: Text(
              AppStrings.retry,
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: AppColors.primaryBlue,
                    fontWeight: FontWeight.w600,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HomeEmptyPrompt extends StatelessWidget {
  const _HomeEmptyPrompt({
    super.key,
    required this.onRetry,
  });

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          AppStrings.failedToLoadHome,
          style: Theme.of(context).textTheme.bodyLarge,
        ),
        const SizedBox(height: AppDimensions.md),
        ElevatedButton(
          onPressed: onRetry,
          child: Text(AppStrings.retry),
        ),
      ],
    );
  }
}

class _HomeLoadedContent extends StatelessWidget {
  const _HomeLoadedContent({
    required this.appointments,
    required this.stats,
    required this.activities,
    required this.onBookAppointment,
    required this.onViewRecords,
    required this.onAppointmentTap,
  });

  final List<AppointmentModel> appointments;
  final HomeStatsModel stats;
  final List<ActivityModel> activities;
  final VoidCallback onBookAppointment;
  final VoidCallback onViewRecords;
  final ValueChanged<AppointmentModel> onAppointmentTap;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _QuickStatsSection(stats: stats),
        const SizedBox(height: AppDimensions.xl),
        _UpcomingAppointmentsSection(
          appointments: appointments,
          onBookNow: onBookAppointment,
          onAppointmentTap: onAppointmentTap,
        ),
        const SizedBox(height: AppDimensions.xl),
        _QuickActionsSection(
          onBookAppointment: onBookAppointment,
          onViewRecords: onViewRecords,
        ),
        const SizedBox(height: AppDimensions.xl),
        _RecentActivitySection(activities: activities),
      ],
    );
  }
}

class _QuickStatsSection extends StatelessWidget {
  const _QuickStatsSection({required this.stats});

  final HomeStatsModel stats;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: AppConstants.statCardHeight,
      child: ListView(
        scrollDirection: Axis.horizontal,
        children: [
          _StatCard(
            label: AppStrings.upcomingAppointmentsStat,
            value: stats.upcomingCount.toString(),
            backgroundColor: AppColors.lightBlueHighlight,
            valueColor: AppColors.primaryBlue,
          ),
          const SizedBox(width: AppDimensions.md),
          _StatCard(
            label: AppStrings.healthRecordsStat,
            value: stats.recordsCount.toString(),
            backgroundColor: AppColors.greenLight,
            valueColor: AppColors.successGreen,
          ),
          const SizedBox(width: AppDimensions.md),
          _StatCard(
            label: AppStrings.favoriteDoctorsStat,
            value: stats.doctorsCount.toString(),
            backgroundColor: AppColors.purpleLight,
            valueColor: AppColors.primaryBlueDark,
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.label,
    required this.value,
    required this.backgroundColor,
    required this.valueColor,
  });

  final String label;
  final String value;
  final Color backgroundColor;
  final Color valueColor;

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0.92, end: 1),
      duration: AppConstants.animationNormal,
      curve: Curves.easeOutBack,
      builder: (context, scale, child) {
        return Transform.scale(scale: scale, child: child);
      },
      child: Container(
        width: AppConstants.statCardWidth * 1.35,
        padding: const EdgeInsets.all(AppDimensions.md),
        decoration: BoxDecoration(
          color: backgroundColor,
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              value,
              style: Theme.of(context).textTheme.displayMedium?.copyWith(
                    color: valueColor,
                    fontWeight: FontWeight.bold,
                  ),
            ),
            Text(
              label,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppColors.textGray,
                    fontWeight: FontWeight.w600,
                  ),
            ),
          ],
        ),
      ),
    );
  }
}

class _UpcomingAppointmentsSection extends StatelessWidget {
  const _UpcomingAppointmentsSection({
    required this.appointments,
    required this.onBookNow,
    required this.onAppointmentTap,
  });

  final List<AppointmentModel> appointments;
  final VoidCallback onBookNow;
  final ValueChanged<AppointmentModel> onAppointmentTap;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppStrings.upcomingAppointmentsTitle,
          style: Theme.of(context).textTheme.displaySmall,
        ),
        const SizedBox(height: AppDimensions.md),
        if (appointments.isEmpty)
          _EmptyAppointmentsCard(onBookNow: onBookNow)
        else
          ...appointments.take(3).map(
                (appointment) => Padding(
                  padding: const EdgeInsets.only(bottom: AppDimensions.md),
                  child: _AppointmentCard(
                    appointment: appointment,
                    onTap: () => onAppointmentTap(appointment),
                  ),
                ),
              ),
      ],
    );
  }
}

class _EmptyAppointmentsCard extends StatelessWidget {
  const _EmptyAppointmentsCard({required this.onBookNow});

  final VoidCallback onBookNow;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      height: AppConstants.appointmentCardHeight,
      padding: const EdgeInsets.all(AppDimensions.lg),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderGray),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(Icons.event_busy_outlined, color: AppColors.textLight, size: 32),
          const SizedBox(height: AppDimensions.sm),
          Text(
            AppStrings.emptyAppointmentsMessage,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyLarge,
          ),
          const SizedBox(height: AppDimensions.md),
          ElevatedButton(
            onPressed: onBookNow,
            child: Text(AppStrings.bookNow),
          ),
        ],
      ),
    );
  }
}

class _AppointmentCard extends StatelessWidget {
  const _AppointmentCard({
    required this.appointment,
    required this.onTap,
  });

  final AppointmentModel appointment;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isConfirmed = appointment.status == 'confirmed';

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
      child: Container(
        width: double.infinity,
        height: AppConstants.appointmentCardHeight,
        padding: const EdgeInsets.all(AppDimensions.lg),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
          border: Border.all(color: AppColors.borderGray),
        ),
        child: Row(
          children: [
            CircleAvatar(
              radius: 28,
              backgroundColor: AppColors.lightBlueHighlight,
              backgroundImage: appointment.doctorImage != null &&
                      appointment.doctorImage!.isNotEmpty
                  ? CachedNetworkImageProvider(appointment.doctorImage!)
                  : null,
              child: appointment.doctorImage == null || appointment.doctorImage!.isEmpty
                  ? Text(
                      GreetingHelper.initialsFromName(appointment.doctorName),
                      style: const TextStyle(
                        color: AppColors.primaryBlue,
                        fontWeight: FontWeight.bold,
                      ),
                    )
                  : null,
            ),
            const SizedBox(width: AppDimensions.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    appointment.doctorName,
                    style: Theme.of(context).textTheme.displaySmall,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    appointment.specialization,
                    style: Theme.of(context).textTheme.bodyLarge,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: AppDimensions.xs),
                  Text(
                    '${GreetingHelper.formatAppointmentDate(appointment.appointmentDate)} • ${appointment.appointmentTime ?? AppStrings.comingSoon}',
                    style: Theme.of(context).textTheme.bodyMedium,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: AppDimensions.sm,
                vertical: AppDimensions.xs,
              ),
              decoration: BoxDecoration(
                color: isConfirmed ? AppColors.greenLight : AppColors.lightBlueHighlight,
                borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
              ),
              child: Text(
                isConfirmed ? AppStrings.confirmed : AppStrings.pending,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: isConfirmed ? AppColors.successGreen : AppColors.primaryBlue,
                      fontWeight: FontWeight.w700,
                    ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickActionsSection extends StatelessWidget {
  const _QuickActionsSection({
    required this.onBookAppointment,
    required this.onViewRecords,
  });

  final VoidCallback onBookAppointment;
  final VoidCallback onViewRecords;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: ElevatedButton(
            onPressed: onBookAppointment,
            style: ElevatedButton.styleFrom(
              minimumSize: const Size.fromHeight(AppConstants.buttonHeight),
              backgroundColor: AppColors.primaryBlue,
            ),
            child: Text(AppStrings.bookAppointment),
          ),
        ),
        const SizedBox(width: AppDimensions.md),
        Expanded(
          child: OutlinedButton(
            onPressed: onViewRecords,
            style: OutlinedButton.styleFrom(
              minimumSize: const Size.fromHeight(AppConstants.buttonHeight),
              foregroundColor: AppColors.primaryBlue,
              side: const BorderSide(color: AppColors.primaryBlue, width: 1.5),
            ),
            child: Text(AppStrings.viewRecords),
          ),
        ),
      ],
    );
  }
}

class _RecentActivitySection extends StatelessWidget {
  const _RecentActivitySection({required this.activities});

  final List<ActivityModel> activities;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppStrings.recentActivityTitle,
          style: Theme.of(context).textTheme.displaySmall,
        ),
        const SizedBox(height: AppDimensions.md),
        if (activities.isEmpty)
          Text(
            AppStrings.noRecentActivities,
            style: Theme.of(context).textTheme.bodyLarge,
          )
        else
          ...activities.take(3).map(
                (activity) => _ActivityTile(activity: activity),
              ),
      ],
    );
  }
}

class _ActivityTile extends StatelessWidget {
  const _ActivityTile({required this.activity});

  final ActivityModel activity;

  IconData get _icon {
    switch (activity.type) {
      case 'completed':
        return Icons.check_circle_outline;
      case 'cancelled':
        return Icons.cancel_outlined;
      case 'confirmed':
        return Icons.verified_outlined;
      default:
        return Icons.event_available_outlined;
    }
  }

  Color get _iconBackground {
    switch (activity.type) {
      case 'completed':
        return AppColors.greenLight;
      case 'cancelled':
        return AppColors.redLight;
      default:
        return AppColors.lightBlueHighlight;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: AppDimensions.md),
      padding: const EdgeInsets.all(AppDimensions.md),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderGray),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: _iconBackground,
              borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            ),
            child: Icon(_icon, color: AppColors.primaryBlue, size: 20),
          ),
          const SizedBox(width: AppDimensions.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  activity.title,
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                Text(
                  activity.subtitle,
                  style: Theme.of(context).textTheme.bodyLarge,
                ),
              ],
            ),
          ),
          Text(
            GreetingHelper.formatActivityTime(activity.time),
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ],
      ),
    );
  }
}
