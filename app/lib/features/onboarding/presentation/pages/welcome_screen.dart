import 'package:flutter/material.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/enums/user_role.dart';
import '../../../../core/navigation/app_routes.dart';
import '../../../../core/storage/app_preferences.dart';
import '../../../auth/presentation/pages/login_screen.dart';

/// First launch screen: DocLink logo, brand name, and role selection.
class WelcomeScreen extends StatelessWidget {
  /// Creates [WelcomeScreen].
  const WelcomeScreen({super.key});

  Future<void> _selectRole(BuildContext context, UserRole role) async {
    final prefs = await AppPreferences.create();
    await prefs.setOnboardingSeen();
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
      backgroundColor: AppColors.white,
      body: Stack(
        children: [
          Positioned(
            top: MediaQuery.sizeOf(context).height * 0.22,
            left: 0,
            right: 0,
            child: Center(
              child: Container(
                width: 320,
                height: 320,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: AppColors.docLinkBlue.withValues(alpha: 0.08),
                ),
              ),
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: AppDimensions.xl),
              child: Column(
                children: [
                  const Spacer(flex: 2),
                  _LogoBadge(),
                  const SizedBox(height: AppDimensions.xl),
                  const _DocLinkTitle(),
                  const SizedBox(height: AppDimensions.sm),
                  Text(
                    AppStrings.premiumMedicalAccess,
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                          color: AppColors.textGray,
                          fontWeight: FontWeight.w500,
                        ),
                  ),
                  const Spacer(flex: 2),
                  _RoleChoiceCard(
                    title: AppStrings.asAPatient,
                    subtitle: AppStrings.patientRoleSubtitle,
                    icon: Icons.person_outline,
                    accentColor: AppColors.docLinkBlue,
                    onTap: () => _selectRole(context, UserRole.patient),
                  ),
                  const SizedBox(height: AppDimensions.lg),
                  _RoleChoiceCard(
                    title: AppStrings.asADoctor,
                    subtitle: AppStrings.doctorRoleSubtitle,
                    icon: Icons.medical_services_outlined,
                    accentColor: AppColors.docLinkGreen,
                    onTap: () => _selectRole(context, UserRole.doctor),
                  ),
                  const Spacer(flex: 3),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LogoBadge extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      width: 120,
      height: 120,
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl + 8),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: AppColors.docLinkBlue.withValues(alpha: 0.12),
            blurRadius: 32,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl + 4),
        child: Image.asset(
          AppConstants.docLinkLogoAsset,
          fit: BoxFit.cover,
          errorBuilder: (context, error, stackTrace) => Icon(
            Icons.local_hospital_rounded,
            size: 56,
            color: AppColors.docLinkBlue,
          ),
        ),
      ),
    );
  }
}

class _DocLinkTitle extends StatelessWidget {
  const _DocLinkTitle();

  @override
  Widget build(BuildContext context) {
    return RichText(
      textAlign: TextAlign.center,
      text: TextSpan(
        style: Theme.of(context).textTheme.displayLarge?.copyWith(
              fontSize: 40,
              fontWeight: FontWeight.w800,
              letterSpacing: -1.2,
              color: AppColors.textDark,
            ),
        children: const [
          TextSpan(
            text: 'Doc',
            style: TextStyle(color: AppColors.docLinkGreen),
          ),
          TextSpan(
            text: 'Link',
            style: TextStyle(color: AppColors.docLinkBlue),
          ),
        ],
      ),
    );
  }
}

class _RoleChoiceCard extends StatelessWidget {
  const _RoleChoiceCard({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.accentColor,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final Color accentColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.white,
      borderRadius: BorderRadius.circular(AppDimensions.radiusXl + 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppDimensions.radiusXl + 8),
        child: Ink(
          width: double.infinity,
          padding: const EdgeInsets.all(AppDimensions.xl),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppDimensions.radiusXl + 8),
            border: Border.all(color: AppColors.borderLight, width: 2),
            boxShadow: [
              BoxShadow(
                color: accentColor.withValues(alpha: 0.08),
                blurRadius: 24,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: accentColor.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(AppDimensions.radiusXl),
                ),
                child: Icon(icon, color: accentColor, size: 32),
              ),
              const SizedBox(width: AppDimensions.lg),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: Theme.of(context).textTheme.displaySmall?.copyWith(
                            fontWeight: FontWeight.w800,
                            color: AppColors.textDark,
                          ),
                    ),
                    const SizedBox(height: AppDimensions.xs),
                    Text(
                      subtitle,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
              Icon(Icons.arrow_forward_ios, size: 16, color: accentColor),
            ],
          ),
        ),
      ),
    );
  }
}
