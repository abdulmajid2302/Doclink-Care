import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/utils/doctor_search.dart';
import '../../../core/l10n/app_lang.dart';

/// The search bar and the two filter pills under the patient navbar.
///
/// Mirrors the phone layout of the "Premium Discovery Hub" in
/// `PatientDashboard.jsx`: one search field ("Search doctors..."), then a
/// two-column row with "Near Me" and "Category". Sizes are the web's Tailwind
/// values at 1rem = 13.6px; `text-[9px]` is literal.
class PatientSearchHeader extends StatelessWidget {
  const PatientSearchHeader({
    super.key,
    required this.controller,
    required this.selectedSpecialty,
    required this.showNearbyOnly,
    required this.isLocating,
    required this.onNearMeTap,
    required this.onSpecialtySelected,
    this.onSearchTap,
    this.onSearchChanged,
    this.onSearchSubmitted,
  });

  final TextEditingController controller;

  /// A [SpecialtyDescriptor.key], or `all`.
  final String selectedSpecialty;
  final bool showNearbyOnly;
  final bool isLocating;
  final VoidCallback onNearMeTap;
  final ValueChanged<String> onSpecialtySelected;
  final VoidCallback? onSearchTap;
  final ValueChanged<String>? onSearchChanged;
  final ValueChanged<String>? onSearchSubmitted;

