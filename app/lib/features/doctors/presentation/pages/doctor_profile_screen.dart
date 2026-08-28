import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../shared/widgets/custom_button.dart';
import '../../../../shared/widgets/custom_text_field.dart';
import '../widgets/doctor_dashboard_layout.dart';

/// Doctor profile management screen
class DoctorProfileScreen extends StatefulWidget {
  const DoctorProfileScreen({super.key});

  @override
  State<DoctorProfileScreen> createState() => _DoctorProfileScreenState();
}

class _DoctorProfileScreenState extends State<DoctorProfileScreen> {
  Map<String, dynamic>? _doctor;
  bool _loading = true;
  bool _saving = false;
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _specializationController = TextEditingController();
  final _experienceController = TextEditingController();
  final _feeController = TextEditingController();
  final _aboutController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    await Future.delayed(const Duration(seconds: 1));
    if (!mounted) return;
    setState(() {
      _doctor = {
        'name': 'Dr. Sarah Johnson',
        'email': 'sarah.johnson@doclink.com',
        'phone': '+92 300 1234567',
        'specialization': 'Cardiologist',
        'experience': '15',
        'consultationFee': '1500',
        'about': 'Experienced cardiologist specializing in preventive cardiology and heart disease management.',
        'city': 'Karachi',
        'clinicName': 'Heart Care Clinic',
      };
      _nameController.text = _doctor!['name'];
      _emailController.text = _doctor!['email'];
      _phoneController.text = _doctor!['phone'];
      _specializationController.text = _doctor!['specialization'];
      _experienceController.text = _doctor!['experience'];
      _feeController.text = _doctor!['consultationFee'];
      _aboutController.text = _doctor!['about'];
      _loading = false;
    });
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    await Future.delayed(const Duration(seconds: 1));
    if (!mounted) return;
    setState(() => _saving = false);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Profile updated successfully')),
    );
  }

  void _handleNavigate(String page) {
    debugPrint('Navigate to: $page');
  }

  void _handleLogout() {
    debugPrint('Logout');
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _specializationController.dispose();
    _experienceController.dispose();
    _feeController.dispose();
    _aboutController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return DoctorDashboardLayout(
        activePage: 'profile',
        onNavigate: _handleNavigate,
        onLogout: _handleLogout,
        child: const Center(child: CircularProgressIndicator()),
      );
    }

    return DoctorDashboardLayout(
      activePage: 'profile',
      doctor: _doctor,
      onNavigate: _handleNavigate,
      onLogout: _handleLogout,
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppDimensions.xl),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildHeader(context),
              const SizedBox(height: AppDimensions.xxl),
              _buildProfilePhoto(context),
              const SizedBox(height: AppDimensions.xxl),
              _buildPersonalInfo(context),
              const SizedBox(height: AppDimensions.xxl),
              _buildProfessionalInfo(context),
              const SizedBox(height: AppDimensions.xxl),
              _buildAboutSection(context),
              const SizedBox(height: AppDimensions.xxl),
              _buildSaveButton(context),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Text(
      'My Profile',
      style: Theme.of(context).textTheme.headlineMedium?.copyWith(
            fontWeight: FontWeight.w900,
          ),
    );
  }

  Widget _buildProfilePhoto(BuildContext context) {
    return Center(
      child: Column(
        children: [
          Stack(
            children: [
              CircleAvatar(
                radius: 64,
                backgroundColor: AppColors.docLinkBlue.withValues(alpha: 0.1),
                child: Text(
                  _doctor?['name']?.toString().substring(0, 1) ?? 'D',
                  style: const TextStyle(
                    color: AppColors.docLinkBlue,
                    fontWeight: FontWeight.w700,
                    fontSize: 48,
                  ),
                ),
              ),
              Positioned(
                bottom: 0,
                right: 0,
                child: Container(
                  padding: const EdgeInsets.all(AppDimensions.sm),
                  decoration: BoxDecoration(
                    color: AppColors.docLinkBlue,
                    borderRadius: BorderRadius.circular(AppDimensions.radiusSm),
                  ),
                  child: const Icon(
                    Icons.camera_alt,
                    color: AppColors.white,
                    size: 20,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.md),
          Text(
            _doctor?['name'] ?? 'Doctor Name',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: AppDimensions.xs),
          Text(
            _doctor?['specialization'] ?? 'Specialization',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.textSecondary,
                ),
          ),
        ],
      ),
    );
  }

  Widget _buildPersonalInfo(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Personal Information',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: AppDimensions.lg),
        CustomTextField(
          controller: _nameController,
          label: 'Full Name',
          hint: 'Enter your full name',
          icon: Icons.person_outline,
          validator: (value) {
            if (value == null || value.isEmpty) {
              return 'Please enter your name';
            }
            return null;
          },
        ),
        const SizedBox(height: AppDimensions.lg),
        CustomTextField(
          controller: _emailController,
          label: 'Email Address',
          hint: 'Enter your email',
          icon: Icons.email_outlined,
          keyboardType: TextInputType.emailAddress,
          validator: (value) {
            if (value == null || value.isEmpty) {
              return 'Please enter your email';
            }
            return null;
          },
        ),
        const SizedBox(height: AppDimensions.lg),
        CustomTextField(
          controller: _phoneController,
          label: 'Phone Number',
          hint: 'Enter your phone number',
          icon: Icons.phone_outlined,
          keyboardType: TextInputType.phone,
          validator: (value) {
            if (value == null || value.isEmpty) {
              return 'Please enter your phone number';
            }
            return null;
          },
        ),
      ],
    );
  }

  Widget _buildProfessionalInfo(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Professional Information',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: AppDimensions.lg),
        CustomTextField(
          controller: _specializationController,
          label: 'Specialization',
          hint: 'Enter your specialization',
          icon: Icons.medical_services_outlined,
          validator: (value) {
            if (value == null || value.isEmpty) {
              return 'Please enter your specialization';
            }
            return null;
          },
        ),
        const SizedBox(height: AppDimensions.lg),
        CustomTextField(
          controller: _experienceController,
          label: 'Years of Experience',
          hint: 'Enter years of experience',
          icon: Icons.work_outline,
          keyboardType: TextInputType.number,
          validator: (value) {
            if (value == null || value.isEmpty) {
              return 'Please enter your experience';
            }
            return null;
          },
        ),
        const SizedBox(height: AppDimensions.lg),
        CustomTextField(
          controller: _feeController,
          label: 'Consultation Fee (PKR)',
          hint: 'Enter consultation fee',
          icon: Icons.payments_outlined,
          keyboardType: TextInputType.number,
          validator: (value) {
            if (value == null || value.isEmpty) {
              return 'Please enter consultation fee';
            }
            return null;
          },
        ),
      ],
    );
  }

  Widget _buildAboutSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'About',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: AppDimensions.lg),
        TextField(
          controller: _aboutController,
          maxLines: 5,
          decoration: InputDecoration(
            hintText: 'Write about yourself...',
            hintStyle: TextStyle(color: AppColors.textSecondary.withValues(alpha: 0.7)),
            filled: true,
            fillColor: AppColors.bgSecondary,
            border: OutlineInputBorder (
              borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
              borderSide: BorderSide(color: AppColors.borderColor),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
              borderSide: BorderSide(color: AppColors.borderColor),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(AppDimensions.radiusLg),
              borderSide: BorderSide(color: AppColors.docLinkBlue, width: 2),
            ),
            contentPadding: const EdgeInsets.all(AppDimensions.lg),
          ),
        ),
      ],
    );
  }

  Widget _buildSaveButton(BuildContext context) {
    return CustomButton(
      text: 'Save Changes',
      onPressed: _saving ? null : _saveProfile,
      isLoading: _saving,
    );
  }
}
