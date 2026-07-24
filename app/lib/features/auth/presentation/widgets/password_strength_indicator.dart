import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/phone_formatter.dart';

/// Password strength indicator shown on the sign-up screen.
class PasswordStrengthIndicator extends StatelessWidget {
  /// Creates a [PasswordStrengthIndicator].
  const PasswordStrengthIndicator({
    super.key,
    required this.strength,
  });

  /// Current password strength level.
  final PasswordStrength strength;

  Color get _color {
    switch (strength) {
      case PasswordStrength.weak:
        return AppColors.errorRed;
      case PasswordStrength.medium:
        return AppColors.warningAmber;
      case PasswordStrength.strong:
        return AppColors.successGreen;
    }
  }

  String get _label {
    switch (strength) {
      case PasswordStrength.weak:
        return AppStrings.passwordStrengthWeak;
      case PasswordStrength.medium:
        return AppStrings.passwordStrengthMedium;
      case PasswordStrength.strong:
        return AppStrings.passwordStrengthStrong;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: List.generate(3, (index) {
            final activeIndex = switch (strength) {
              PasswordStrength.weak => 0,
              PasswordStrength.medium => 1,
              PasswordStrength.strong => 2,
            };

            return Expanded(
              child: Container(
                height: 4,
                margin: EdgeInsets.only(right: index == 2 ? 0 : AppDimensions.xs),
                decoration: BoxDecoration(
                  color: index <= activeIndex ? _color : AppColors.borderColor,
                  borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
                ),
              ),
            );
          }),
        ),
        const SizedBox(height: AppDimensions.xs),
        Text(
          _label,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: _color,
                fontWeight: FontWeight.w600,
              ),
        ),
      ],
    );
  }
}
