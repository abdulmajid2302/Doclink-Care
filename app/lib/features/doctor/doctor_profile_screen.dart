import 'package:flutter/material.dart';
import 'package:lucide_icons/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';

class DoctorProfileScreen extends StatelessWidget {
  const DoctorProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      backgroundColor: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
      appBar: AppBar(
        title: Text('My Profile'.toUpperCase(), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: 1.5)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppDimensions.paddingLg),
        child: Column(
          children: [
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: isDark ? AppColors.cardDark : Colors.white,
                borderRadius: BorderRadius.circular(AppDimensions.radiusCard),
              ),
              child: Column(
                children: [
                  Container(
                    width: 80, height: 80,
                    decoration: BoxDecoration(gradient: AppColors.secondaryGradient, shape: BoxShape.circle),
                    child: const Center(child: Text('AK', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white))),
                  ),
                  const SizedBox(height: 12),
                  Text('Dr. Ahmad Khan', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary)),
                  const SizedBox(height: 4),
                  const Text('Cardiologist', style: TextStyle(fontSize: 13, color: AppColors.secondary)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
