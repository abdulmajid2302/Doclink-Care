import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:fluttertoast/fluttertoast.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../shared/widgets/custom_button.dart';
import '../../../../core/utils/patient_auth_guard.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_event.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../../onboarding/presentation/pages/contact_screen.dart';
import '../../../onboarding/presentation/pages/faq_screen.dart';
import '../../../onboarding/presentation/pages/legal_screen.dart';
import '../../../onboarding/data/onboarding_content.dart';
import '../../../records/presentation/pages/health_records_screen.dart';
import '../../data/datasources/profile_remote_datasource.dart';
import '../bloc/profile_bloc.dart';

/// Full patient profile and settings screen.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _cityController = TextEditingController();
  final _genderController = TextEditingController();
  final _bloodController = TextEditingController();
  bool _reminders = true;
  bool _emailNotif = true;
  bool _smsNotif = false;
  bool _marketing = false;

  @override
  void initState() {
    super.initState();
    context.read<ProfileBloc>().add(LoadProfileEvent());
  }

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _cityController.dispose();
    _genderController.dispose();
    _bloodController.dispose();
    super.dispose();
  }

  void _bindProfile(PatientProfileModel profile) {
    _nameController.text = profile.name;
    _phoneController.text = profile.phone ?? '';
    _cityController.text = profile.city ?? '';
    _genderController.text = profile.gender ?? '';
    _bloodController.text = profile.bloodGroup ?? '';
  }

  void _save(PatientProfileModel current) {
    context.read<ProfileBloc>().add(
          SaveProfileEvent(
            current.copyWith(
              name: _nameController.text.trim(),
              phone: _phoneController.text.trim(),
              city: _cityController.text.trim(),
              gender: _genderController.text.trim(),
              bloodGroup: _bloodController.text.trim(),
            ),
          ),
        );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthBloc>().state;
    if (auth is! AuthAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: Text(AppStrings.profile)),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(AppStrings.signInToViewProfile, textAlign: TextAlign.center),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: () => PatientAuthGuard.ensureAuthenticated(context),
                  child: Text(AppStrings.signIn),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.profile)),
      body: BlocConsumer<ProfileBloc, ProfileState>(
        listener: (context, state) {
          if (state is ProfileLoaded) _bindProfile(state.profile);
          if (state is ProfileSaved) {
            Fluttertoast.showToast(msg: AppStrings.profileUpdated);
            _bindProfile(state.profile);
          }
        },
        builder: (context, state) {
          if (state is ProfileError) {
            return Center(
              child: ElevatedButton(
                onPressed: () => context.read<ProfileBloc>().add(LoadProfileEvent()),
                child: Text(AppStrings.retry),
              ),
            );
          }
          if (state is ProfileLoading) {
            return const Center(child: CircularProgressIndicator());
          }

          final profile = state is ProfileLoaded
              ? state.profile
              : state is ProfileSaved
                  ? state.profile
                  : null;
          if (profile == null) {
            return const SizedBox.shrink();
          }

          return ListView(
            padding: const EdgeInsets.all(AppDimensions.lg),
            children: [
              CircleAvatar(radius: 40, child: Text(profile.name.isNotEmpty ? profile.name[0] : 'D')),
              TextButton(onPressed: () {}, child: Text(AppStrings.changePhoto)),
              Text(profile.email, style: Theme.of(context).textTheme.bodyLarge),
              const SizedBox(height: AppDimensions.lg),
              _sectionTitle(AppStrings.personalInformation),
              _field(AppStrings.fullName, _nameController),
              _field(AppStrings.phoneNumber, _phoneController),
              _field(AppStrings.gender, _genderController),
              _field(AppStrings.bloodType, _bloodController),
              _sectionTitle(AppStrings.address),
              _field(AppStrings.city, _cityController),
              _sectionTitle(AppStrings.preferences),
              SwitchListTile(
                title: Text(AppStrings.appointmentReminders),
                value: _reminders,
                onChanged: (v) => setState(() => _reminders = v),
              ),
              SwitchListTile(
                title: Text(AppStrings.emailNotifications),
                value: _emailNotif,
                onChanged: (v) => setState(() => _emailNotif = v),
              ),
              SwitchListTile(
                title: Text(AppStrings.smsNotifications),
                value: _smsNotif,
                onChanged: (v) => setState(() => _smsNotif = v),
              ),
              SwitchListTile(
                title: Text(AppStrings.marketingEmails),
                value: _marketing,
                onChanged: (v) => setState(() => _marketing = v),
              ),
              CustomButton(
                text: AppStrings.saveProfile,
                onPressed: () => _save(profile),
              ),
              const SizedBox(height: AppDimensions.lg),
              _sectionTitle(AppStrings.account),
              ListTile(
                leading: const Icon(Icons.folder_outlined),
                title: Text(AppStrings.healthRecords),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const HealthRecordsScreen()),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.help_outline),
                title: Text(AppStrings.faqs),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const FaqScreen()),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.privacy_tip_outlined),
                title: Text(AppStrings.privacyPolicy),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => LegalScreen(content: LegalContent.privacy),
                  ),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.mail_outline),
                title: Text(AppStrings.contactSupport),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const ContactScreen()),
                ),
              ),
              const SizedBox(height: AppDimensions.md),
              CustomButton(
                text: AppStrings.logout,
                variant: AppConstants.buttonVariantSecondary,
                onPressed: () => context.read<AuthBloc>().add(const SignOutEvent()),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _sectionTitle(String title) {
    return Padding(
      padding: const EdgeInsets.only(top: AppDimensions.md, bottom: AppDimensions.sm),
      child: Text(title, style: Theme.of(context).textTheme.labelLarge?.copyWith(color: AppColors.textSecondary)),
    );
  }

  Widget _field(String label, TextEditingController controller) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppDimensions.sm),
      child: TextField(controller: controller, decoration: InputDecoration(labelText: label)),
    );
  }
}
