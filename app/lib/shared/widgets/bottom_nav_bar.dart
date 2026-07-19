import 'package:flutter/material.dart';

import '../../core/constants/app_constants.dart';
import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';

/// Bottom navigation bar for the main patient shell.
class BottomNavBar extends StatelessWidget {
  /// Creates a [BottomNavBar].
  const BottomNavBar({
    super.key,
    required this.currentIndex,
    required this.onItemTapped,
  });

  /// Currently selected tab index.
  final int currentIndex;

  /// Called when a navigation item is tapped.
  final ValueChanged<int> onItemTapped;

  static const List<_NavItemData> _items = [
    _NavItemData(AppStrings.home, Icons.home_outlined, Icons.home_rounded),
    _NavItemData(AppStrings.doctors, Icons.medical_services_outlined, Icons.medical_services_rounded),
    _NavItemData(AppStrings.appointments, Icons.calendar_month_outlined, Icons.calendar_month_rounded),
    _NavItemData(AppStrings.profile, Icons.person_outline, Icons.person_rounded),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      height: AppConstants.bottomNavHeight,
      decoration: const BoxDecoration(
        color: AppColors.white,
        border: Border(
          top: BorderSide(color: AppColors.borderGray),
        ),
      ),
      child: Row(
        children: List.generate(_items.length, (index) {
          final item = _items[index];
          final isActive = currentIndex == index;

          return Expanded(
            child: InkWell(
              onTap: () => onItemTapped(index),
              child: AnimatedContainer(
                duration: AppConstants.tabTransition,
                curve: Curves.easeOut,
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    AnimatedSwitcher(
                      duration: AppConstants.tabTransition,
                      child: Icon(
                        isActive ? item.activeIcon : item.icon,
                        key: ValueKey<bool>(isActive),
                        size: 24,
                        color: isActive ? AppColors.primaryBlue : AppColors.textLight,
                      ),
                    ),
                    const SizedBox(height: 4),
                    AnimatedDefaultTextStyle(
                      duration: AppConstants.tabTransition,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: isActive ? FontWeight.w600 : FontWeight.w400,
                        color: isActive ? AppColors.primaryBlue : AppColors.textLight,
                      ),
                      child: Text(item.label),
                    ),
                  ],
                ),
              ),
            ),
          );
        }),
      ),
    );
  }
}

class _NavItemData {
  const _NavItemData(this.label, this.icon, this.activeIcon);

  final String label;
  final IconData icon;
  final IconData activeIcon;
}
