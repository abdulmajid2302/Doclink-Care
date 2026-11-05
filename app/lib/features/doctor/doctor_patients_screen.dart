import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import '../../services/doctor_api_service.dart';

class DoctorPatientsScreen extends StatefulWidget {
  const DoctorPatientsScreen({super.key});

  @override
  State<DoctorPatientsScreen> createState() => _DoctorPatientsScreenState();
}

class _DoctorPatientsScreenState extends State<DoctorPatientsScreen> {
  final TextEditingController _searchController = TextEditingController();

  List<Map<String, dynamic>> _patients = [
    {
      'id': 'p-1',
      'name': 'Muhammad Ali',
      'phone': '+92 301 2345678',
      'age': 42,
      'gender': 'Male',
      'bloodGroup': 'B+',
      'lastVisit': 'Yesterday',
      'visitsCount': 4,
      'condition': 'Essential Hypertension',
      'lastRx': 'Tab Amlodipine 5mg OD',
    },
    {
      'id': 'p-2',
      'name': 'Ayesha Noor',
      'phone': '+92 321 9876543',
      'age': 28,
      'gender': 'Female',
      'bloodGroup': 'O+',
      'lastVisit': '3 days ago',
      'visitsCount': 2,
      'condition': 'Cardiac Anxiety & Palpitations',
      'lastRx': 'Tab Propranolol 10mg PRN',
    },
    {
      'id': 'p-3',
      'name': 'Zainab Bibi',
      'phone': '+92 333 4567890',
      'age': 55,
      'gender': 'Female',
      'bloodGroup': 'A+',
      'lastVisit': '1 week ago',
      'visitsCount': 7,
      'condition': 'Post-PCI Stent Maintenance',
      'lastRx': 'Tab Clopidogrel 75mg OD',
    },
    {
      'id': 'p-4',
      'name': 'Hamza Sheikh',
      'phone': '+92 345 6789012',
      'age': 35,
      'gender': 'Male',
      'bloodGroup': 'AB+',
      'lastVisit': '2 weeks ago',
      'visitsCount': 3,
      'condition': 'Hyperlipidemia & Mild Angina',
      'lastRx': 'Tab Atorvastatin 20mg HS',
    },
    {
      'id': 'p-5',
      'name': 'Fatima Tariq',
      'phone': '+92 300 5551234',
      'age': 49,
      'gender': 'Female',
      'bloodGroup': 'B-',
      'lastVisit': '1 month ago',
      'visitsCount': 5,
      'condition': 'Arrhythmia Monitoring',
      'lastRx': 'Tab Metoprolol 25mg OD',
    },
  ];

  @override
  void initState() {
    super.initState();
    _loadPatients();
  }

