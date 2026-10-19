import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class CustomTextField extends StatelessWidget {
  final String label;
  final String? hint;
  final IconData? prefixIcon;
  final Widget? suffixIcon;
  final bool obscureText;
  final TextEditingController? controller;
  final String? Function(String?)? validator;
  final TextInputType? keyboardType;
  final int maxLines;
  final bool enabled;
  final VoidCallback? onTap;
  final ValueChanged<String>? onChanged;

  /// Full override of the label style (web: `text-sm font-semibold` on the
  /// login pages, `text-xs font-bold uppercase tracking-wider` on signup,
  /// `text-[10/11px] font-black uppercase tracking-widest` on assistant/admin).
  final TextStyle? labelTextStyle;

  /// Whether the label is rendered uppercase (web signup / assistant / admin).
  final bool uppercase;

  /// Input border radius (web: `rounded-2xl` -> 13.6, `rounded-xl` -> 10.2,
  /// `rounded-lg` -> 6.8).
  final double radius;

  /// Input fill colour (web: `bg-gray-50/50`, `bg-slate-950/60` ...).
  final Color? fillColor;

  /// Input text style override (web: `font-medium`, `font-bold` ...).
  final TextStyle? inputStyle;

  /// Input content padding (web: `pl-12 pr-4 py-4` -> l40.8/v13.6).
  final EdgeInsetsGeometry? contentPadding;

  /// Prefix icon size (web: `h-5 w-5` -> 17, `h-4 w-4` -> 13.6).
  final double iconSize;

  /// Border colour (web: `border-gray-100`, `border-slate-800` ...).
  final Color? borderColor;

  /// Focus border colour (web: `focus:border-blue-500` -> #38b6ff/#3b82f6).
  final Color? focusColor;

  const CustomTextField({
    super.key,
    required this.label,
    this.hint,
    this.prefixIcon,
    this.suffixIcon,
    this.obscureText = false,
    this.controller,
    this.validator,
    this.keyboardType,
    this.maxLines = 1,
    this.enabled = true,
    this.onTap,
    this.onChanged,
    this.labelTextStyle,
    this.uppercase = false,
    this.radius = AppDimensions.radiusXxl,
    this.fillColor,
    this.inputStyle,
    this.contentPadding,
    this.iconSize = 17,
    this.borderColor,
    this.focusColor,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    // Web: `border-gray-100 dark:border-slate-700`
    final border =
        borderColor ?? (isDark ? AppColors.slate700 : AppColors.slate100);
    final borderRadius = BorderRadius.circular(radius);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          uppercase ? label.toUpperCase() : label,
          style: labelTextStyle ??
              TextStyle(
                // Web (login): `text-sm font-semibold text-gray-700`
                fontSize: 11.9,
                fontWeight: FontWeight.w600,
                color: isDark ? AppColors.slate300 : AppColors.slate700,
              ),
        ),
        const SizedBox(height: 6.8),
        TextFormField(
          controller: controller,
          obscureText: obscureText,
          validator: validator,
          keyboardType: keyboardType,
          maxLines: maxLines,
          enabled: enabled,
          onTap: onTap,
          onChanged: onChanged,
          style: inputStyle ??
              TextStyle(
                // Web input: inherits `text-base` (13.6 on phone), `text-gray-700`
                fontSize: 13.6,
                fontWeight: FontWeight.w400,
                color: isDark ? AppColors.slate100 : AppColors.slate900,
              ),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: TextStyle(
              color: isDark ? AppColors.slate600 : AppColors.textMuted,
              fontWeight: FontWeight.w400,
            ),
            prefixIcon: prefixIcon != null
                ? Icon(prefixIcon,
                    size: iconSize,
                    color: isDark ? AppColors.slate500 : AppColors.textMuted)
                : null,
            suffixIcon: suffixIcon,
            filled: true,
            // Web: `bg-gray-50/50 dark:bg-slate-800/50`
            fillColor: fillColor ??
                (isDark
                    ? AppColors.slate800.withValues(alpha: 0.5)
                    : AppColors.slate50.withValues(alpha: 0.5)),
            border: OutlineInputBorder(
              borderRadius: borderRadius,
              borderSide: BorderSide(color: border),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: borderRadius,
              borderSide: BorderSide(color: border),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: borderRadius,
              borderSide: BorderSide(
                  color: focusColor ?? AppColors.info, width: 1.6),
            ),
            errorBorder: OutlineInputBorder(
              borderRadius: borderRadius,
              borderSide: const BorderSide(color: AppColors.error),
            ),
            focusedErrorBorder: OutlineInputBorder(
              borderRadius: borderRadius,
              borderSide: const BorderSide(color: AppColors.error, width: 1.6),
            ),
            // Web: `py-4` (13.6) vertical, icon gutter handled by prefixIcon
            contentPadding: contentPadding ??
                const EdgeInsets.symmetric(horizontal: 13.6, vertical: 13.6),
          ),
        ),
      ],
    );
  }
}
