import 'package:flutter/material.dart';
import '../constants/app_colors.dart';
import '../constants/app_dimensions.dart';

class GlassCard extends StatelessWidget {
  final Widget child;
  final double? width;
  final double? padding;
  final Color? backgroundColor;
  final double borderRadius;

  const GlassCard({
    super.key,
    required this.child,
    this.width,
    this.padding,
    this.backgroundColor,
    this.borderRadius = AppDimensions.radiusXxl,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      constraints: width == null
          ? const BoxConstraints(maxWidth: AppDimensions.maxAuthCardWidth)
          : null,
      decoration: BoxDecoration(
        color: backgroundColor ?? Colors.white.withValues(alpha: 0.9),
        borderRadius: BorderRadius.circular(borderRadius),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 20,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(borderRadius),
        child: Padding(
          padding: EdgeInsets.all(padding ?? AppDimensions.paddingXxl),
          child: child,
        ),
      ),
    );
  }
}
