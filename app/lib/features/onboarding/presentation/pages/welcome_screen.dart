import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/navigation/app_routes.dart';
import '../../../../core/storage/app_preferences.dart';
import '../../../../shared/widgets/custom_button.dart';
import '../../data/onboarding_content.dart';
import 'contact_screen.dart';
import 'faq_screen.dart';
import 'legal_screen.dart';
import 'role_selection_screen.dart';

/// Public marketing landing experience from the DocLink reconstruction report.
class WelcomeScreen extends StatefulWidget {
  /// Creates [WelcomeScreen].
  const WelcomeScreen({super.key});

  @override
  State<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<WelcomeScreen> {
  final PageController _reviewController = PageController(viewportFraction: 0.86);

  @override
  void dispose() {
    _reviewController.dispose();
    super.dispose();
  }

  Future<void> _completeOnboarding() async {
    final prefs = await AppPreferences.create();
    await prefs.setOnboardingSeen();
    if (!mounted) {
      return;
    }
    Navigator.of(context).pushReplacement(
      AppRoutes.slideRoute(const RoleSelectionScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _HeroSection(onGetStarted: _completeOnboarding),
              const SizedBox(height: AppDimensions.xl),
              _SectionHeader(title: AppStrings.ourReviews),
              SizedBox(
                height: 160,
                child: PageView.builder(
                  controller: _reviewController,
                  itemCount: ReviewsContent.items.length,
                  itemBuilder: (context, index) {
                    final review = ReviewsContent.items[index];
                    return Padding(
                      padding: const EdgeInsets.only(right: AppDimensions.md),
                      child: _ReviewCard(review: review),
                    );
                  },
                ),
              ),
              const SizedBox(height: AppDimensions.xl),
              _DownloadRoleSection(onContinue: _completeOnboarding),
              const SizedBox(height: AppDimensions.lg),
              _QuickLinks(
                onFaq: () => Navigator.of(context).push(
                  AppRoutes.slideRoute(const FaqScreen()),
                ),
                onContact: () => Navigator.of(context).push(
                  AppRoutes.slideRoute(const ContactScreen()),
                ),
                onPrivacy: () => Navigator.of(context).push(
                  AppRoutes.slideRoute(LegalScreen(content: LegalContent.privacy)),
                ),
              ),
              const SizedBox(height: AppDimensions.xl),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg),
                child: CustomButton(
                  text: AppStrings.getStarted,
                  onPressed: _completeOnboarding,
                ),
              ),
              const SizedBox(height: AppDimensions.lg),
            ],
          ),
        ),
      ),
    );
  }
}

class _HeroSection extends StatelessWidget {
  const _HeroSection({required this.onGetStarted});

  final VoidCallback onGetStarted;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.lg),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [AppColors.brandBlue, AppColors.deepBlue],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AppColors.white.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.medical_services, color: AppColors.white),
              ),
              const SizedBox(width: AppDimensions.sm),
              Text(
                AppStrings.appName,
                style: Theme.of(context).textTheme.displaySmall?.copyWith(
                      color: AppColors.white,
                      fontWeight: FontWeight.bold,
                    ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.lg),
          Text(
            AppStrings.heroHeadline,
            style: Theme.of(context).textTheme.displayLarge?.copyWith(
                  color: AppColors.white,
                ),
          ),
          const SizedBox(height: AppDimensions.sm),
          Text(
            AppStrings.premiumMedicalAccess,
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: AppColors.white.withValues(alpha: 0.85),
                ),
          ),
          const SizedBox(height: AppDimensions.lg),
          CustomButton(text: AppStrings.getStarted, onPressed: onGetStarted),
        ],
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg),
      child: Text(title, style: Theme.of(context).textTheme.displayMedium),
    );
  }
}

class _ReviewCard extends StatelessWidget {
  const _ReviewCard({required this.review});

  final ReviewItem review;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(left: AppDimensions.lg),
      padding: const EdgeInsets.all(AppDimensions.lg),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderGray),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(review.quote, style: Theme.of(context).textTheme.bodyLarge),
          const Spacer(),
          Text(review.name, style: Theme.of(context).textTheme.headlineMedium),
          Text(
            '${review.specialty} • ${review.location}',
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ],
      ),
    );
  }
}

class _DownloadRoleSection extends StatelessWidget {
  const _DownloadRoleSection({required this.onContinue});

  final VoidCallback onContinue;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(AppStrings.downloadApp, style: Theme.of(context).textTheme.displayMedium),
          const SizedBox(height: AppDimensions.md),
          Row(
            children: [
              Expanded(
                child: _RolePanel(
                  title: AppStrings.doctorRoleTitle,
                  subtitle: AppStrings.doctorRoleSubtitle,
                  background: AppColors.doctorPanelLight,
                  textColor: AppColors.textDark,
                  onTap: onContinue,
                ),
              ),
              const SizedBox(width: AppDimensions.md),
              Expanded(
                child: _RolePanel(
                  title: AppStrings.patientRoleTitle,
                  subtitle: AppStrings.patientRoleSubtitle,
                  background: AppColors.patientPanelDark,
                  textColor: AppColors.white,
                  onTap: onContinue,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _RolePanel extends StatelessWidget {
  const _RolePanel({
    required this.title,
    required this.subtitle,
    required this.background,
    required this.textColor,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final Color background;
  final Color textColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
      child: Container(
        height: 140,
        padding: const EdgeInsets.all(AppDimensions.md),
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: Theme.of(context).textTheme.displaySmall?.copyWith(color: textColor),
            ),
            const SizedBox(height: AppDimensions.sm),
            Text(
              subtitle,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: textColor),
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickLinks extends StatelessWidget {
  const _QuickLinks({
    required this.onFaq,
    required this.onContact,
    required this.onPrivacy,
  });

  final VoidCallback onFaq;
  final VoidCallback onContact;
  final VoidCallback onPrivacy;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: AppDimensions.lg),
      child: Wrap(
        spacing: AppDimensions.sm,
        runSpacing: AppDimensions.sm,
        children: [
          ActionChip(label: Text(AppStrings.faqs), onPressed: onFaq),
          ActionChip(label: Text(AppStrings.connect), onPressed: onContact),
          ActionChip(label: Text(AppStrings.privacyPolicy), onPressed: onPrivacy),
        ],
      ),
    );
  }
}
