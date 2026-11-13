import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/constants/app_colors.dart';
import '../../core/l10n/app_lang.dart';

/// A small globe button showing the current language; tapping it opens a
/// sheet to pick English / اردو / سنڌي.
class LanguageSwitcher extends StatelessWidget {
  const LanguageSwitcher({super.key, this.dark = false});

  /// White text for dark headers.
  final bool dark;

  static Future<void> showPicker(BuildContext context) {
    return showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => SafeArea(
        child: Container(
          key: const Key('language-sheet'),
          margin: const EdgeInsets.all(12),
          padding: const EdgeInsets.fromLTRB(16, 18, 16, 10),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(
              'Choose language'.tr,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: AppColors.slate900),
            ),
            const SizedBox(height: 12),
            for (final lang in AppLang.values)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Material(
                  color: AppLanguage.lang == lang ? const Color(0xFFE0F2FE) : AppColors.slate50,
                  borderRadius: BorderRadius.circular(16),
                  child: InkWell(
                    key: Key('language-${lang.name}'),
                    borderRadius: BorderRadius.circular(16),
                    onTap: () {
                      AppLanguage.set(lang);
                      Navigator.of(ctx).pop();
                    },
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      child: Row(children: [
                        Expanded(
                          child: Text(
                            lang.nativeName,
                            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: AppColors.slate900),
                          ),
                        ),
                        if (AppLanguage.lang == lang)
                          const Icon(LucideIcons.checkCircle2, color: Color(0xFF0369A1), size: 22),
                      ]),
                    ),
                  ),
                ),
              ),
          ]),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final fg = dark ? Colors.white : const Color(0xFF0369A1);
    return Material(
      color: dark ? Colors.white.withValues(alpha: 0.12) : const Color(0xFFF0F9FF),
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        key: const Key('language-switcher'),
        borderRadius: BorderRadius.circular(12),
        onTap: () => showPicker(context),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(LucideIcons.globe, size: 16, color: fg),
            const SizedBox(width: 6),
            Text(AppLanguage.lang.code, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: fg)),
          ]),
        ),
      ),
    );
  }
}
