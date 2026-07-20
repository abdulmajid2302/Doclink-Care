import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';
import '../theme/doclink_web_styles.dart';

/// Navbar matching `PatientNavbar.jsx` mobile guest layout.
class PatientWebHeader extends StatelessWidget {
  const PatientWebHeader({
    super.key,
    required this.onSignIn,
    required this.onSignUp,
    required this.onJoinAsDoctor,
  });

  final VoidCallback onSignIn;
  final VoidCallback onSignUp;
  final VoidCallback onJoinAsDoctor;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.white,
        border: Border(bottom: BorderSide(color: DocLinkWebStyles.slate200)),
        boxShadow: [
          BoxShadow(
            color: AppColors.navy.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 0),
      child: SizedBox(
        height: 56,
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: Image.asset(
                AppConstants.docLinkLogoAsset,
                width: 28,
                height: 28,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) =>
                    const Icon(Icons.local_hospital, color: AppColors.docLinkGreen, size: 28),
              ),
            ),
            const SizedBox(width: 8),
            Flexible(
              child: RichText(
                overflow: TextOverflow.ellipsis,
                text: const TextSpan(
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, height: 1),
                  children: [
                    TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
                    TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
                  ],
                ),
              ),
            ),
            const Spacer(),
            OutlinedButton(
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(AppStrings.chooseLanguage)),
                );
              },
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(44, 36),
                padding: const EdgeInsets.symmetric(horizontal: 10),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                side: BorderSide(color: DocLinkWebStyles.slate200),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.language, size: 14, color: AppColors.docLinkBlue),
                  SizedBox(width: 4),
                  Text('EN', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 11)),
                ],
              ),
            ),
            const SizedBox(width: 8),
            PopupMenuButton<String>(
              offset: const Offset(0, 48),
              elevation: 16,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              color: AppColors.white,
              onSelected: (value) {
                switch (value) {
                  case 'signup':
                    onSignUp();
                  case 'signin':
                    onSignIn();
                  case 'doctor':
                    onJoinAsDoctor();
                }
              },
              itemBuilder: (context) => [
                PopupMenuItem(value: 'signin', child: Text(AppStrings.signIn)),
                PopupMenuItem(value: 'signup', child: Text(AppStrings.signup)),
                const PopupMenuDivider(),
                PopupMenuItem(
                  value: 'doctor',
                  child: Text(
                    AppStrings.joinAsDoctor,
                    style: const TextStyle(color: AppColors.docLinkGreen, fontWeight: FontWeight.w700),
                  ),
                ),
              ],
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: AppColors.docLinkBlue,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.docLinkBlue.withValues(alpha: 0.35),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.person_outline, color: AppColors.white, size: 16),
                    const SizedBox(width: 6),
                    Text(
                      AppStrings.joinUs,
                      style: const TextStyle(
                        color: AppColors.white,
                        fontWeight: FontWeight.w800,
                        fontSize: 12,
                      ),
                    ),
                    const Icon(Icons.keyboard_arrow_down, color: AppColors.white, size: 16),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
