import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_event.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../../onboarding/data/onboarding_content.dart';
import '../../../onboarding/presentation/pages/contact_screen.dart';
import '../../../onboarding/presentation/pages/faq_screen.dart';
import '../../../onboarding/presentation/pages/legal_screen.dart';
import '../../../records/presentation/pages/health_records_screen.dart';
import '../../../../shared/widgets/custom_button.dart';

/// Profile tab with account details, support links, and logout.
class ProfileScreen extends StatelessWidget {
  /// Creates a [ProfileScreen].
  const ProfileScreen({super.key});

  void _openLegal(BuildContext context, LegalPageContent content) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => LegalScreen(content: content),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authState = context.watch<AuthBloc>().state;
    final userName = authState is AuthAuthenticated
        ? authState.user.fullName
        : AppStrings.appName;
    final userEmail =
        authState is AuthAuthenticated ? authState.user.email : '';

    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.profile)),
      body: ListView(
        padding: const EdgeInsets.all(AppDimensions.lg),
        children: [
          CircleAvatar(
            radius: 36,
            backgroundColor: AppColors.brandBlue.withValues(alpha: 0.12),
            child: Text(
              userName.isNotEmpty ? userName[0].toUpperCase() : 'D',
              style: Theme.of(context).textTheme.displaySmall?.copyWith(
                    color: AppColors.brandBlue,
                  ),
            ),
          ),
          const SizedBox(height: AppDimensions.lg),
          Text(userName, style: Theme.of(context).textTheme.displaySmall),
          if (userEmail.isNotEmpty) ...[
            const SizedBox(height: AppDimensions.xs),
            Text(userEmail, style: Theme.of(context).textTheme.bodyLarge),
          ],
          const SizedBox(height: AppDimensions.xl),
          _ProfileSection(
            title: AppStrings.healthRecords,
            children: [
              _ProfileTile(
                icon: Icons.folder_outlined,
                label: AppStrings.viewRecords,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const HealthRecordsScreen(),
                  ),
                ),
              ),
            ],
          ),
          _ProfileSection(
            title: AppStrings.helpCenter,
            children: [
              _ProfileTile(
                icon: Icons.help_outline,
                label: AppStrings.faqs,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const FaqScreen()),
                ),
              ),
              _ProfileTile(
                icon: Icons.mail_outline,
                label: AppStrings.contactSupport,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const ContactScreen(),
                  ),
                ),
              ),
            ],
          ),
          _ProfileSection(
            title: AppStrings.legal,
            children: [
              _ProfileTile(
                icon: Icons.privacy_tip_outlined,
                label: AppStrings.privacyPolicy,
                onTap: () => _openLegal(context, LegalContent.privacy),
              ),
              _ProfileTile(
                icon: Icons.description_outlined,
                label: AppStrings.termsOfService,
                onTap: () => _openLegal(context, LegalContent.terms),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.xl),
          CustomButton(
            text: AppStrings.logout,
            variant: AppConstants.buttonVariantSecondary,
            onPressed: () =>
                context.read<AuthBloc>().add(const SignOutEvent()),
          ),
        ],
      ),
    );
  }
}

class _ProfileSection extends StatelessWidget {
  const _ProfileSection({required this.title, required this.children});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(
            bottom: AppDimensions.sm,
            top: AppDimensions.sm,
          ),
          child: Text(
            title,
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: AppColors.textSecondary,
                ),
          ),
        ),
        Card(
          clipBehavior: Clip.antiAlias,
          child: Column(children: children),
        ),
        const SizedBox(height: AppDimensions.md),
      ],
    );
  }
}

class _ProfileTile extends StatelessWidget {
  const _ProfileTile({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon, color: AppColors.brandBlue),
      title: Text(label),
      trailing: const Icon(Icons.chevron_right, color: AppColors.textSecondary),
      onTap: onTap,
    );
  }
}
