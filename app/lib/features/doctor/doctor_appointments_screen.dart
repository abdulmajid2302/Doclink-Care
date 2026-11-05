import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import '../../services/doctor_api_service.dart';

class DoctorAppointmentsScreen extends StatefulWidget {
  const DoctorAppointmentsScreen({super.key});

  @override
  State<DoctorAppointmentsScreen> createState() => _DoctorAppointmentsScreenState();
}

class _DoctorAppointmentsScreenState extends State<DoctorAppointmentsScreen> {
  String _selectedFilter = 'All';
  final TextEditingController _searchController = TextEditingController();

  List<Map<String, dynamic>> _appointments = [
    {
      'id': 'apt-101',
      'token': 'TK-04',
      'patientName': 'Muhammad Ali',
      'phone': '+92 301 2345678',
      'gender': 'Male',
      'age': 42,
      'date': 'Today',
      'timeSlot': '09:30 AM',
      'type': 'In-Person',
      'problem': 'Hypertension follow-up and blood pressure monitoring',
      'status': 'Confirmed',
      'fee': 2500,
    },
    {
      'id': 'apt-102',
      'token': 'TK-05',
      'patientName': 'Ayesha Noor',
      'phone': '+92 321 9876543',
      'gender': 'Female',
      'age': 28,
      'date': 'Today',
      'timeSlot': '10:15 AM',
      'type': 'Video Teleconsult',
      'problem': 'Acute chest tightness & palpitation during anxiety',
      'status': 'Pending',
      'fee': 2000,
    },
    {
      'id': 'apt-103',
      'token': 'TK-06',
      'patientName': 'Zainab Bibi',
      'phone': '+92 333 4567890',
      'gender': 'Female',
      'age': 55,
      'date': 'Today',
      'timeSlot': '11:00 AM',
      'type': 'In-Person',
      'problem': 'Post-cardiac stent routine checkup',
      'status': 'Confirmed',
      'fee': 2500,
    },
    {
      'id': 'apt-104',
      'token': 'TK-02',
      'patientName': 'Hamza Sheikh',
      'phone': '+92 345 6789012',
      'gender': 'Male',
      'age': 35,
      'date': 'Yesterday',
      'timeSlot': '04:30 PM',
      'type': 'In-Person',
      'problem': 'Elevated cholesterol and fatigue',
      'status': 'Completed',
      'fee': 2500,
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadAppointments();
  }

  Future<void> _loadAppointments() async {
    try {
      final list = await DoctorApiService.fetchAppointments();
      if (mounted && list.isNotEmpty) {
        setState(() {
          _appointments = list;
        });
      }
    } catch (_) {
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<Map<String, dynamic>> get _filteredAppointments {
    final query = _searchController.text.trim().toLowerCase();
    return _appointments.where((apt) {
      if (_selectedFilter != 'All' &&
          apt['status'].toString().toLowerCase() != _selectedFilter.toLowerCase()) {
        return false;
      }
      if (query.isNotEmpty) {
        final name = apt['patientName'].toString().toLowerCase();
        final token = apt['token'].toString().toLowerCase();
        final phone = apt['phone'].toString().toLowerCase();
        if (!name.contains(query) && !token.contains(query) && !phone.contains(query)) {
          return false;
        }
      }
      return true;
    }).toList();
  }

  void _updateStatus(String id, String newStatus) async {
    setState(() {
      final index = _appointments.indexWhere((a) => a['id'] == id);
      if (index != -1) {
        _appointments[index]['status'] = newStatus;
      }
    });
    await DoctorApiService.updateAppointmentStatus(id, newStatus);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Appointment $newStatus successfully'),
        backgroundColor: newStatus == 'Confirmed' || newStatus == 'Completed'
            ? AppColors.emerald
            : AppColors.emergency,
      ),
    );
  }

  void _showPrescriptionModal(Map<String, dynamic> apt) {
    final diagController = TextEditingController();
    final rxController = TextEditingController();
    final notesController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final isDark = Theme.of(ctx).brightness == Brightness.dark;
        final viewInsets = MediaQuery.of(ctx).viewInsets.bottom;

        return Container(
          height: MediaQuery.of(ctx).size.height * 0.85,
          // Web modal: `rounded-[2.5rem]` (34) top corners
          padding: EdgeInsets.fromLTRB(20.4, 16, 20.4, viewInsets + 20.4),
          decoration: BoxDecoration(
            color: isDark ? AppColors.cardDark : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusModal)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 44,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.withValues(alpha: 0.4),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    // Web modal icon chip: `rounded-xl`
                    decoration: BoxDecoration(
                      color: AppColors.primaryLight,
                      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                    ),
                    child: const Icon(LucideIcons.fileText, color: AppColors.primary, size: 18),
                  ),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Write Clinical Prescription',
                          // Web dialog title: `text-lg font-black text-slate-800 tracking-tight`
                          style: TextStyle(
                            fontSize: 15.3,
                            fontWeight: FontWeight.w900,
                            letterSpacing: -0.38,
                            color: isDark ? Colors.white : AppColors.slate900,
                          ),
                        ),
                        Text(
                          'Patient: ${apt['patientName']} (${apt['token']})',
                          // Web: `text-sm text-slate-400`
                          style: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(LucideIcons.x, size: 20),
                    onPressed: () => Navigator.of(ctx).pop(),
                  ),
                ],
              ),
              const Divider(height: 24),
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Primary Diagnosis', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700)),
                      const SizedBox(height: 6),
                      TextField(
                        controller: diagController,
                        style: TextStyle(fontSize: 11.9, color: isDark ? Colors.white : AppColors.slate900),
                        decoration: InputDecoration(
                          hintText: 'e.g. Essential Hypertension Grade I',
                          hintStyle: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
                          filled: true,
                          fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text('Rx / Prescribed Medications', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700)),
                      const SizedBox(height: 6),
                      TextField(
                        controller: rxController,
                        maxLines: 4,
                        style: TextStyle(fontSize: 11.9, color: isDark ? Colors.white : AppColors.slate900),
                        decoration: InputDecoration(
                          hintText: '1. Tab Amlodipine 5mg - 1 Tab OD (Morning)\n2. Tab Aspirin 75mg - 1 Tab OD (After lunch)',
                          hintStyle: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
                          filled: true,
                          fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Text('Clinical Advice & Dietary Guidelines', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700)),
                      const SizedBox(height: 6),
                      TextField(
                        controller: notesController,
                        maxLines: 3,
                        style: TextStyle(fontSize: 11.9, color: isDark ? Colors.white : AppColors.slate900),
                        decoration: InputDecoration(
                          hintText: 'Low sodium diet, 30 min daily brisk walking. Follow up in 2 weeks.',
                          hintStyle: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
                          filled: true,
                          fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                        ),
                      ),
                      const SizedBox(height: 20),
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: ElevatedButton.icon(
                          onPressed: () {
                            Navigator.of(ctx).pop();
                            _updateStatus(apt['id'], 'Completed');
                          },
                          icon: const Icon(LucideIcons.checkCheck, size: 16),
                          // Web save button: `rounded-xl font-black uppercase tracking-wider px-6 py-3.5`
                          label: const Text('ISSUE PRESCRIPTION & COMPLETE', style: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, letterSpacing: 0.68)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.emerald,
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final list = _filteredAppointments;

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      appBar: AppBar(
        title: Text(
          'Clinical Appointments'.toUpperCase(),
          // Web page heading: `text-3xl font-black text-gray-900 tracking-tight`
          style: const TextStyle(fontSize: 25.5, fontWeight: FontWeight.w900, letterSpacing: -0.64),
        ),
      ),
      body: Column(
        children: [
          // Search & Filter Header
          Container(
            padding: const EdgeInsets.fromLTRB(13.6, 10.2, 13.6, 10.2),
            color: isDark ? AppColors.cardDark : Colors.white,
            child: Column(
              children: [
                // Search field — web navbar input: `bg-gray-50 rounded-xl text-sm border-none`
                Container(
                  height: 44,
                  padding: const EdgeInsets.symmetric(horizontal: 13.6),
                  decoration: BoxDecoration(
                    color: isDark ? AppColors.slate800 : AppColors.slate50,
                    borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                  ),
                  child: Row(
                    children: [
                      const Icon(LucideIcons.search, size: 16, color: AppColors.primary),
                      const SizedBox(width: 10.2),
                      Expanded(
                        child: TextField(
                          controller: _searchController,
                          onChanged: (_) => setState(() {}),
                          style: TextStyle(
                            fontSize: 11.9,
                            color: isDark ? Colors.white : AppColors.slate900,
                          ),
                          decoration: const InputDecoration(
                            hintText: 'Search patient, phone or token...',
                            hintStyle: TextStyle(fontSize: 11.9, color: AppColors.slate400),
                            border: InputBorder.none,
                            isDense: true,
                          ),
                        ),
                      ),
                      if (_searchController.text.isNotEmpty)
                        IconButton(
                          icon: const Icon(LucideIcons.x, size: 14, color: AppColors.slate400),
                          onPressed: () {
                            _searchController.clear();
                            setState(() {});
                          },
                        ),
                    ],
                  ),
                ),

                const SizedBox(height: 10),

                // Status Tabs — web filter: container `bg-gray-100 p-1 rounded-2xl`,
                // pill `px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider`,
                // selected `bg-white text-[#38b6ff] shadow-sm ring-1 ring-black/5`
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: ['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled'].map((status) {
                      final isSelected = _selectedFilter == status;
                      return GestureDetector(
                        onTap: () => setState(() => _selectedFilter = status),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          margin: const EdgeInsets.only(right: 6.8),
                          padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 8.5),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? (isDark ? AppColors.slate700 : Colors.white)
                                : (isDark ? AppColors.slate800 : AppColors.slate100),
                            borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                            boxShadow: isSelected ? AppColors.shadowSoft : null,
                          ),
                          child: Text(
                            status,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.55,
                              color: isSelected
                                  ? AppColors.primary
                                  : (isDark ? AppColors.slate400 : AppColors.slate500),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
          ),

          // Appointments List
          Expanded(
            child: RefreshIndicator(
              onRefresh: _loadAppointments,
              child: list.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        // Web empty state icon: `w-16 h-16 text-slate-200`
                        const Icon(LucideIcons.calendarX, size: 54.4, color: AppColors.slate200),
                        const SizedBox(height: 13.6),
                        Text(
                          'No appointments found',
                          // Web: `font-black uppercase tracking-widest text-sm text-slate-400`
                          style: TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.19,
                            color: isDark ? AppColors.slate600 : AppColors.slate400,
                          ),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(13.6),
                    itemCount: list.length,
                    itemBuilder: (context, index) {
                      final apt = list[index];
                      final status = apt['status'] as String;

                      // Web status pill surfaces: emerald-50/emerald-600, amber-50/amber-600,
                      // blue-50/blue-600, slate-50/slate-500 (text + surface tokens)
                      Color statusColor;
                      Color statusSurface;
                      switch (status) {
                        case 'Confirmed':
                          statusColor = AppColors.successText;
                          statusSurface = AppColors.successSurface;
                          break;
                        case 'Pending':
                          statusColor = AppColors.warningText;
                          statusSurface = AppColors.warningSurface;
                          break;
                        case 'Completed':
                          statusColor = AppColors.infoText;
                          statusSurface = AppColors.infoSurface;
                          break;
                        default:
                          statusColor = AppColors.slate500;
                          statusSurface = AppColors.slate50;
                      }

                      return Container(
                        margin: const EdgeInsets.only(bottom: 13.6),
                        // Web list card: `rounded-2xl border-gray-100 shadow`
                        padding: const EdgeInsets.symmetric(horizontal: 20.4, vertical: 13.6),
                        decoration: BoxDecoration(
                          color: isDark ? AppColors.cardDark : Colors.white,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                          border: Border.all(
                            color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                          ),
                          boxShadow: AppColors.shadowCard,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Container(
                                  // Web chip: `rounded-lg text-[9px] font-black uppercase tracking-widest`
                                  padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 3.4),
                                  decoration: BoxDecoration(
                                    color: AppColors.secondary.withValues(alpha: 0.1),
                                    borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
                                    border: Border.all(color: AppColors.secondary.withValues(alpha: 0.2)),
                                  ),
                                  child: Text(
                                    apt['token'],
                                    style: const TextStyle(
                                      fontSize: 9,
                                      fontWeight: FontWeight.w900,
                                      color: AppColors.secondaryHover,
                                      letterSpacing: 0.9,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6.8),
                                Text(
                                  apt['patientName'],
                                  // Web patient name: `text-sm font-medium text-gray-900`
                                  style: TextStyle(
                                    fontSize: 11.9,
                                    fontWeight: FontWeight.w500,
                                    color: isDark ? Colors.white : AppColors.slate900,
                                  ),
                                ),
                                const Spacer(),
                                Container(
                                  // Web status pill: `px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest`
                                  padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 3.4),
                                  decoration: BoxDecoration(
                                    color: statusSurface,
                                    borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                                    border: Border.all(color: statusSurface),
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
                            const SizedBox(height: 6.8),
                            Text(
                              '${apt['gender']}, ${apt['age']} Yrs • ${apt['phone']}',
                              // Web: `text-xs text-gray-500`
                              style: const TextStyle(fontSize: 10.2, color: AppColors.slate500),
                            ),
                            const SizedBox(height: 5.1),
                            Row(
                              children: [
                                const Icon(LucideIcons.clock, size: 13, color: AppColors.primary),
                                const SizedBox(width: 5.1),
                                Text(
                                  '${apt['date']} at ${apt['timeSlot']} (${apt['type']})',
                                  // Web date: `text-sm text-gray-900`
                                  style: TextStyle(
                                    fontSize: 11.9,
                                    fontWeight: FontWeight.w500,
                                    color: isDark ? AppColors.slate200 : AppColors.slate900,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6.8),
                            Text(
                              'Problem: ${apt['problem']}',
                              // Web reason cell: `text-sm text-gray-500`
                              style: TextStyle(
                                fontSize: 11.9,
                                height: 1.35,
                                color: isDark ? AppColors.slate300 : AppColors.slate500,
                              ),
                            ),
                            const SizedBox(height: 13.6),
                            const Divider(height: 1),
                            const SizedBox(height: 10.2),
                            // Action buttons
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                if (status == 'Pending') ...[
                                  OutlinedButton(
                                    onPressed: () => _updateStatus(apt['id'], 'Cancelled'),
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: AppColors.red600,
                                      side: const BorderSide(color: AppColors.red600),
                                      // Web button: `px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest`
                                      padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                                    ),
                                    child: const Text('Decline', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0)),
                                  ),
                                  const SizedBox(width: 6.8),
                                  ElevatedButton(
                                    onPressed: () => _updateStatus(apt['id'], 'Confirmed'),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppColors.emerald,
                                      foregroundColor: Colors.white,
                                      elevation: 0,
                                      padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                                    ),
                                    child: const Text('Confirm Slot', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0)),
                                  ),
                                ] else if (status == 'Confirmed') ...[
                                  OutlinedButton(
                                    onPressed: () => _updateStatus(apt['id'], 'Cancelled'),
                                    style: OutlinedButton.styleFrom(
                                      foregroundColor: AppColors.red600,
                                      padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                                    ),
                                    child: const Text('Cancel', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0)),
                                  ),
                                  const SizedBox(width: 6.8),
                                  ElevatedButton.icon(
                                    onPressed: () => _showPrescriptionModal(apt),
                                    icon: const Icon(LucideIcons.filePlus, size: 13),
                                    label: const Text('Prescribe & Complete', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.0)),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppColors.primary,
                                      foregroundColor: Colors.white,
                                      elevation: 0,
                                      padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 5.1),
                                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl)),
                                    ),
                                  ),
                                ] else ...[
                                  Text(
                                    'Fee Paid: PKR ${apt['fee']}',
                                    style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w900, color: AppColors.successText),
                                  ),
                                ],
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: const DoctorBottomNavBar(activeTab: DoctorNavTab.appointments),
    );
  }
}
