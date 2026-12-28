import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';

class DocLinkLogo extends StatelessWidget {
  final double size;

  const DocLinkLogo({super.key, this.size = 56});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(size * 0.25),
        boxShadow: [
          BoxShadow(
            color: AppColors.primary.withValues(alpha: 0.1),
            blurRadius: 20,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(size * 0.25),
        child: Padding(
          padding: EdgeInsets.all(size * 0.14),
          child: Image.asset(
            'assets/images/favicon.png',
            width: size * 0.72,
            height: size * 0.72,
            fit: BoxFit.contain,
          errorBuilder: (context, error, stackTrace) {
            return Center(
              child: Text(
                'DL',
                style: TextStyle(
                  fontSize: size * 0.35,
                  fontWeight: FontWeight.w900,
                  color: AppColors.primary,
                ),
              ),
            );
          },
          ),
        ),
      ),
    );
  }
}
