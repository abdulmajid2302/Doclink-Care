import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class GradientButton extends StatelessWidget {
  final String text;
  final VoidCallback onPressed;
  final LinearGradient? gradient;
  final bool isLoading;
  final bool isOutlined;
  final double? width;
  final double height;
  final IconData? icon;

  /// Button shape radius (web: `rounded-2xl` -> 13.6, `rounded-xl` -> 10.2,
  /// `rounded-lg` -> 6.8).
  final double borderRadius;

  /// Elevation. Defaults to the web's primary CTA
  /// (`shadow-xl shadow-blue-500/20` = shadow-xl geometry tinted brand blue).
  final List<BoxShadow>? boxShadow;

  /// Uppercase label (web: `uppercase tracking-widest` on most auth CTAs,
  /// none on the forgot-password CTAs).
  final bool uppercase;

  /// Label typography. The web's auth CTAs are `text-xs font-black`
  /// (12px raw -> 10.2 on phone) with `tracking-widest` (0.1em -> 1.02).
  final double fontSize;
  final FontWeight fontWeight;

  /// Letter spacing in logical px (= fontSize x em). `tracking-widest` (0.1em)
  /// -> 1.02 at 10.2px; `tracking-[0.2em]` -> 2.38.
  final double letterSpacing;

  /// Label colour (web: `text-white`).
  final Color? textColor;

  /// Border colour for filled buttons (web doctor CTAs:
  /// `border border-white/10`). Null = no border.
  final Color? borderColor;

  const GradientButton({
    super.key,
    required this.text,
    required this.onPressed,
    this.gradient,
    this.isLoading = false,
    this.isOutlined = false,
    this.width,
    this.height = 48,
    this.icon,
    this.borderRadius = AppDimensions.radiusXxl,
    this.boxShadow,
    this.uppercase = true,
    this.fontSize = 10.2,
    this.fontWeight = FontWeight.w900,
    this.letterSpacing = 1.02,
    this.textColor,
    this.borderColor,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width ?? double.infinity,
      height: height,
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: isOutlined ? null : (gradient ?? AppColors.primaryGradient),
          borderRadius: BorderRadius.circular(borderRadius),
          border: isOutlined
              ? Border.all(color: AppColors.primary, width: 2)
              : (borderColor != null ? Border.all(color: borderColor!) : null),
          boxShadow: isOutlined
              ? null
              : (boxShadow ??
                  // Web: `shadow-xl shadow-blue-500/20` (Tailwind shadow-xl
                  // geometry, tinted `#38b6ff` at 20%)
                  [
                    BoxShadow(
                      color: AppColors.primary.withValues(alpha: 0.2),
                      blurRadius: 25,
                      spreadRadius: -5,
                      offset: const Offset(0, 20),
                    ),
                    BoxShadow(
                      color: AppColors.primary.withValues(alpha: 0.2),
                      blurRadius: 10,
                      spreadRadius: -6,
                      offset: const Offset(0, 8),
                    ),
                  ]),
        ),
        child: ElevatedButton(
          onPressed: isLoading ? null : onPressed,
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.transparent,
            foregroundColor: isOutlined
                ? AppColors.primary
                : (textColor ?? Colors.white),
            shadowColor: Colors.transparent,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(borderRadius),
            ),
            // Web: `px-6` -> 20.4
            padding: const EdgeInsets.symmetric(horizontal: 20.4),
          ),
          child: isLoading
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                  ),
                )
              : Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    if (icon != null) ...[
                      // Web: `h-5 w-5` -> 17, `gap-3` -> 10.2
                      Icon(icon, size: 17),
                      const SizedBox(width: 10.2),
                    ],
                    Text(
                      uppercase ? text.toUpperCase() : text,
                      style: TextStyle(
                        fontSize: fontSize,
                        fontWeight: fontWeight,
                        letterSpacing: letterSpacing,
                        color: isOutlined
                            ? null
                            : (textColor ?? Colors.white),
                      ),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}
