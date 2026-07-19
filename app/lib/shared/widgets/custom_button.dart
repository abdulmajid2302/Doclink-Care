import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/dimensions.dart';

/// Primary and secondary action button used across the app.
class CustomButton extends StatefulWidget {
  /// Creates a [CustomButton].
  const CustomButton({
    super.key,
    required this.text,
    required this.onPressed,
    this.isLoading = false,
    this.width,
    this.height = AppConstants.buttonHeight,
    this.variant = AppConstants.buttonVariantPrimary,
  });

  /// Button label text.
  final String text;

  /// Callback when the button is pressed.
  final VoidCallback? onPressed;

  /// Whether to show a loading spinner instead of text.
  final bool isLoading;

  /// Optional custom width. Defaults to full width.
  final double? width;

  /// Button height.
  final double height;

  /// Visual style variant: `primary` or `secondary`.
  final String variant;

  @override
  State<CustomButton> createState() => _CustomButtonState();
}

class _CustomButtonState extends State<CustomButton> {
  bool _isPressed = false;

  bool get _isPrimary => widget.variant == AppConstants.buttonVariantPrimary;

  bool get _isEnabled => widget.onPressed != null && !widget.isLoading;

  @override
  Widget build(BuildContext context) {
    final backgroundColor = !_isEnabled
        ? AppColors.disabledGray
        : _isPrimary
            ? AppColors.primaryBlue
            : Colors.transparent;

    final foregroundColor = !_isEnabled
        ? AppColors.white
        : _isPrimary
            ? AppColors.white
            : AppColors.primaryBlue;

    return SizedBox(
      width: widget.width ?? double.infinity,
      height: widget.height,
      child: GestureDetector(
        onTapDown: _isEnabled ? (_) => setState(() => _isPressed = true) : null,
        onTapUp: _isEnabled ? (_) => setState(() => _isPressed = false) : null,
        onTapCancel: _isEnabled ? () => setState(() => _isPressed = false) : null,
        onTap: _isEnabled ? widget.onPressed : null,
        child: AnimatedScale(
          scale: _isPressed ? 0.98 : 1,
          duration: AppConstants.animationFast,
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: backgroundColor,
              borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
              border: _isPrimary
                  ? null
                  : Border.all(
                      color: !_isEnabled ? AppColors.disabledGray : AppColors.primaryBlue,
                      width: 1.5,
                    ),
            ),
            child: Center(
              child: widget.isLoading
                  ? SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: foregroundColor,
                      ),
                    )
                  : Text(
                      widget.text,
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                            fontSize: 14,
                            fontWeight: FontWeight.bold,
                            color: foregroundColor,
                          ),
                    ),
            ),
          ),
        ),
      ),
    );
  }
}
