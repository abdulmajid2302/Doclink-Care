import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class GlassCard extends StatelessWidget {
  final Widget child;
  final double? width;
  final EdgeInsets? padding;
  final Color? backgroundColor;
  final double borderRadius;

  /// Optional shadow override. Defaults to `AppColors.shadowElevated`
  /// (Tailwind `shadow-lg`). The web auth cards use the custom shadow
  /// `0 20px 50px rgba(0,0,0,0.05)` instead, passed by the auth screens.
  final List<BoxShadow>? boxShadow;

  /// Optional border colour override (web: `border-white/20`, `border-slate-800`).
  final Color? borderColor;

  const GlassCard({
    super.key,
    required this.child,
    this.width,
    this.padding,
    this.backgroundColor,
    this.borderRadius = AppDimensions.radiusXxl,
    this.boxShadow,
    this.borderColor,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      width: width,
      constraints: width == null
          ? const BoxConstraints(maxWidth: AppDimensions.maxAuthCardWidth)
          : null,
      decoration: BoxDecoration(
        color: backgroundColor ??
            (isDark ? AppColors.cardDark : Colors.white.withValues(alpha: 0.92)),
        borderRadius: BorderRadius.circular(borderRadius),
        border: Border.all(
          color: borderColor ??
              (isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight),
        ),
        boxShadow: boxShadow ?? AppColors.shadowElevated,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(borderRadius),
        child: Padding(
          padding: padding ?? EdgeInsets.all(AppDimensions.paddingXxl),
          child: child,
        ),
      ),
    );
  }
}
