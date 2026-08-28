import 'package:flutter/material.dart';

import '../../core/constants/colors.dart';
import '../../core/constants/strings.dart';

/// Search bar + Near Me / Category filters like doclink.life.
class PatientSearchSection extends StatelessWidget {
  const PatientSearchSection({
    super.key,
    required this.controller,
    required this.onSearch,
    required this.onNearMe,
    required this.onCategory,
  });

  final TextEditingController controller;
  final VoidCallback onSearch;
  final VoidCallback onNearMe;
  final VoidCallback onCategory;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      child: Column(
        children: [
          Container(
            decoration: BoxDecoration(
              color: AppColors.white,
              borderRadius: BorderRadius.circular(999),
              border: Border.all(color: AppColors.borderColor),
              boxShadow: [
                BoxShadow(
                  color: AppColors.slate900.withValues(alpha: 0.06),
                  blurRadius: 20,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Row(
              children: [
                const SizedBox(width: 16),
                const Icon(Icons.search, color: AppColors.docLinkBlue),
                Expanded(
                  child: TextField(
                    controller: controller,
                    decoration: InputDecoration(
                      hintText: AppStrings.searchDoctorsHint,
                      border: InputBorder.none,
                      hintStyle: TextStyle(color: AppColors.textSecondary.withValues(alpha: 0.8)),
                    ),
                    onSubmitted: (_) => onSearch(),
                  ),
                ),
                IconButton(
                  onPressed: onSearch,
                  icon: const Icon(Icons.arrow_forward, color: AppColors.docLinkBlue),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _FilterButton(
                  label: AppStrings.nearMeUpper,
                  icon: Icons.near_me_outlined,
                  onTap: onNearMe,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _FilterButton(
                  label: AppStrings.category,
                  icon: Icons.grid_view_rounded,
                  onTap: onCategory,
                  showChevron: true,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _FilterButton extends StatelessWidget {
  const _FilterButton({
    required this.label,
    required this.icon,
    required this.onTap,
    this.showChevron = false,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;
  final bool showChevron;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.white,
      borderRadius: BorderRadius.circular(999),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: Ink(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            border: Border.all(color: AppColors.borderColor),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 18, color: AppColors.slate900),
              const SizedBox(width: 8),
              Text(
                label,
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 11, letterSpacing: 0.5),
              ),
              if (showChevron) ...[
                const SizedBox(width: 4),
                const Icon(Icons.keyboard_arrow_down, size: 18),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
