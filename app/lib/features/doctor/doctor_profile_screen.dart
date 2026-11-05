import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import 'widgets/doctor_bottom_nav_bar.dart';
import '../../services/doctor_api_service.dart';

class DoctorProfileScreen extends StatefulWidget {
  const DoctorProfileScreen({super.key});

  @override
  State<DoctorProfileScreen> createState() => _DoctorProfileScreenState();
}

class _DoctorProfileScreenState extends State<DoctorProfileScreen> {
  final TextEditingController _nameController = TextEditingController(text: 'Dr. Ahmad Khan');
  final TextEditingController _phoneController = TextEditingController(text: '+92 300 9876543');
  final TextEditingController _emailController = TextEditingController(text: 'dr.ahmad@doclink.com');
  final TextEditingController _experienceController = TextEditingController(text: '14');
  final TextEditingController _bioController = TextEditingController(
    text: 'Senior Interventional Cardiologist specializing in acute coronary syndrome, diagnostic angiograms, hypertension management, and preventative cardiovascular care.',
  );

  String _selectedSpecialty = 'Cardiology';
  int _sessionDuration = 15;
  bool _emergencyAvailable = true;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    try {
      final p = await DoctorApiService.fetchProfile();
      if (mounted) {
        setState(() {
          if (p['name'] != null) _nameController.text = p['name'].toString();
          if (p['phone'] != null) _phoneController.text = p['phone'].toString();
          if (p['email'] != null) _emailController.text = p['email'].toString();
          if (p['experience'] != null) _experienceController.text = p['experience'].toString();
          if (p['bio'] != null) _bioController.text = p['bio'].toString();
          if (p['specialization'] != null) {
            final spec = p['specialization'].toString();
            if (_specialties.contains(spec)) {
              _selectedSpecialty = spec;
            }
          }
          if (p['emergencyAvailableNow'] != null) {
            _emergencyAvailable = p['emergencyAvailableNow'] == true;
          }
        });
      }
    } catch (_) {}
  }

  final List<String> _specialties = [
    'Cardiology',
    'Dermatology',
    'Endocrinology',
    'Gastroenterology',
    'Neurology',
    'Oncology',
    'Orthopedics',
    'Pediatrics',
    'Psychiatry',
    'General Physician',
    'Dentist',
    'Eye Specialist',
    'ENT Specialist',
    'Gynecologist',
    'Surgeon',
    'Urologist',
    'Nephrologist',
  ];

  Future<void> _saveProfile() async {
    setState(() => _isSaving = true);
    try {
      await DoctorApiService.updateProfile({
        'name': _nameController.text.trim(),
        'phone': _phoneController.text.trim(),
        'specialization': _selectedSpecialty,
        'experience': int.tryParse(_experienceController.text.trim()) ?? 10,
        'bio': _bioController.text.trim(),
        'emergencyAvailableNow': _emergencyAvailable,
      });
      if (mounted) {
        setState(() => _isSaving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.emerald,
            content: Text('Doctor profile and clinical settings updated successfully!'),
          ),
        );
      }
    } catch (_) {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  void _showChangePasswordDialog() {
    final oldPassCtrl = TextEditingController();
    final newPassCtrl = TextEditingController();
    final confirmPassCtrl = TextEditingController();

    showDialog(
      context: context,
      builder: (dialogCtx) {
        final isDark = Theme.of(dialogCtx).brightness == Brightness.dark;
        return AlertDialog(
          // Web modal: `rounded-[2.5rem]` (34)
          shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(AppDimensions.radiusModal))),
          backgroundColor: isDark ? AppColors.cardDark : Colors.white,
          title: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppColors.primary.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: const Icon(LucideIcons.keyRound, color: AppColors.primary, size: 20),
              ),
              const SizedBox(width: 10.2),
              // Web dialog title: `text-lg font-black tracking-tight`
              const Text('Change Password', style: TextStyle(fontSize: 15.3, fontWeight: FontWeight.w900, letterSpacing: -0.38)),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: oldPassCtrl,
                obscureText: true,
                decoration: InputDecoration(
                  labelText: 'Current Password',
                  filled: true,
                  fillColor: isDark ? AppColors.slate800 : AppColors.slate100,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: newPassCtrl,
                obscureText: true,
                decoration: InputDecoration(
                  labelText: 'New Password',
                  filled: true,
                  fillColor: isDark ? AppColors.slate800 : AppColors.slate100,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: confirmPassCtrl,
                obscureText: true,
                decoration: InputDecoration(
                  labelText: 'Confirm New Password',
                  filled: true,
                  fillColor: isDark ? AppColors.slate800 : AppColors.slate100,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogCtx),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                if (newPassCtrl.text.isEmpty || newPassCtrl.text != confirmPassCtrl.text) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Passwords do not match or cannot be empty')),
                  );
                  return;
                }
                Navigator.pop(dialogCtx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    backgroundColor: AppColors.emerald,
                    content: Text('Password updated securely!'),
                  ),
                );
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
              ),
              child: const Text('Update Password'),
            ),
          ],
        );
      },
    );
  }

  void _confirmLogout() {
    showDialog(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          shape: const RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(AppDimensions.radiusModal))),
          title: const Text('Logout', style: TextStyle(fontSize: 15.3, fontWeight: FontWeight.w900, letterSpacing: -0.38)),
          content: const Text('Are you sure you want to end your doctor session?'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                context.go('/doctor/login');
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.emergency,
                foregroundColor: Colors.white,
              ),
              child: const Text('Logout'),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      appBar: AppBar(
        backgroundColor: isDark ? AppColors.cardDark : Colors.white,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'DOCTOR PROFILE'.toUpperCase(),
              // Web profile heading: `text-2xl font-bold text-gray-900`
              style: TextStyle(
                fontSize: 20.4,
                fontWeight: FontWeight.w700,
                color: isDark ? Colors.white : Colors.black87,
              ),
            ),
            const Text(
              'Practice credentials, fees & duty mode',
              // Web subtitle: `text-gray-500` (base 13.6)
              style: TextStyle(fontSize: 13.6, color: AppColors.slate500, fontWeight: FontWeight.w400),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(LucideIcons.logOut, size: 20, color: AppColors.emergency),
            onPressed: _confirmLogout,
            tooltip: 'Logout',
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadProfile,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(13.6),
        child: Column(
          children: [
            // Hero Profile Card — web: `rounded-2xl shadow-sm border-gray-100`
            Container(
              width: double.infinity,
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
                children: [
                  Stack(
                    alignment: Alignment.bottomRight,
                    children: [
                      Container(
                        width: 84,
                        height: 84,
                        decoration: BoxDecoration(
                          gradient: AppColors.secondaryGradient,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.secondary.withValues(alpha: 0.3),
                              blurRadius: 12,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: const Center(
                          child: Text(
                            'AK',
                            style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white),
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: AppColors.primary,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                        ),
                        child: const Icon(LucideIcons.camera, size: 14, color: Colors.white),
                      ),
                    ],
                  ),
                  const SizedBox(height: 13.6),
                  Text(
                    _nameController.text,
                    // Web: `text-3xl font-bold text-gray-900`
                    style: TextStyle(
                      fontSize: 25.5,
                      fontWeight: FontWeight.w700,
                      color: isDark ? Colors.white : AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '$_selectedSpecialty • ${_experienceController.text} Yrs Experience',
                    // Web: `text-lg text-gray-600`
                    style: const TextStyle(
                      fontSize: 15.3,
                      fontWeight: FontWeight.w400,
                      color: AppColors.slate600,
                    ),
                  ),
                  const SizedBox(height: 10.2),
                  // PMDC Badge
                  Container(
                    // Web badge: `px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-600`
                    padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 3.4),
                    decoration: BoxDecoration(
                      color: AppColors.successSurface,
                      borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.shieldCheck, size: 14, color: AppColors.successText),
                        SizedBox(width: 5.1),
                        Text(
                          'Verified PMDC License # 12948-P',
                          style: TextStyle(fontSize: 10.2, fontWeight: FontWeight.w900, letterSpacing: 0.51, color: AppColors.successText),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Emergency On-Duty Toggle Card — web emergency: `bg-red-50 text-red-600 border-red-100 rounded-lg`
            Container(
              padding: const EdgeInsets.all(13.6),
              decoration: BoxDecoration(
                color: _emergencyAvailable
                    ? AppColors.dangerSurface
                    : (isDark ? AppColors.cardDark : Colors.white),
                borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                border: Border.all(
                  color: _emergencyAvailable
                      ? AppColors.red600.withValues(alpha: 0.3)
                      : (isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10.2),
                    decoration: BoxDecoration(
                      color: _emergencyAvailable ? AppColors.red600 : Colors.grey.withValues(alpha: 0.2),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      LucideIcons.ambulance,
                      color: _emergencyAvailable ? Colors.white : Colors.grey,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 13.6),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '24/7 Emergency Response Duty',
                          // Web: `text-sm font-black text-red-600`
                          style: TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w900,
                            color: _emergencyAvailable ? AppColors.red600 : (isDark ? Colors.white : AppColors.textPrimary),
                          ),
                        ),
                        const SizedBox(height: 3.4),
                        Text(
                          'Active status flags your profile in patient emergency SOS triage.',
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
                    value: _emergencyAvailable,
                    activeThumbColor: AppColors.emergency,
                    activeTrackColor: AppColors.emergency.withValues(alpha: 0.5),
                    onChanged: (val) {
                      setState(() => _emergencyAvailable = val);
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Clinical Details Card — web ProfileSettings card: `rounded-3xl shadow-xl border-2 border-slate-100 p-8`
            Container(
              padding: const EdgeInsets.all(27.2),
              decoration: BoxDecoration(
                color: isDark ? AppColors.cardDark : Colors.white,
                borderRadius: BorderRadius.circular(AppDimensions.radiusCard),
                border: Border.all(
                  color: isDark ? AppColors.cardBorderDark : AppColors.slate100,
                  width: 2,
                ),
                boxShadow: AppColors.shadowDeep,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(LucideIcons.stethoscope, size: 18, color: AppColors.primary),
                      const SizedBox(width: 6.8),
                      Text(
                        'PRACTICE INFORMATION'.toUpperCase(),
                        // Web micro-label: `text-[10px] font-black uppercase tracking-widest text-slate-400`
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.0,
                          color: isDark ? AppColors.textDarkSecondary : AppColors.slate400,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20.4),

                  // Specialization Dropdown
                  Text(
                    'Clinical Specialty',
                    style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700),
                  ),
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 13.6),
                    // Web input: `bg-gray-50 rounded-xl`
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.slate800 : AppColors.slate50,
                      borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                    ),
                    child: DropdownButtonHideUnderline(
                      child: DropdownButton<String>(
                        value: _selectedSpecialty,
                        isExpanded: true,
                        dropdownColor: isDark ? AppColors.slate800 : Colors.white,
                        items: _specialties.map((s) {
                          return DropdownMenuItem(
                            value: s,
                            // Web input text: `font-medium` (500)
                            child: Text(s, style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w500)),
                          );
                        }).toList(),
                        onChanged: (val) {
                          if (val != null) setState(() => _selectedSpecialty = val);
                        },
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),

                  // Experience & Duration
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Years Experience',
                              style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700),
                            ),
                            const SizedBox(height: 6),
                            TextField(
                              controller: _experienceController,
                              keyboardType: TextInputType.number,
                              decoration: InputDecoration(
                                hintText: '14',
                                filled: true,
                                fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                                contentPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 11.9),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'OPD Slot Duration',
                              style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700),
                            ),
                            const SizedBox(height: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10.2),
                              decoration: BoxDecoration(
                                color: isDark ? AppColors.slate800 : AppColors.slate50,
                                borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                              ),
                              child: DropdownButtonHideUnderline(
                                child: DropdownButton<int>(
                                  value: _sessionDuration,
                                  isExpanded: true,
                                  dropdownColor: isDark ? AppColors.slate800 : Colors.white,
                                  items: [10, 15, 20, 30].map((mins) {
                                    return DropdownMenuItem(
                                      value: mins,
                                      child: Text('$mins mins', style: const TextStyle(fontSize: 11.9, fontWeight: FontWeight.w500)),
                                    );
                                  }).toList(),
                                  onChanged: (val) {
                                    if (val != null) setState(() => _sessionDuration = val);
                                  },
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // Phone & Email
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Contact Phone',
                              style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700),
                            ),
                            const SizedBox(height: 6),
                            TextField(
                              controller: _phoneController,
                              decoration: InputDecoration(
                                prefixIcon: const Icon(LucideIcons.phone, size: 16, color: AppColors.primary),
                                filled: true,
                                fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                                contentPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 11.9),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Doctor Email',
                              style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700),
                            ),
                            const SizedBox(height: 6),
                            TextField(
                              controller: _emailController,
                              decoration: InputDecoration(
                                prefixIcon: const Icon(LucideIcons.mail, size: 16, color: AppColors.primary),
                                filled: true,
                                fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                                contentPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 11.9),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  Text(
                    'Professional Bio',
                    style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700, letterSpacing: 0.3, color: isDark ? Colors.white70 : AppColors.slate700),
                  ),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _bioController,
                    maxLines: 3,
                    decoration: InputDecoration(
                      hintText: 'Describe your expertise and qualifications...',
                      filled: true,
                      fillColor: isDark ? AppColors.slate800 : AppColors.slate50,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXl), borderSide: BorderSide.none),
                      contentPadding: const EdgeInsets.all(13.6),
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Save Profile Button
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: _isSaving ? null : _saveProfile,
                      icon: _isSaving
                          ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : const Icon(LucideIcons.save, size: 18),
                      label: Text(_isSaving ? 'Saving...' : 'Update Doctor Profile', style: const TextStyle(fontSize: 13.6, fontWeight: FontWeight.w900, letterSpacing: 0.68)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        // Web save button: `px-8 py-3.5 rounded-2xl font-black uppercase tracking-wider shadow-xl`
                        padding: const EdgeInsets.symmetric(vertical: 11.9),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusXxl)),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Quick Links / Actions — web card: `rounded-2xl shadow-sm border-gray-100`
            Container(
              padding: const EdgeInsets.all(13.6),
              decoration: BoxDecoration(
                color: isDark ? AppColors.cardDark : Colors.white,
                borderRadius: BorderRadius.circular(AppDimensions.radiusXxl),
                border: Border.all(
                  color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                ),
                boxShadow: AppColors.shadowSoft,
              ),
              child: Material(
                color: Colors.transparent,
                child: Column(
                  children: [
                    ListTile(
                      leading: Container(
                        padding: const EdgeInsets.all(8),
                        // Web icon chip: `rounded-xl bg-blue-50`
                        decoration: BoxDecoration(
                          color: AppColors.infoSurface,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                        ),
                        child: const Icon(LucideIcons.building2, size: 18, color: AppColors.infoText),
                      ),
                      // Web menu item: `text-sm font-bold`
                      title: const Text('Manage Consultation Clinics', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700)),
                      subtitle: const Text('3 facilities configured', style: TextStyle(fontSize: 10.2, color: AppColors.slate400)),
                      trailing: const Icon(LucideIcons.chevronRight, size: 18, color: AppColors.slate400),
                      onTap: () => context.go('/doctor/clinics'),
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppColors.primaryLight,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                        ),
                        child: const Icon(LucideIcons.keyRound, size: 18, color: AppColors.primary),
                      ),
                      title: const Text('Change Password', style: TextStyle(fontSize: 11.9, fontWeight: FontWeight.w700)),
                      trailing: const Icon(LucideIcons.chevronRight, size: 18, color: AppColors.slate400),
                      onTap: _showChangePasswordDialog,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 40),
          ],
        ),
        ),
      ),
      bottomNavigationBar: const DoctorBottomNavBar(activeTab: DoctorNavTab.profile),
    );
  }
}
