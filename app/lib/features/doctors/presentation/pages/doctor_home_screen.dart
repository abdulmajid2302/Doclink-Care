import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../widgets/doctor_dashboard_layout.dart';

/// Doctor home dashboard screen with stats and analytics
class DoctorHomeScreen extends StatefulWidget {
  const DoctorHomeScreen({super.key});

  @override
  State<DoctorHomeScreen> createState() => _DoctorHomeScreenState();
}

class _DoctorHomeScreenState extends State<DoctorHomeScreen> {
  Map<String, dynamic>? _doctor;
  bool _loading = true;
  Map<String, dynamic>? _dashboardStats;

  @override
  void initState() {
    super.initState();
    _loadDashboardData();
  }

  Future<void> _loadDashboardData() async {
    // Simulate loading dashboard data
    await Future.delayed(const Duration(seconds: 1));
    if (!mounted) return;
    setState(() {
      _doctor = {
        'name': 'Dr. Sarah Johnson',
        'specialization': 'Cardiologist',
        'email': 'sarah.johnson@doclink.com',
      };
      _dashboardStats = {
        'totalPatients': 1247,
        'totalAppointments': 342,
        'todayAppointments': 8,
        'pendingReviews': 15,
        'rating': 4.8,
      };
      _loading = false;
    });
  }

  void _handleNavigate(String page) {
    // Navigation logic for different doctor pages
    debugPrint('Navigate to: $page');
  }

  void _handleLogout() {
    // Logout logic
    debugPrint('Logout');
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return DoctorDashboardLayout(
        activePage: 'dashboard',
        onNavigate: _handleNavigate,
        onLogout: _handleLogout,
        child: const Center(child: CircularProgressIndicator()),
      );
    }

