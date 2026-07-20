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
            width: 36,
            height: 36,
            errorBuilder: (_, __, ___) =>
                const Icon(Icons.local_hospital, color: AppColors.docLinkGreen, size: 32),
          ),
          const SizedBox(width: 6),
          Flexible(
            child: RichText(
              overflow: TextOverflow.ellipsis,
              text: const TextSpan(
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, height: 1),
                children: [
                  TextSpan(text: 'Doc', style: TextStyle(color: AppColors.docLinkGreen)),
                  TextSpan(text: 'Link', style: TextStyle(color: AppColors.docLinkBlue)),
                ],
              ),
            ),
          ),
          const SizedBox(width: 4),
          OutlinedButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(AppStrings.chooseLanguage)),
              );
            },
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(44, 36),
              padding: const EdgeInsets.symmetric(horizontal: 8),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
              side: const BorderSide(color: AppColors.borderGray),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.language, size: 14, color: AppColors.docLinkBlue),
                SizedBox(width: 4),
                Text('EN', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
              ],
            ),
          ),
          const SizedBox(width: 6),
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
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: AppColors.docLinkBlue,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.person_outline, color: AppColors.white, size: 16),
                  SizedBox(width: 4),
                  Text(
                    AppStrings.joinUs,
                    style: TextStyle(color: AppColors.white, fontWeight: FontWeight.w700, fontSize: 12),
                  ),
                  Icon(Icons.keyboard_arrow_down, color: AppColors.white, size: 16),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
