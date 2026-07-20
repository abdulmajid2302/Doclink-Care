import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';
import '../../core/network/api_config.dart';
import '../theme/doclink_web_styles.dart';

/// Footer matching `Footer.jsx` patient/guest layout.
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

  static const _socialLinks = [
    _SocialLink(
      icon: Icons.link,
      url: 'https://www.linkedin.com/in/doclink-health-care-platform-64b166407',
      label: 'LinkedIn',
    ),
    _SocialLink(
      icon: Icons.camera_alt_outlined,
      url: 'https://www.instagram.com/doclink.life',
      label: 'Instagram',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final year = DateTime.now().year;

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: AppColors.white,
        border: Border(top: BorderSide(color: DocLinkWebStyles.slate200)),
      ),
      padding: const EdgeInsets.fromLTRB(16, 48, 16, 32),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          RichText(
            text: const TextSpan(
              style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, height: 1),
              children: [
                TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
                TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Text(
            AppStrings.docLinkTagline,
            style: const TextStyle(
              color: DocLinkWebStyles.slate500,
              fontSize: 14,
              height: 1.6,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 20),
          Wrap(
            spacing: 12,
            children: [
              for (final link in _socialLinks)
                _SocialButton(link: link),
            ],
          ),
          const SizedBox(height: 32),
          _FooterColumn(
            title: AppStrings.quickLinksTitle,
            links: [
              (AppStrings.findDoctors, onFindDoctors),
              (AppStrings.bookSessions, onBookSessions),
              (AppStrings.appointmentHistory, onAppointmentHistory),
              (AppStrings.patientProfile, onPatientProfile),
              (AppStrings.doctorPortal, onDoctorPortal),
            ],
          ),
          const SizedBox(height: 28),
          _FooterColumn(
            title: AppStrings.legalSupport,
            links: [
              (AppStrings.privacyPolicy, () {}),
              (AppStrings.termsOfService, () {}),
              (AppStrings.helpCenter, () {}),
            ],
            icons: const [
              Icons.shield_outlined,
              Icons.description_outlined,
              Icons.help_outline,
            ],
          ),
          const SizedBox(height: 28),
          Text(
            AppStrings.contactUs,
            style: const TextStyle(
              fontWeight: FontWeight.w800,
              fontSize: 13,
              letterSpacing: 1.2,
              color: DocLinkWebStyles.slate900,
            ),
          ),
          const SizedBox(height: 16),
          InkWell(
            onTap: () => launchUrl(Uri.parse('mailto:${ApiConfig.supportEmail}')),
            borderRadius: BorderRadius.circular(8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.mail_outline, color: AppColors.docLinkBlue, size: 18),
                const SizedBox(width: 10),
                Text(
                  ApiConfig.supportEmail,
                  style: const TextStyle(
                    color: DocLinkWebStyles.slate500,
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 32),
          Divider(color: DocLinkWebStyles.slate200),
          const SizedBox(height: 24),
          Text(
            AppStrings.copyright.replaceAll('2026', '$year'),
            style: const TextStyle(color: DocLinkWebStyles.slate500, fontSize: 12),
          ),
        ],
      ),
    );
  }
}

class _FooterColumn extends StatelessWidget {
  const _FooterColumn({
    required this.title,
    required this.links,
    this.icons,
  });

  final String title;
  final List<(String, VoidCallback)> links;
  final List<IconData>? icons;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(
            fontWeight: FontWeight.w800,
            fontSize: 13,
            letterSpacing: 1.2,
            color: DocLinkWebStyles.slate900,
          ),
        ),
        const SizedBox(height: 16),
        for (var i = 0; i < links.length; i++)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: InkWell(
              onTap: links[i].$2,
              borderRadius: BorderRadius.circular(8),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (icons != null && i < icons!.length) ...[
                    Icon(icons![i], size: 18, color: AppColors.docLinkBlue),
                    const SizedBox(width: 10),
                  ],
                  Text(
                    links[i].$1,
                    style: const TextStyle(
                      color: DocLinkWebStyles.slate500,
                      fontWeight: FontWeight.w600,
                      fontSize: 14,
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

class _SocialLink {
  const _SocialLink({required this.icon, required this.url, required this.label});
  final IconData icon;
  final String url;
  final String label;
}

class _SocialButton extends StatelessWidget {
  const _SocialButton({required this.link});
  final _SocialLink link;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: DocLinkWebStyles.slate100,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: () => launchUrl(Uri.parse(link.url), mode: LaunchMode.externalApplication),
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Icon(link.icon, size: 18, color: DocLinkWebStyles.slate500),
        ),
      ),
    );
  }
}
