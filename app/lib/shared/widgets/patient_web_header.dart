import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';

/// doclink.life-style header: logo, language, join menu.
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
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: Row(
        children: [
          Image.asset(
            AppConstants.docLinkLogoAsset,
            width: 40,
            height: 40,
            errorBuilder: (_, __, ___) =>
                const Icon(Icons.local_hospital, color: AppColors.docLinkGreen, size: 36),
          ),
          const SizedBox(width: 8),
          RichText(
            text: const TextSpan(
              style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, height: 1),
              children: [
                TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
                TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
              ],
            ),
          ),
          const Spacer(),
          OutlinedButton.icon(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(AppStrings.chooseLanguage)),
              );
            },
            style: OutlinedButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
              side: const BorderSide(color: AppColors.borderGray),
            ),
            icon: const Icon(Icons.language, size: 16, color: AppColors.docLinkBlue),
            label: const Text('EN', style: TextStyle(fontWeight: FontWeight.w700)),
          ),
          const SizedBox(width: 8),
          PopupMenuButton<String>(
            offset: const Offset(0, 44),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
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
              PopupMenuItem(value: 'signup', child: Text(AppStrings.signup)),
              PopupMenuItem(value: 'signin', child: Text(AppStrings.signIn)),
              PopupMenuItem(value: 'doctor', child: Text(AppStrings.joinAsDoctor)),
            ],
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: AppColors.docLinkBlue,
                borderRadius: BorderRadius.circular(999),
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
                  const Icon(Icons.person_outline, color: AppColors.white, size: 18),
                  const SizedBox(width: 6),
                  Text(
                    AppStrings.joinUs,
                    style: const TextStyle(
                      color: AppColors.white,
                      fontWeight: FontWeight.w700,
                      fontSize: 13,
                    ),
                  ),
                  const SizedBox(width: 4),
                  const Icon(Icons.keyboard_arrow_down, color: AppColors.white, size: 18),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
