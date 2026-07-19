import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/dimensions.dart';

/// Styled text field used across authentication and profile forms.
class CustomTextField extends StatefulWidget {
  /// Creates a [CustomTextField].
  const CustomTextField({
    super.key,
    required this.controller,
    required this.label,
    required this.hint,
    this.icon,
    this.obscureText = false,
    this.validator,
    this.keyboardType = TextInputType.text,
    this.onChanged,
    this.enabled = true,
    this.inputFormatters,
  });

  /// Controls the text being edited.
  final TextEditingController controller;

  /// Field label displayed above the input.
  final String label;

  /// Placeholder hint text.
  final String hint;

  /// Optional leading icon.
  final IconData? icon;

  /// Whether the text should be obscured.
  final bool obscureText;

  /// Optional validation callback.
  final String? Function(String?)? validator;

  /// Keyboard type for the input.
  final TextInputType keyboardType;

  /// Called when the text changes.
  final ValueChanged<String>? onChanged;

  /// Whether the field accepts input.
  final bool enabled;

  /// Optional input formatters.
  final List<TextInputFormatter>? inputFormatters;

  @override
  State<CustomTextField> createState() => _CustomTextFieldState();
}

class _CustomTextFieldState extends State<CustomTextField> {
  late bool _obscureText;
  final FocusNode _focusNode = FocusNode();
  bool _isFocused = false;

  @override
  void initState() {
    super.initState();
    _obscureText = widget.obscureText;
    _focusNode.addListener(_handleFocusChange);
  }

  @override
  void didUpdateWidget(covariant CustomTextField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.obscureText != widget.obscureText && !widget.obscureText) {
      _obscureText = false;
    }
  }

  @override
  void dispose() {
    _focusNode
      ..removeListener(_handleFocusChange)
      ..dispose();
    super.dispose();
  }

  void _handleFocusChange() {
    setState(() => _isFocused = _focusNode.hasFocus);
  }

  @override
  Widget build(BuildContext context) {
    return FormField<String>(
      initialValue: widget.controller.text,
      validator: widget.validator,
      autovalidateMode: AutovalidateMode.onUserInteraction,
      builder: (fieldState) {
        final hasError = fieldState.hasError;
        final borderColor = hasError
            ? AppColors.errorRed
            : _isFocused
                ? AppColors.primaryBlue
                : AppColors.borderGray;

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.label,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textDark,
                  ),
            ),
            const SizedBox(height: AppDimensions.sm),
            Container(
              height: AppConstants.fieldHeight,
              decoration: BoxDecoration(
                color: AppColors.white,
                borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
                border: Border.all(
                  color: borderColor,
                  width: _isFocused || hasError ? 2 : 1,
                ),
              ),
              child: TextFormField(
                controller: widget.controller,
                focusNode: _focusNode,
                enabled: widget.enabled,
                obscureText: _obscureText,
                keyboardType: widget.keyboardType,
                inputFormatters: widget.inputFormatters,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      color: AppColors.textDark,
                    ),
                onChanged: (value) {
                  fieldState.didChange(value);
                  widget.onChanged?.call(value);
                },
                decoration: InputDecoration(
                  hintText: widget.hint,
                  hintStyle: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        color: AppColors.textLight,
                      ),
                  prefixIcon: widget.icon == null
                      ? null
                      : Icon(
                          widget.icon,
                          color: hasError
                              ? AppColors.errorRed
                              : _isFocused
                                  ? AppColors.primaryBlue
                                  : AppColors.textGray,
                          size: 20,
                        ),
                  suffixIcon: widget.obscureText
                      ? IconButton(
                          onPressed: widget.enabled
                              ? () => setState(() => _obscureText = !_obscureText)
                              : null,
                          icon: Icon(
                            _obscureText
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined,
                            color: AppColors.textGray,
                            size: 20,
                          ),
                        )
                      : null,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: AppDimensions.lg,
                    vertical: AppDimensions.md,
                  ),
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  errorBorder: InputBorder.none,
                  focusedErrorBorder: InputBorder.none,
                ),
              ),
            ),
            if (hasError) ...[
              const SizedBox(height: AppDimensions.xs),
              Text(
                fieldState.errorText ?? '',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: AppColors.errorRed,
                    ),
              ),
            ],
          ],
        );
      },
    );
  }
}
