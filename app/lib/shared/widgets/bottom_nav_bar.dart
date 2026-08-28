import 'dart:ui';

import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';
import '../theme/doclink_web_styles.dart';

/// Glass inset-track bottom bar matching `patient-bottom-tab-bar` in web CSS.
class BottomNavBar extends StatelessWidget {
  const BottomNavBar({
    super.key,
    required this.currentIndex,
    required this.onItemTapped,
  });

  final int currentIndex;
  final ValueChanged<int> onItemTapped;

  static const _items = [
    _TabData(AppStrings.home, Icons.home_outlined, Icons.home_rounded, false),
    _TabData(AppStrings.doctorsTab, Icons.search, Icons.search_rounded, false),
    _TabData(AppStrings.eliteTab, Icons.star_outline, Icons.star_rounded, true),
  ];

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return ClipRect(
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.96),
            border: Border(top: BorderSide(color: DocLinkWebStyles.slate200.withValues(alpha: 0.95))),
            boxShadow: DocLinkWebStyles.tabBarShadow,
          ),
          padding: EdgeInsets.fromLTRB(8, 5, 8, 5 + bottomInset),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 448),
              child: Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(
                  color: DocLinkWebStyles.slate50,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: DocLinkWebStyles.slate200),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0xB3FFFFFF),
                      offset: Offset(0, 1),
                      blurRadius: 0,
                      spreadRadius: 0,
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    for (var i = 0; i < _items.length; i++)
                      Expanded(
                        child: _TabButton(
                          item: _items[i],
                          isActive: currentIndex == i,
                          onTap: () => onItemTapped(i),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _TabData {
  const _TabData(this.label, this.icon, this.activeIcon, this.amberAccent);
  final String label;
  final IconData icon;
  final IconData activeIcon;
  final bool amberAccent;
}

class _TabButton extends StatelessWidget {
  const _TabButton({
    required this.item,
    required this.isActive,
    required this.onTap,
  });

  final _TabData item;
  final bool isActive;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final activeColor = item.amberAccent && isActive ? AppColors.warningAmber : AppColors.docLinkBlue;
    final inactiveColor = DocLinkWebStyles.slate400;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 2),
          decoration: BoxDecoration(
            color: isActive ? Colors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: isActive ? DocLinkWebStyles.slate100 : Colors.transparent,
            ),
            boxShadow: isActive
                ? [
                    BoxShadow(
                      color: AppColors.slate900.withValues(alpha: 0.08),
                      blurRadius: 3,
                      offset: const Offset(0, 1),
                    ),
                    BoxShadow(
                      color: (item.amberAccent ? AppColors.warningAmber : AppColors.docLinkBlue)
                          .withValues(alpha: item.amberAccent ? 0.12 : 0.08),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ]
                : null,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                isActive ? item.activeIcon : item.icon,
                size: 16,
                color: isActive ? activeColor : inactiveColor,
              ),
              const SizedBox(height: 2),
              Text(
                item.label.toUpperCase(),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 8,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1,
                  height: 1,
                  color: isActive ? activeColor : inactiveColor,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
