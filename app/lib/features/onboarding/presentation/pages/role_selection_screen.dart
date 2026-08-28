import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/enums/user_role.dart';
import '../../../../core/navigation/app_routes.dart';
import '../../../../core/storage/app_preferences.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../shared/widgets/custom_button.dart';
import '../../../auth/presentation/pages/login_screen.dart';

/// Role selection screen for patient vs doctor journeys.
class RoleSelectionScreen extends StatelessWidget {
  /// Creates [RoleSelectionScreen].
  const RoleSelectionScreen({super.key});

  Future<void> _selectRole(BuildContext context, UserRole role) async {
    final prefs = await AppPreferences.create();
    await prefs.setSelectedRole(role);

    if (!context.mounted) {
      return;
    }

    if (role == UserRole.doctor) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppStrings.comingSoon)),
      );
      return;
    }

    Navigator.of(context).pushReplacement(
      AppRoutes.slideRoute(const LoginScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.selectYourRole)),
      body: Padding(
        padding: const EdgeInsets.all(AppDimensions.lg),
        child: Column(
          children: [
            _RoleCard(
              title: AppStrings.continueAsPatient,
              subtitle: AppStrings.patientRoleSubtitle,
              icon: Icons.person_outline,
              color: AppColors.lightBlueHighlight,
              onTap: () => _selectRole(context, UserRole.patient),
            ),
            const SizedBox(height: AppDimensions.lg),
            _RoleCard(
              title: AppStrings.continueAsDoctor,
              subtitle: AppStrings.doctorRoleSubtitle,
              icon: Icons.medical_services_outlined,
              color: AppColors.greenLight,
              onTap: () => _selectRole(context, UserRole.doctor),
            ),
            const Spacer(),
            CustomButton(
              text: AppStrings.skip,
              variant: AppConstants.buttonVariantSecondary,
              onPressed: () => _selectRole(context, UserRole.patient),
            ),
          ],
        ),
      ),
    );
  }
}

class _RoleCard extends StatelessWidget {
  const _RoleCard({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(AppDimensions.lg),
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
          border: Border.all(color: AppColors.borderColor),
        ),
        child: Row(
          children: [
            Icon(icon, color: AppColors.brandBlue, size: 32),
            const SizedBox(width: AppDimensions.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: Theme.of(context).textTheme.displaySmall),
                  Text(subtitle, style: Theme.of(context).textTheme.bodyLarge),
                ],
              ),
            ),
            const Icon(Icons.arrow_forward_ios, size: 16, color: AppColors.textSecondary),
          ],
        ),
      ),
    );
  }
}