  String get _categoryLabel {
    if (selectedSpecialty == 'all') return 'Category';
    for (final d in kSpecialtyDescriptors) {
      if (d.key == selectedSpecialty) return d.easyName;
    }
    return selectedSpecialty;
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final categoryActive = selectedSpecialty != 'all';

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // SEARCH BAR — `rounded-xl border border-slate-200 p-1 shadow-md`
        Container(
          padding: const EdgeInsets.all(3.4),
          decoration: BoxDecoration(
            color: isDark ? AppColors.slate900 : Colors.white,
            borderRadius: BorderRadius.circular(10.2),
            border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate200),
            boxShadow: isDark ? null : AppColors.shadowMedium,
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10.2), // px-3
            child: Row(
              children: [
                const Icon(LucideIcons.search, size: 13.6, color: AppColors.primary),
                Expanded(
                  child: TextField(
                    controller: controller,
                    onTap: onSearchTap,
                    onChanged: onSearchChanged,
                    onSubmitted: onSearchSubmitted,
                    textInputAction: TextInputAction.search,
                    cursorColor: AppColors.primary,
                    // `text-sm font-medium text-slate-700`
                    style: TextStyle(
                      fontSize: 11.9,
                      fontWeight: FontWeight.w500,
                      color: isDark ? AppColors.slate200 : AppColors.slate700,
                    ),
                    decoration: InputDecoration(
                      isDense: true,
                      filled: false,
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: InputBorder.none,
                      // `py-1.5 pl-3 pr-1`
                      contentPadding: EdgeInsets.fromLTRB(10.2, 6.5, 3.4, 6.5),
                      hintText: 'Search doctors...'.tr,
                      hintStyle: TextStyle(
                        fontSize: 11.9,
                        fontWeight: FontWeight.w500,
                        color: AppColors.slate300,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 8.5), // gap-2.5

        // FILTER ROW — `grid grid-cols-2 gap-2 px-0.5`
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 1.7),
          child: Row(
            children: [
              Expanded(
                child: _FilterPill(
                  icon: LucideIcons.navigation,
                  label: showNearbyOnly ? 'Nearby Mode' : 'Near Me',
                  // active: `bg-[#38b6ff] text-white border-[#38b6ff]`
                  background: showNearbyOnly ? AppColors.primary : null,
                  heavy: true,
                  busy: isLocating,
                  onTap: onNearMeTap,
                ),
              ),
              const SizedBox(width: 6.8),
              Expanded(
                child: Builder(
                  builder: (pillContext) => _FilterPill(
                    icon: LucideIcons.layoutGrid,
                    label: _categoryLabel,
                    // active: `bg-slate-900 text-white border-slate-900 font-black`
                    background: categoryActive ? AppColors.slate900 : null,
                    heavy: categoryActive,
                    trailingChevron: true,
                    onTap: () => _openSpecialtyPanel(pillContext),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  /// The web drops a panel just under the filter row ("Select Specialty").
  Future<void> _openSpecialtyPanel(BuildContext pillContext) async {
    final box = pillContext.findRenderObject() as RenderBox?;
    final overlay = Overlay.of(pillContext).context.findRenderObject() as RenderBox?;
    double top = 120;
    if (box != null && overlay != null) {
      top = box.localToGlobal(Offset(0, box.size.height), ancestor: overlay).dy + 3.4;
    }

    final picked = await showGeneralDialog<String>(
      context: pillContext,
      barrierDismissible: true,
      barrierLabel: 'Close specialty list',
      barrierColor: Colors.transparent,
      transitionDuration: const Duration(milliseconds: 200),
      pageBuilder: (context, _, _) {
        final isDark = Theme.of(context).brightness == Brightness.dark;
        return Align(
          alignment: Alignment.topCenter,
          child: Padding(
            // `left-1 right-1 mt-1`
            padding: EdgeInsets.fromLTRB(3.4, top, 3.4, 16),
            child: Material(
              color: isDark ? AppColors.slate900 : Colors.white,
              elevation: 0,
              // `rounded-[2rem] shadow-2xl border border-slate-100 py-4`
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(27.2),
                side: BorderSide(color: isDark ? AppColors.slate800 : AppColors.slate100),
              ),
              clipBehavior: Clip.antiAlias,
              child: DecoratedBox(
                decoration: BoxDecoration(boxShadow: AppColors.shadowModal),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 13.6),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // `px-7 py-2 border-b mb-2`
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 23.8, vertical: 6.8),
                        margin: const EdgeInsets.only(bottom: 6.8),
                        decoration: BoxDecoration(
                          border: Border(
                            bottom: BorderSide(
                              color: isDark ? AppColors.slate800 : AppColors.slate50,
                            ),
                          ),
                        ),
                        child: Text(
                          'SELECT SPECIALTY'.tr,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.0,
                            color: AppColors.slate300,
                          ),
                        ),
                      ),
                      // `max-h-[300px] overflow-y-auto px-2`
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxHeight: 300),
                        child: ListView(
                          shrinkWrap: true,
                          padding: const EdgeInsets.symmetric(horizontal: 6.8),
                          children: [
                            for (final d in kSpecialtyDescriptors)
                              _SpecialtyRow(
                                label: d.key == 'all' ? 'Show All Doctors' : d.easyName,
                                selected: d.key == selectedSpecialty,
                                isDark: isDark,
                                onTap: () => Navigator.of(context).pop(d.key),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
      transitionBuilder: (context, animation, _, child) {
        final curved = CurvedAnimation(parent: animation, curve: Curves.easeOut);
        return FadeTransition(
          opacity: curved,
          child: SlideTransition(
            position: Tween(begin: const Offset(0, -0.02), end: Offset.zero).animate(curved),
            child: child,
          ),
        );
      },
    );
    if (picked != null) onSpecialtySelected(picked);
  }
}

/// `px-3 py-2 rounded-full border`, label `text-[9px] uppercase tracking-wide`.
class _FilterPill extends StatelessWidget {
  const _FilterPill({
    required this.icon,
    required this.label,
    required this.onTap,
    this.background,
    this.heavy = false,
    this.trailingChevron = false,
    this.busy = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  /// Fill colour when the filter is active; null for the resting white pill.
  final Color? background;
  final bool heavy;
  final bool trailingChevron;
  final bool busy;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final active = background != null;
    final foreground = active ? Colors.white : AppColors.slate500;
    final radius = BorderRadius.circular(999);

    return Material(
      color: background ?? (isDark ? AppColors.slate900 : Colors.white),
      shape: RoundedRectangleBorder(
        borderRadius: radius,
        side: BorderSide(
          color: background ?? (isDark ? AppColors.slate800 : AppColors.slate200),
        ),
      ),
      elevation: active ? 4 : 0,
      shadowColor: active ? background!.withValues(alpha: 0.3) : Colors.transparent,
      child: InkWell(
        customBorder: RoundedRectangleBorder(borderRadius: radius),
        onTap: busy ? null : onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10.2, vertical: 6.8),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (busy)
                SizedBox(
                  width: 11.9,
                  height: 11.9,
                  child: CircularProgressIndicator(strokeWidth: 1.5, color: foreground),
                )
              else
                Icon(icon, size: 11.9, color: foreground), // w-3.5
              const SizedBox(width: 5.1), // gap-1.5
              Flexible(
                child: Text(
                  label.tr.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: heavy ? FontWeight.w900 : FontWeight.w700,
                    letterSpacing: 0.225, // tracking-wide
                    color: foreground,
                  ),
                ),
              ),
              if (trailingChevron) ...[
                const SizedBox(width: 5.1),
                Icon(
                  LucideIcons.chevronDown,
                  size: 10.2, // w-3
                  color: foreground.withValues(alpha: 0.4), // opacity-40
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// `px-5 py-3.5 rounded-2xl text-xs font-bold`.
class _SpecialtyRow extends StatelessWidget {
  const _SpecialtyRow({
    required this.label,
    required this.selected,
    required this.isDark,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(13.6);
    return Material(
      color: selected ? AppColors.primary.withValues(alpha: 0.05) : Colors.transparent,
      borderRadius: radius,
      child: InkWell(
        borderRadius: radius,
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 11.9),
          child: Text(
            label.tr,
            style: TextStyle(
              fontSize: 10.2,
              fontWeight: FontWeight.w700,
              color: selected
                  ? AppColors.primary
                  : (isDark ? AppColors.slate400 : AppColors.slate600),
            ),
          ),
        ),
      ),
    );
  }
}
