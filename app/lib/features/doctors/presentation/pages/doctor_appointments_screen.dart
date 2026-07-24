import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../widgets/doctor_dashboard_layout.dart';

/// Doctor appointments management screen
class DoctorAppointmentsScreen extends StatefulWidget {
  const DoctorAppointmentsScreen({super.key});

  @override
  State<DoctorAppointmentsScreen> createState() => _DoctorAppointmentsScreenState();
}

class _DoctorAppointmentsScreenState extends State<DoctorAppointmentsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  Map<String, dynamic>? _doctor;
  bool _loading = true;
  List<Map<String, dynamic>> _upcomingAppointments = [];
  List<Map<String, dynamic>> _pastAppointments = [];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _loadAppointments();
  }

  Future<void> _loadAppointments() async {
    await Future.delayed(const Duration(seconds: 1));
    if (!mounted) return;
    setState(() {
      _doctor = {
        'name': 'Dr. Sarah Johnson',
        'specialization': 'Cardiologist',
        'email': 'sarah.johnson@doclink.com',
      };
      _upcomingAppointments = [
        {
          'id': '1',
          'patientName': 'John Doe',
          'patientPhone': '+92 300 1234567',
          'date': '2024-01-15',
          'time': '10:00 AM',
          'type': 'Consultation',
          'status': 'confirmed',
        },
        {
          'id': '2',
          'patientName': 'Jane Smith',
          'patientPhone': '+92 301 2345678',
          'date': '2024-01-15',
          'time': '11:30 AM',
          'type': 'Follow-up',
          'status': 'pending',
        },
        {
          'id': '3',
          'patientName': 'Robert Johnson',
          'patientPhone': '+92 302 3456789',
          'date': '2024-01-15',
          'time': '2:00 PM',
          'type': 'Check-up',
          'status': 'confirmed',
        },
      ];
      _pastAppointments = [
        {
          'id': '4',
          'patientName': 'Emily Davis',
          'patientPhone': '+92 303 4567890',
          'date': '2024-01-10',
          'time': '9:00 AM',
          'type': 'Consultation',
          'status': 'completed',
        },
        {
          'id': '5',
          'patientName': 'Michael Brown',
          'patientPhone': '+92 304 5678901',
          'date': '2024-01-08',
          'time': '3:30 PM',
          'type': 'Follow-up',
          'status': 'completed',
        },
      ];
      _loading = false;
    });
  }

  void _handleNavigate(String page) {
    debugPrint('Navigate to: $page');
  }

  void _handleLogout() {
    debugPrint('Logout');
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return DoctorDashboardLayout(
        activePage: 'appointments',
        onNavigate: _handleNavigate,
        onLogout: _handleLogout,
        child: const Center(child: CircularProgressIndicator()),
      );
    }

    return DoctorDashboardLayout(
      activePage: 'appointments',
      doctor: _doctor,
      onNavigate: _handleNavigate,
      onLogout: _handleLogout,
      child: Column(
        children: [
          _buildTabBar(context),
          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: [
                _buildAppointmentsList(context, _upcomingAppointments, true),
                _buildAppointmentsList(context, _pastAppointments, false),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTabBar(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.bgPrimary,
        border: Border(
          bottom: BorderSide(color: AppColors.borderColor, width: 1),
        ),
      ),
      child: TabBar(
        controller: _tabController,
        indicatorColor: AppColors.docLinkBlue,
        labelColor: AppColors.docLinkBlue,
        unselectedLabelColor: AppColors.textSecondary,
        labelStyle: const TextStyle(fontWeight: FontWeight.w700),
        tabs: const [
          Tab(text: 'Upcoming'),
          Tab(text: 'Past'),
        ],
      ),
    );
  }

  Widget _buildAppointmentsList(BuildContext context, List<Map<String, dynamic>> appointments, bool isUpcoming) {
    if (appointments.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.calendar_today_outlined,
              size: 64,
              color: AppColors.textSecondary.withValues(alpha: 0.3),
            ),
            const SizedBox(height: AppDimensions.lg),
            Text(
              isUpcoming ? 'No upcoming appointments' : 'No past appointments',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: AppColors.textSecondary,
                  ),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(AppDimensions.xl),
      itemCount: appointments.length,
      itemBuilder: (context, index) {
        final appointment = appointments[index];
        return Padding(
          padding: const EdgeInsets.only(bottom: AppDimensions.lg),
          child: _AppointmentCard(
            appointment: appointment,
            isUpcoming: isUpcoming,
            onAction: () => _showAppointmentDetails(context, appointment),
          ),
        );
      },
    );
  }

  void _showAppointmentDetails(BuildContext context, Map<String, dynamic> appointment) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusXl)),
      ),
      builder: (context) => DraggableScrollableSheet(
        initialChildSize: 0.6,
        minChildSize: 0.4,
        maxChildSize: 0.9,
        expand: false,
        builder: (context, scrollController) => Container(
          padding: const EdgeInsets.all(AppDimensions.xl),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: AppDimensions.lg),
                  decoration: BoxDecoration(
                    color: AppColors.borderColor,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              Text(
                'Appointment Details',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w900,
                    ),
              ),
              const SizedBox(height: AppDimensions.xl),
              _DetailRow(label: 'Patient', value: appointment['patientName']),
              _DetailRow(label: 'Phone', value: appointment['patientPhone']),
              _DetailRow(label: 'Date', value: appointment['date']),
              _DetailRow(label: 'Time', value: appointment['time']),
              _DetailRow(label: 'Type', value: appointment['type']),
              _DetailRow(label: 'Status', value: appointment['status']),
              const Spacer(),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Close'),
                    ),
                  ),
                  const SizedBox(width: AppDimensions.md),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () {
                        Navigator.pop(context);
                        // Handle action based on status
                      },
                      child: Text(appointment['status'] == 'pending' ? 'Confirm' : 'View Prescription'),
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
}

