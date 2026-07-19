import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';

/// Displays reusable authentication success and error dialogs.
class AuthDialogHelper {
  AuthDialogHelper._();

  /// Shows a generic error dialog with an optional [onRetry] action.
  static Future<void> showErrorDialog(
    BuildContext context, {
    required String message,
    VoidCallback? onRetry,
  }) {
    return showDialog<void>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          backgroundColor: AppColors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppConstants.fieldHeight / 4.6),
          ),
          title: Text(
            AppStrings.errorTitle,
            style: Theme.of(dialogContext).textTheme.displaySmall,
          ),
          content: Text(
            message,
            style: Theme.of(dialogContext).textTheme.bodyLarge,
          ),
          actions: [
            if (onRetry != null)
              TextButton(
                onPressed: () {
                  Navigator.of(dialogContext).pop();
                  onRetry();
                },
                child: Text(
                  AppStrings.retry,
                  style: Theme.of(dialogContext).textTheme.bodyLarge?.copyWith(
                        color: AppColors.primaryBlue,
                        fontWeight: FontWeight.w600,
                      ),
                ),
              ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: Text(
                AppStrings.ok,
                style: Theme.of(dialogContext).textTheme.bodyLarge?.copyWith(
                      color: AppColors.primaryBlue,
                      fontWeight: FontWeight.w600,
                    ),
              ),
            ),
          ],
        );
      },
    );
  }

  /// Shows a success dialog with a green checkmark icon.
  static Future<void> showSuccessDialog(
    BuildContext context, {
    required String message,
    VoidCallback? onContinue,
    String? continueLabel,
  }) {
    return showDialog<void>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          backgroundColor: AppColors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppConstants.fieldHeight / 4.6),
          ),
          title: Row(
            children: [
              const Icon(
                Icons.check_circle_rounded,
                color: AppColors.secondaryGreen,
                size: 28,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  AppStrings.successTitle,
                  style: Theme.of(dialogContext).textTheme.displaySmall,
                ),
              ),
            ],
          ),
          content: Text(
            message,
            style: Theme.of(dialogContext).textTheme.bodyLarge,
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(dialogContext).pop();
                onContinue?.call();
              },
              child: Text(
                continueLabel ?? AppStrings.ok,
                style: Theme.of(dialogContext).textTheme.bodyLarge?.copyWith(
                      color: AppColors.primaryBlue,
                      fontWeight: FontWeight.w600,
                    ),
              ),
            ),
          ],
        );
      },
    );
  }
}
