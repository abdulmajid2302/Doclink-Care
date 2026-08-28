import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/network/api_config.dart';

/// Support and contact screen from the Connect section.
class ContactScreen extends StatelessWidget {
  /// Creates [ContactScreen].
  const ContactScreen({super.key});

  Future<void> _launch(Uri uri) async {
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.connect)),
      body: Padding(
        padding: const EdgeInsets.all(AppDimensions.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(AppStrings.contactSupport, style: Theme.of(context).textTheme.displayMedium),
            const SizedBox(height: AppDimensions.sm),
            Text(AppStrings.contactSubtitle, style: Theme.of(context).textTheme.bodyLarge),
            const SizedBox(height: AppDimensions.xl),
            _ContactRow(
              icon: Icons.mail_outline,
              label: ApiConfig.supportEmail,
              onTap: () => _launch(Uri(scheme: 'mailto', path: ApiConfig.supportEmail)),
            ),
            _ContactRow(
              icon: Icons.phone_outlined,
              label: ApiConfig.supportPhone,
              onTap: () => _launch(Uri(scheme: 'tel', path: ApiConfig.supportPhone)),
            ),
            _ContactRow(
              icon: Icons.location_on_outlined,
              label: ApiConfig.companyAddress,
              onTap: () {},
            ),
            const SizedBox(height: AppDimensions.xl),
            Container(
              height: 160,
              width: double.infinity,
              decoration: BoxDecoration(
                color: AppColors.lightBlueHighlight,
                borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
                border: Border.all(color: AppColors.borderColor),
              ),
              alignment: Alignment.center,
              child: Text(AppStrings.comingSoon, style: Theme.of(context).textTheme.bodyLarge),
            ),
          ],
        ),
      ),
    );
  }
}

class _ContactRow extends StatelessWidget {
  const _ContactRow({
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
      contentPadding: EdgeInsets.zero,
      leading: CircleAvatar(
        backgroundColor: AppColors.lightBlueHighlight,
        child: Icon(icon, color: AppColors.brandBlue),
      ),
      title: Text(label, style: Theme.of(context).textTheme.headlineMedium),
      trailing: const Icon(Icons.chevron_right),
      onTap: onTap,
    );
  }
}