class _AppointmentCard extends StatelessWidget {
  const _AppointmentCard({
    required this.appointment,
    required this.isUpcoming,
    required this.onAction,
  });

  final Map<String, dynamic> appointment;
  final bool isUpcoming;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    final status = appointment['status'] as String;
    final statusColor = _getStatusColor(status);
    final statusBgColor = statusColor.withValues(alpha: 0.1);

    return Container(
      padding: const EdgeInsets.all(AppDimensions.lg),
      decoration: BoxDecoration(
        color: AppColors.bgPrimary,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
        border: Border.all(color: AppColors.borderColor),
      ),
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: AppColors.docLinkBlue.withValues(alpha: 0.1),
            child: Text(
              appointment['patientName'].toString().substring(0, 1),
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
                  appointment['patientName'],
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: AppDimensions.xs),
                Row(
                  children: [
                    Icon(
                      Icons.phone_outlined,
                      size: 14,
                      color: AppColors.textSecondary,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      appointment['patientPhone'],
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                    ),
                  ],
                ),
                const SizedBox(height: AppDimensions.xs),
                Row(
                  children: [
                    Icon(
                      Icons.calendar_today_outlined,
                      size: 14,
                      color: AppColors.textSecondary,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      '${appointment['date']} • ${appointment['time']}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: AppDimensions.md),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppDimensions.md,
                  vertical: AppDimensions.xs,
                ),
                decoration: BoxDecoration(
                  color: statusBgColor,
                  borderRadius: BorderRadius.circular(AppDimensions.radiusSm),
                ),
                child: Text(
                  status.toUpperCase(),
                  style: TextStyle(
                    color: statusColor,
                    fontWeight: FontWeight.w700,
                    fontSize: 10,
                    letterSpacing: 1,
                  ),
                ),
              ),
              const SizedBox(height: AppDimensions.sm),
              Text(
                appointment['type'],
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: AppColors.textSecondary,
                      fontWeight: FontWeight.w600,
                    ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return AppColors.docLinkGreen;
      case 'pending':
        return AppColors.warningAmber;
      case 'completed':
        return AppColors.docLinkBlue;
      case 'cancelled':
        return AppColors.errorRed;
      default:
        return AppColors.textSecondary;
    }
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppDimensions.lg),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(
              label,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppColors.textSecondary,
                    fontWeight: FontWeight.w600,
                  ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}
