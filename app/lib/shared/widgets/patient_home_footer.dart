import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';
import '../../core/network/api_config.dart';

/// Footer links matching doclink.life patient portal section.
class PatientHomeFooter extends StatelessWidget {
  const PatientHomeFooter({
    super.key,
    required this.onFindDoctors,
    required this.onBookSessions,
    required this.onAppointmentHistory,
    required this.onPatientProfile,
    required this.onDoctorPortal,
  });

  final VoidCallback onFindDoctors;
  final VoidCallback onBookSessions;
  final VoidCallback onAppointmentHistory;
  final VoidCallback onPatientProfile;
  final VoidCallback onDoctorPortal;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      color: AppColors.lightBackground,
      padding: const EdgeInsets.fromLTRB(24, 32, 24, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          RichText(
            text: const TextSpan(
              style: TextStyle(fontSize: 32, fontWeight: FontWeight.w800, height: 1.1),
              children: [
                TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
                TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text(
            AppStrings.docLinkTagline,
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(color: AppColors.textGray),
          ),
          const SizedBox(height: 24),
          _SectionTitle(AppStrings.patientPortal),
          _FooterLink(AppStrings.findDoctors, onFindDoctors),
          _FooterLink(AppStrings.bookSessions, onBookSessions),
          _FooterLink(AppStrings.appointmentHistory, onAppointmentHistory),
          _FooterLink(AppStrings.patientProfile, onPatientProfile),
          _FooterLink(AppStrings.doctorPortal, onDoctorPortal),
          const SizedBox(height: 20),
          _SectionTitle(AppStrings.legalSupport),
          _FooterLink(AppStrings.privacyPolicy, () {}, icon: Icons.shield_outlined),
          _FooterLink(AppStrings.termsOfService, () {}, icon: Icons.description_outlined),
          _FooterLink(AppStrings.helpCenter, () {}, icon: Icons.help_outline),
          const SizedBox(height: 20),
          _SectionTitle(AppStrings.contactUs),
          Row(
            children: [
              const Icon(Icons.mail_outline, color: AppColors.docLinkBlue, size: 18),
              const SizedBox(width: 8),
              Text(
                ApiConfig.supportEmail,
                style: const TextStyle(color: AppColors.textGray, fontWeight: FontWeight.w600),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Text(
            AppStrings.copyright,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppColors.textLight),
          ),
        ],
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.title);
  final String title;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Text(
        title,
        style: const TextStyle(
          fontWeight: FontWeight.w800,
          fontSize: 13,
          letterSpacing: 1,
          color: AppColors.navy,
        ),
      ),
    );
  }
}

class _FooterLink extends StatelessWidget {
  const _FooterLink(this.label, this.onTap, {this.icon});

  final String label;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            if (icon != null) ...[
              Icon(icon, size: 18, color: AppColors.docLinkBlue),
              const SizedBox(width: 10),
            ],
            Text(
              label,
              style: const TextStyle(
                color: AppColors.textDark,
                fontWeight: FontWeight.w600,
                fontSize: 15,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