    return DoctorDashboardLayout(
      activePage: 'dashboard',
      doctor: _doctor,
      onNavigate: _handleNavigate,
      onLogout: _handleLogout,
      child: _buildDashboardContent(context),
    );
  }

  Widget _buildDashboardContent(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(AppDimensions.xl),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildHeader(context),
          const SizedBox(height: AppDimensions.xxl),
          _buildQuickStats(context),
          const SizedBox(height: AppDimensions.xxl),
          _buildAnalyticsSection(context),
          const SizedBox(height: AppDimensions.xxl),
          _buildRecentAppointments(context),
        ],
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    final doctorName = _doctor?['name']?.toString().split(' ')[0] ?? 'Doctor';
    final now = DateTime.now();
    final formattedDate = DateFormat('EEEE, MMMM d, y').format(now);

    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              RichText(
                text: TextSpan(
                  style: Theme.of(context).textTheme.displayLarge?.copyWith(
                        fontSize: 40,
                        fontWeight: FontWeight.w900,
                      ),
                  children: [
                    const TextSpan(text: 'Welcome Back, '),
                    TextSpan(
                      text: 'Dr. $doctorName',
                      style: const TextStyle(color: AppColors.docLinkBlue),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppDimensions.sm),
              Text(
                "Here's your daily practice overview.",
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: AppColors.textSecondary,
                    ),
              ),
            ],
          ),
        ),
        const SizedBox(width: AppDimensions.lg),
        _buildDateCard(context),
      ],
    );
  }

  Widget _buildDateCard(BuildContext context) {
    final now = DateTime.now();
    final formattedDate = DateFormat('EEEE, MMMM d').format(now);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg, vertical: AppDimensions.md),
      decoration: BoxDecoration(
        color: AppColors.bgPrimary,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
        border: Border.all(color: AppColors.borderColor),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.docLinkBlue.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
            ),
            child: const Icon(
              Icons.calendar_today_outlined,
              color: AppColors.docLinkBlue,
              size: 20,
            ),
          ),
          const SizedBox(width: AppDimensions.md),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                "Today's Date",
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: AppColors.textSecondary,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1,
                    ),
              ),
              Text(
                formattedDate,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildQuickStats(BuildContext context) {
    final stats = _dashboardStats ?? {};

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Quick Stats',
          style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: AppDimensions.lg),
        GridView.count(
          crossAxisCount: 4,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: AppDimensions.lg,
          crossAxisSpacing: AppDimensions.lg,
          childAspectRatio: 2.5,
          children: [
            _StatCard(
              icon: Icons.people_outline,
              label: 'Total Patients',
              value: stats['totalPatients']?.toString() ?? '0',
              color: AppColors.docLinkBlue,
            ),
            _StatCard(
              icon: Icons.calendar_month_outlined,
              label: 'Total Appointments',
              value: stats['totalAppointments']?.toString() ?? '0',
              color: AppColors.docLinkGreen,
            ),
            _StatCard(
              icon: Icons.today_outlined,
              label: "Today's Appointments",
              value: stats['todayAppointments']?.toString() ?? '0',
              color: AppColors.warningAmber,
            ),
            _StatCard(
              icon: Icons.star_outline,
              label: 'Rating',
              value: stats['rating']?.toString() ?? '0.0',
              color: AppColors.errorRed,
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildAnalyticsSection(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.xl),
      decoration: BoxDecoration(
        color: AppColors.bgPrimary,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
        border: Border.all(color: AppColors.borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: AppColors.docLinkBlue.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
                ),
                child: const Icon(
                  Icons.analytics_outlined,
                  color: AppColors.docLinkBlue,
                  size: 20,
                ),
              ),
              const SizedBox(width: AppDimensions.md),
              Text(
                'Analytics',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.lg),
          Container(
            height: 200,
            decoration: BoxDecoration(
              color: AppColors.bgSecondary,
              borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
            ),
            child: const Center(
              child: Text(
                'Analytics Chart Placeholder',
                style: TextStyle(color: AppColors.textSecondary),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRecentAppointments(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.xl),
      decoration: BoxDecoration(
        color: AppColors.bgPrimary,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
        border: Border.all(color: AppColors.borderColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Recent Appointments',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
              TextButton(
                onPressed: () => _handleNavigate('appointments'),
                child: const Text('View All'),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.lg),
          _AppointmentCard(
            patientName: 'John Doe',
            time: '10:00 AM',
            type: 'Consultation',
            status: 'Confirmed',
          ),
          const SizedBox(height: AppDimensions.md),
          _AppointmentCard(
            patientName: 'Jane Smith',
            time: '11:30 AM',
            type: 'Follow-up',
            status: 'Pending',
          ),
          const SizedBox(height: AppDimensions.md),
          _AppointmentCard(
            patientName: 'Robert Johnson',
            time: '2:00 PM',
            type: 'Check-up',
            status: 'Confirmed',
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.icon,
    required this.label,
    required this.value,
    required this.color,
  });

  final IconData icon;
  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.lg),
      decoration: BoxDecoration(
        color: AppColors.bgPrimary,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
        border: Border.all(color: AppColors.borderColor),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(AppDimensions.radiusMd),
            ),
            child: Icon(icon, color: color, size: 20),
          ),
          const SizedBox(width: AppDimensions.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  value,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w900,
                        fontSize: 24,
                      ),
                ),
                Text(
                  label,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w700,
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

class _AppointmentCard extends StatelessWidget {
  const _AppointmentCard({
    required this.patientName,
    required this.time,
    required this.type,
    required this.status,
  });

  final String patientName;
  final String time;
  final String type;
  final String status;

  @override
  Widget build(BuildContext context) {
    final statusColor = status == 'Confirmed' ? AppColors.docLinkGreen : AppColors.warningAmber;

    return Container(
      padding: const EdgeInsets.all(AppDimensions.lg),
      decoration: BoxDecoration(
        color: AppColors.bgSecondary,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
      ),
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: AppColors.docLinkBlue.withValues(alpha: 0.1),
            child: Text(
              patientName.substring(0, 1),
              style: const TextStyle(
                color: AppColors.docLinkBlue,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(width: AppDimensions.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  patientName,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
                Text(
                  '$type • $time',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.textSecondary,
                      ),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(
              horizontal: AppDimensions.md,
              vertical: AppDimensions.xs,
            ),
            decoration: BoxDecoration(
              color: statusColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(AppDimensions.radiusSm),
            ),
            child: Text(
              status,
              style: TextStyle(
                color: statusColor,
                fontWeight: FontWeight.w700,
                fontSize: 12,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
