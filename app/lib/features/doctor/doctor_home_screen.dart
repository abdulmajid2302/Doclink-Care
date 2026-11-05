import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import '../../services/doctor_api_service.dart';

class DoctorHomeScreen extends StatefulWidget {
  const DoctorHomeScreen({super.key});

  @override
  State<DoctorHomeScreen> createState() => _DoctorHomeScreenState();
}

class _DoctorHomeScreenState extends State<DoctorHomeScreen> {
  bool _emergencyDutyActive = false;
  String _doctorName = 'Dr. Ahmad Khan';
  String _doctorSpecialty = 'Cardiologist';
  Map<String, dynamic> _stats = {
    'totalAppointments': 48,
    'pendingAppointments': 5,
    'confirmedAppointments': 24,
    'completedAppointments': 19,
    'totalEarnings': 48500,
    'patientsToday': 12,
    'rating': 4.9,
  };
  List<Map<String, dynamic>> _todayAppointments = [];

  @override
  void initState() {
    super.initState();
    _loadDashboardData();
  }

  Future<void> _loadDashboardData() async {
    try {
      final results = await Future.wait([
        DoctorApiService.fetchDashboardStats(),
        DoctorApiService.fetchAppointments(),
        DoctorApiService.fetchProfile(),
      ]);
      if (mounted) {
        setState(() {
          _stats = results[0] as Map<String, dynamic>;
          _todayAppointments = (results[1] as List<Map<String, dynamic>>).take(3).toList();
          final profile = results[2] as Map<String, dynamic>;
          if (profile['name'] != null) _doctorName = profile['name'].toString();
          if (profile['specialization'] != null) _doctorSpecialty = profile['specialization'].toString();
          if (profile['emergencyAvailableNow'] != null) {
            _emergencyDutyActive = profile['emergencyAvailableNow'] == true;
          }
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      body: Column(
        children: [
          // Header
          Container(
            // Web navbar: `px-4` (13.6) + `border-b border-gray-100`
            padding: const EdgeInsets.symmetric(
              horizontal: 13.6,
              vertical: AppDimensions.paddingLg,
            ),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              border: Border(
                bottom: BorderSide(
                  color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                ),
              ),
              boxShadow: AppColors.shadowSoft,
            ),
            child: SafeArea(
              bottom: false,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        // Web logo box: `w-10 h-10 rounded-xl ... shadow-xl` (40 → 34)
                        width: 34,
                        height: 34,
                        decoration: BoxDecoration(
                          gradient: AppColors.secondaryGradient,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                          boxShadow: AppColors.shadowElevated,
                        ),
                        child: const Icon(
                          LucideIcons.stethoscope,
                          color: Colors.white,
                          size: 22,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _doctorName,
                              // Web sidebar doctor name: `text-sm font-black text-[#0f172a]`
                              style: TextStyle(
                                fontSize: 11.9,
                                fontWeight: FontWeight.w900,
                                color: isDark
                                    ? AppColors.textDarkPrimary
                                    : AppColors.textPrimary,
                              ),
                            ),
                            Row(
                              children: [
                                Text(
                                  _doctorSpecialty,
                                  // Web sidebar specialization: `text-[9px] font-black uppercase tracking-widest text-gray-400`
                                  style: TextStyle(
                                    fontSize: 9,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 0.9,
                                    color: isDark
                                        ? AppColors.textDarkSecondary
                                        : AppColors.slate400,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 3.4),
                                  decoration: BoxDecoration(
                                    color: AppColors.emerald.withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
                                  ),
                                  child: const Text(
                                    'PMDC VERIFIED',
                                    // Web chip: `text-[10px] font-black uppercase tracking-wide`
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                      color: AppColors.emerald,
                                      letterSpacing: 0.25,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      _buildHeaderButton(
                        icon: LucideIcons.bell,
                        isDark: isDark,
                        badge: 3,
                        onTap: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('3 Pending appointments require slot confirmation'),
                              backgroundColor: AppColors.primary,
                            ),
                          );
                        },
                      ),
                      const SizedBox(width: 8),
                      _buildHeaderButton(
                        icon: LucideIcons.settings,
                        isDark: isDark,
                        onTap: () => context.push('/doctor/settings'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          // Content
          Expanded(
            child: RefreshIndicator(
              onRefresh: _loadDashboardData,
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
              // Web main: `p-4 lg:p-10` → phone 13.6
              padding: const EdgeInsets.all(13.6),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Emergency Duty Quick Toggle
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    margin: const EdgeInsets.only(bottom: 20),
                    // Web emergency toggle: `rounded-xl border bg-red-50 text-red-600 border-red-100`
                    decoration: BoxDecoration(
                      color: _emergencyDutyActive
                          ? AppColors.dangerSurface
                          : (isDark ? AppColors.slate800 : Colors.white),
                      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                      border: Border.all(
                        color: _emergencyDutyActive
                            ? AppColors.red600.withValues(alpha: 0.3)
                            : (isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight),
                      ),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: _emergencyDutyActive
                                ? AppColors.red600
                                : Colors.grey.withValues(alpha: 0.2),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            LucideIcons.ambulance,
                            color: _emergencyDutyActive ? Colors.white : Colors.grey,
                            size: 18,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                _emergencyDutyActive ? '24/7 Rapid Emergency On-Call' : 'Emergency Duty Off',
                                // Web: `text-sm font-black text-red-600`
                                style: TextStyle(
                                  fontSize: 11.9,
                                  fontWeight: FontWeight.w900,
                                  color: _emergencyDutyActive
                                      ? AppColors.red600
                                      : (isDark ? Colors.white : AppColors.textPrimary),
                                ),
                              ),
                              Text(
                                _emergencyDutyActive
                                    ? 'Visible to nearby cardiac & critical emergency patients'
                                    : 'Toggle ON when available for acute emergency calls',
                                // Web: `text-xs text-gray-400`
                                style: TextStyle(
                                  fontSize: 10.2,
                                  color: isDark ? AppColors.textDarkSecondary : AppColors.slate500,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Switch(
                          value: _emergencyDutyActive,
                          activeThumbColor: AppColors.emergency,
                          activeTrackColor: AppColors.emergency.withValues(alpha: 0.5),
                          onChanged: (val) {
                            setState(() => _emergencyDutyActive = val);
                            DoctorApiService.updateEmergencyAvailability(val);
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                backgroundColor: val ? AppColors.emergency : AppColors.slate500,
                                content: Text(
                                  val
                                      ? 'You are now marked ACTIVE for immediate emergency consults.'
                                      : 'Emergency duty paused.',
                                ),
                              ),
                            );
                          },
                        ),
                      ],
                    ),
                  ),

                  // Stats grid
                  Row(
                    children: [
                      _buildStatCard(
                        icon: LucideIcons.calendarCheck,
                        value: '${_stats['patientsToday'] ?? _stats['confirmedAppointments'] ?? 12}',
                        label: "Today's\nAppointments",
                        color: AppColors.primary,
                        isDark: isDark,
                        onTap: () => context.go('/doctor/appointments'),
                      ),
                      const SizedBox(width: 12),
                      _buildStatCard(
                        icon: LucideIcons.users,
                        value: '${_stats['totalAppointments'] ?? 89}',
                        label: 'Total\nPatients',
                        color: AppColors.secondary,
                        isDark: isDark,
                        onTap: () => context.go('/doctor/patients'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      _buildStatCard(
                        icon: LucideIcons.clock,
                        value: '${_stats['pendingAppointments'] ?? 5}',
                        label: 'Pending\nConfirmations',
                        color: AppColors.warning,
                        isDark: isDark,
                        onTap: () => context.go('/doctor/appointments'),
                      ),
                      const SizedBox(width: 12),
                      _buildStatCard(
                        icon: LucideIcons.star,
                        value: '${_stats['rating'] ?? 4.9}',
                        label: 'Average\nRating',
                        color: AppColors.elite,
                        isDark: isDark,
                        onTap: () {},
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Practice Quick Navigation Hub
                  Text(
                    'PRACTICE HUB'.toUpperCase(),
                    // Web micro-label: `text-[10px] font-black uppercase tracking-widest text-slate-400`
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.0,
                      color: isDark ? AppColors.textDarkSecondary : AppColors.slate400,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _buildActionHubCard(
                          icon: LucideIcons.calendar,
                          title: 'Appointments',
                          desc: 'OPD Slots & Rx',
                          color: AppColors.primary,
                          isDark: isDark,
                          onTap: () => context.go('/doctor/appointments'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildActionHubCard(
                          icon: LucideIcons.userCheck,
                          title: 'Patients Vault',
                          desc: 'History & Reports',
                          color: AppColors.emerald,
                          isDark: isDark,
                          onTap: () => context.go('/doctor/patients'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _buildActionHubCard(
                          icon: LucideIcons.building2,
                          title: 'Manage Clinics',
                          desc: 'Locations & Fees',
                          color: AppColors.violet,
                          isDark: isDark,
                          onTap: () => context.go('/doctor/clinics'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildActionHubCard(
                          icon: LucideIcons.userCog,
                          title: 'Doctor Profile',
                          desc: 'Credentials & Bio',
                          color: AppColors.elite,
                          isDark: isDark,
                          onTap: () => context.go('/doctor/profile'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Today's schedule
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        "Today's Schedule".toUpperCase(),
                        // Web micro-label: `text-[10px] font-black uppercase tracking-widest text-slate-400`
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                          color: isDark
                              ? AppColors.textDarkSecondary
                              : AppColors.slate400,
                        ),
                      ),
                      InkWell(
                        onTap: () => context.go('/doctor/appointments'),
                        child: const Text(
                          'VIEW ALL',
                          // Web "View All": `text-sm font-bold text-[#38b6ff]`
                          style: TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w700,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (_todayAppointments.isNotEmpty)
                    ..._todayAppointments.map((apt) {
                      return _buildScheduleItem(
                        time: apt['timeSlot']?.toString() ?? apt['preferredTime']?.toString() ?? '10:00 AM',
                        patient: apt['patientName']?.toString() ?? 'Patient',
                        type: apt['problem']?.toString() ?? apt['type']?.toString() ?? 'Consultation',
                        status: apt['status']?.toString() ?? 'confirmed',
                        isDark: isDark,
                        onTap: () => context.go('/doctor/appointments'),
                      );
                    })
                  else ...[
                    _buildScheduleItem(
                      time: '09:30 AM',
                      patient: 'Muhammad Ali',
                      type: 'Hypertension Follow-up',
                      status: 'confirmed',
                      isDark: isDark,
                      onTap: () => context.go('/doctor/appointments'),
                    ),
                    _buildScheduleItem(
                      time: '10:15 AM',
                      patient: 'Ayesha Noor',
                      type: 'Acute Palpitations',
                      status: 'pending',
                      isDark: isDark,
                      onTap: () => context.go('/doctor/appointments'),
                    ),
                    _buildScheduleItem(
                      time: '11:00 AM',
                      patient: 'Zainab Bibi',
                      type: 'Post-PCI Checkup',
                      status: 'confirmed',
                      isDark: isDark,
                      onTap: () => context.go('/doctor/appointments'),
                    ),
                  ],
                  const SizedBox(height: 40),
                ],
              ),
            ),
          ),
        ),
        ],
      ),
      bottomNavigationBar: const DoctorBottomNavBar(activeTab: DoctorNavTab.home),
    );
  }

  Widget _buildHeaderButton({
    required IconData icon,
    required bool isDark,
    int badge = 0,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      // Web navbar buttons: `p-2.5 rounded-xl bg-gray-50 text-gray-600`
      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
      child: Stack(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: isDark ? AppColors.slate800 : AppColors.slate50,
              borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
            ),
            child: Icon(
              icon,
              size: 20,
              color: isDark ? AppColors.textDarkSecondary : AppColors.slate600,
            ),
          ),
          if (badge > 0)
            Positioned(
              top: 0,
              right: 0,
              child: Container(
                width: 16,
                height: 16,
                decoration: const BoxDecoration(
                  color: AppColors.error,
                  shape: BoxShape.circle,
                ),
                child: Center(
                  child: Text(
                    '$badge',
                    style: const TextStyle(
                      fontSize: 8,
                      fontWeight: FontWeight.w900,
                      color: Colors.white,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildStatCard({
    required IconData icon,
    required String value,
    required String label,
    required Color color,
    required bool isDark,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
        child: Container(
          // DashboardStats card: `rounded-2xl p-6 shadow-sm border border-gray-100`
          padding: const EdgeInsets.all(20.4),
          decoration: BoxDecoration(
            color: isDark ? AppColors.cardDark : Colors.white,
            borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
            border: Border.all(
              color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
            ),
            boxShadow: AppColors.shadowSoft,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 36,
                height: 36,
                // Web icon chip: `p-3 rounded-xl shadow-lg`
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                  boxShadow: AppColors.shadowElevated,
                ),
                child: Icon(icon, color: color, size: 18),
              ),
              const SizedBox(height: 13.6),
              Text(
                value,
                // Web: `text-3xl font-bold text-gray-900 tracking-tight`
                style: TextStyle(
                  fontSize: 25.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: -0.64,
                  color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 6.8),
              Text(
                label,
                // Web: `text-sm font-semibold text-gray-500`
                style: TextStyle(
                  fontSize: 11.9,
                  fontWeight: FontWeight.w600,
                  color: isDark ? AppColors.textDarkSecondary : AppColors.slate500,
                  height: 1.3,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildActionHubCard({
    required IconData icon,
    required String title,
    required String desc,
    required Color color,
    required bool isDark,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      // Web compact card: `rounded-2xl shadow border-slate-100`
      borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
      child: Container(
        padding: const EdgeInsets.all(13.6),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
          ),
          boxShadow: AppColors.shadowCard,
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10.2),
              // Web icon chip: `rounded-xl`
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
              ),
              child: Icon(icon, size: 18, color: color),
            ),
            const SizedBox(width: 10.2),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    // Web: `text-sm font-black text-slate-900`
                    style: TextStyle(
                      fontSize: 11.9,
                      fontWeight: FontWeight.w900,
                      color: isDark ? Colors.white : AppColors.textPrimary,
                    ),
                  ),
                  Text(
                    desc,
                    // Web: `text-xs text-slate-500`
                    style: TextStyle(
                      fontSize: 10.2,
                      color: isDark ? AppColors.textDarkSecondary : AppColors.slate500,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildScheduleItem({
    required String time,
    required String patient,
    required String type,
    required String status,
    required bool isDark,
    required VoidCallback onTap,
  }) {
    final statusColor = status == 'confirmed' ? AppColors.success : AppColors.warning;

    return InkWell(
      onTap: onTap,
      // RecentAppointments row: `rounded-2xl` card inside `divide-y` table
      borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
      child: Container(
        margin: const EdgeInsets.only(bottom: 6.8),
        padding: const EdgeInsets.all(13.6),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
          ),
        ),
        child: Row(
          children: [
            // Time
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
              decoration: BoxDecoration(
                color: AppColors.primaryLight,
                borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
              ),
              child: Text(
                time,
                // Web date: `text-sm font-black tracking-tight`
                style: const TextStyle(
                  fontSize: 11.9,
                  fontWeight: FontWeight.w900,
                  letterSpacing: -0.3,
                  color: AppColors.primary,
                ),
              ),
            ),
            const SizedBox(width: 10.2),

            // Patient info
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    patient,
                    // Web patient name: `text-sm font-black text-slate-800`
                    style: TextStyle(
                      fontSize: 11.9,
                      fontWeight: FontWeight.w900,
                      color: isDark
                          ? AppColors.textDarkPrimary
                          : AppColors.slate800,
                    ),
                  ),
                  Text(
                    type,
                    // Web meta line: `text-[10px] font-black uppercase tracking-widest text-slate-400`
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.0,
                      color: isDark
                          ? AppColors.textDarkSecondary
                          : AppColors.slate400,
                    ),
                  ),
                ],
              ),
            ),

            // Status
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 5.1),
              // Web status pill: `px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest` + 1px status border
              decoration: BoxDecoration(
                color: statusColor.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
                border: Border.all(color: statusColor.withValues(alpha: 0.2)),
              ),
              child: Text(
                status.toUpperCase(),
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w900,
                  color: statusColor,
                  letterSpacing: 1.0,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