  Future<void> _loadPatients() async {
    try {
      final list = await DoctorApiService.fetchPatients();
      if (mounted && list.isNotEmpty) {
        setState(() {
          _patients = list;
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

  List<Map<String, dynamic>> get _filteredPatients {
    final query = _searchController.text.trim().toLowerCase();
    if (query.isEmpty) return _patients;
    return _patients.where((p) {
      final name = p['name'].toString().toLowerCase();
      final phone = p['phone'].toString().toLowerCase();
      final condition = p['condition'].toString().toLowerCase();
      return name.contains(query) || phone.contains(query) || condition.contains(query);
    }).toList();
  }

  void _showPatientDetails(Map<String, dynamic> patient) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        final isDark = Theme.of(ctx).brightness == Brightness.dark;
        return Container(
          padding: const EdgeInsets.all(20.4),
          decoration: BoxDecoration(
            color: isDark ? AppColors.cardDark : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusModal)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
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
                    width: 52,
                    height: 52,
                    // Web modal icon chip: `rounded-2xl`
                    decoration: BoxDecoration(
                      color: AppColors.primaryLight,
                      borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                    ),
                    child: Center(
                      child: Text(
                        patient['name'][0],
                        style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: AppColors.primary),
                      ),
                    ),
                  ),
                  const SizedBox(width: 13.6),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          patient['name'],
                          // Web modal title: `text-xl font-black tracking-tight`
                          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, letterSpacing: -0.43, color: isDark ? Colors.white : AppColors.slate900),
                        ),
                        Text(
                          '${patient['gender']}, ${patient['age']} Years • Blood Group: ${patient['bloodGroup']}',
                          // Web: `text-sm text-slate-400`
                          style: const TextStyle(fontSize: 11.9, color: AppColors.slate400),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 18),
              const Divider(height: 1),
              const SizedBox(height: 14),
              _buildDetailRow('Contact Phone', patient['phone'], isDark),
              _buildDetailRow('Total Clinical Visits', '${patient['visitsCount']} Visits', isDark),
              _buildDetailRow('Last Consultation', patient['lastVisit'], isDark),
              _buildDetailRow('Primary Diagnosis', patient['condition'], isDark),
              _buildDetailRow('Active Prescription', patient['lastRx'], isDark),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Opening medical vault for ${patient['name']}')),
                    );
                  },
                  icon: const Icon(LucideIcons.folderHeart, size: 16),
                  // Web button: `rounded-2xl font-black uppercase tracking-wider px-6 py-3.5`
                  label: const Text('OPEN PATIENT HEALTH VAULT', style: TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, letterSpacing: 0.68)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 11.9),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXxl)),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildDetailRow(String label, String value, bool isDark) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5.1),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Web: `text-xs text-slate-400`
          Text(label, style: const TextStyle(fontSize: 10.2, color: AppColors.slate400)),
          // Web: `text-sm font-bold text-slate-900`
          Text(value, style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: isDark ? Colors.white : AppColors.slate900)),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final list = _filteredPatients;

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      appBar: AppBar(
        title: Text(
          'Clinical Patients'.toUpperCase(),
          // Web page heading: `text-3xl font-black text-[#0f172a] tracking-tight`
          style: const TextStyle(fontSize: 25.5, fontWeight: FontWeight.w900, letterSpacing: -0.64),
        ),
      ),
      body: Column(
        children: [
          // Search Bar — web: `pl-12 pr-4 py-4 bg-white border-2 border-slate-100 rounded-[1.5rem] text-sm font-bold text-slate-700 shadow-sm`
          Container(
            padding: const EdgeInsets.all(13.6),
            color: isDark ? AppColors.cardDark : Colors.white,
            child: Container(
              height: 46,
              padding: const EdgeInsets.symmetric(horizontal: 13.6),
              decoration: BoxDecoration(
                color: isDark ? AppColors.slate800 : Colors.white,
                borderRadius: BorderRadius.circular(AppDimensions.radiusCard),
                border: Border.all(
                  color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
                  width: 2,
                ),
                boxShadow: AppColors.shadowSoft,
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.search, size: 20, color: AppColors.slate400),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: TextField(
                      controller: _searchController,
                      onChanged: (_) => setState(() {}),
                      style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, color: isDark ? AppColors.slate200 : AppColors.slate700),
                      decoration: const InputDecoration(
                        hintText: 'Search patients by name, phone or condition...',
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
          ),

          // Patients List
          Expanded(
            child: RefreshIndicator(
              onRefresh: _loadPatients,
              child: list.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        // Web empty state: slate-300 icon in slate-50 circle
                        const Icon(LucideIcons.userX, size: 48, color: AppColors.slate300),
                        const SizedBox(height: 13.6),
                        // Web: `text-xl font-black uppercase text-slate-900`
                        Text('No patients found', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: isDark ? AppColors.slate300 : AppColors.slate900)),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(13.6),
                    itemCount: list.length,
                    itemBuilder: (context, index) {
                      final p = list[index];

                      return Container(
                        margin: const EdgeInsets.only(bottom: 13.6),
                        // Web patient card: `rounded-[2.5rem] p-8 border-2 border-slate-50`
                        padding: const EdgeInsets.all(20.4),
                        decoration: BoxDecoration(
                          color: isDark ? AppColors.cardDark : Colors.white,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusModal),
                          border: Border.all(
                            color: isDark ? AppColors.cardBorderDark : AppColors.slate50,
                            width: 2,
                          ),
                          boxShadow: AppColors.shadowCard,
                        ),
                        child: InkWell(
                          onTap: () => _showPatientDetails(p),
                          child: Row(
                            children: [
                              Container(
                                // Web avatar: `w-16 h-16 rounded-2xl ... text-xl font-black` (64 → 54.4)
                                width: 54.4,
                                height: 54.4,
                                decoration: BoxDecoration(
                                  color: AppColors.primary.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                                ),
                                child: Center(
                                  child: Text(
                                    p['name'][0],
                                    style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: AppColors.primary),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 13.6),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Text(
                                          p['name'],
                                          // Web: `text-lg font-black`
                                          style: TextStyle(fontSize: 15.3, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.slate900),
                                        ),
                                        const SizedBox(width: 6.8),
                                        Container(
                                          // Web chip: `rounded-full font-black text-[10px] tracking-wide`
                                          padding: const EdgeInsets.symmetric(horizontal: 6.8, vertical: 3.4),
                                          decoration: BoxDecoration(
                                            color: AppColors.successSurface,
                                            borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
                                          ),
                                          child: Text(
                                            p['bloodGroup'],
                                            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: AppColors.successText, letterSpacing: 0.25),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 3.4),
                                    Text(
                                      '${p['gender']}, ${p['age']} Yrs • ${p['phone']}',
                                      // Web: `text-xs font-bold text-slate-400`
                                      style: const TextStyle(fontSize: 10.2, fontWeight: FontWeight.w700, color: AppColors.slate400),
                                    ),
                                    const SizedBox(height: 3.4),
                                    Text(
                                      'Condition: ${p['condition']}',
                                      // Web: `text-xs font-bold text-slate-500`
                                      style: TextStyle(
                                        fontSize: 10.2,
                                        fontWeight: FontWeight.w700,
                                        color: isDark ? AppColors.slate300 : AppColors.slate500,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const Icon(LucideIcons.chevronRight, size: 16, color: AppColors.slate400),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: const DoctorBottomNavBar(activeTab: DoctorNavTab.patients),
    );
  }
}
