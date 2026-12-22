import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';

/// Quick help on the patient home: one row of icon shortcuts (like a
/// banking app) instead of four big cards — Ask all doctors, Chat with a
/// doctor, Video consult, and How it works.
class QuickHelpCards extends StatelessWidget {
  final VoidCallback onAskAllDoctors;
  final VoidCallback onChatWithDoctor;
  final VoidCallback onLiveTeleconsult;

  const QuickHelpCards({
    super.key,
    required this.onAskAllDoctors,
    required this.onChatWithDoctor,
    required this.onLiveTeleconsult,
  });

  static const Color _green = Color(0xFF16A34A);
  static const Color _blue = Color(0xFF0284C7);
  static const Color _violet = Color(0xFF7C3AED);
  static const Color _amber = Color(0xFFD97706);

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final items = <_Shortcut>[
      _Shortcut(const Key('qh-ask-all'), LucideIcons.messagesSquare, 'Ask all\ndoctors', _blue, onAskAllDoctors),
      _Shortcut(const Key('qh-chat'), LucideIcons.messageCircle, 'Private\nchat', _green, onChatWithDoctor),
      _Shortcut(const Key('qh-video'), LucideIcons.video, 'Video\nconsult', _violet, onLiveTeleconsult),
      _Shortcut(const Key('qh-how'), LucideIcons.route, 'How it\nworks', _amber, () => _showHowItWorks(context)),
    ];

    return Padding(
      // web `max-w-3xl mx-auto px-4 mb-10` → card 625.6 wide, 34 below.
      padding: const EdgeInsets.fromLTRB(13.6, 0, 13.6, 34),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 625.6),
          child: Container(
            padding: const EdgeInsets.fromLTRB(6.8, 13.6, 6.8, 10.2),
            decoration: BoxDecoration(
              color: isDark ? AppColors.slate900 : Colors.white,
              borderRadius: BorderRadius.circular(19), // `rounded-[1.4rem]`
              border: Border.all(color: isDark ? AppColors.slate800 : AppColors.slate100),
              boxShadow: isDark
                  ? null
                  : [BoxShadow(color: AppColors.slate900.withValues(alpha: 0.04), blurRadius: 16, offset: const Offset(0, 6))],
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Padding(
                padding: const EdgeInsets.only(left: 10.2, bottom: 6.8), // `px-3 mb-2`
                child: Text('Get help fast'.tr,
                    style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: isDark ? AppColors.slate300 : AppColors.slate700)),
              ),
              Row(children: [for (final s in items) Expanded(child: _ShortcutTile(item: s, isDark: isDark))]),
            ]),
          ),
        ),
      ),
    );
  }

  static void _showHowItWorks(BuildContext context) {
    const steps = <(IconData, String, String)>[
      (LucideIcons.activity, 'Tell us your problem', 'Search a symptom, a disease or ask the AI assistant.'),
      (LucideIcons.userCheck, 'Pick a verified doctor', 'Compare fee, rating and the next free time.'),
      (LucideIcons.calendarCheck, 'Book a time', 'Tap a time; the doctor confirms and you get a receipt.'),
      (LucideIcons.heartPulse, 'Get care', 'Visit the clinic, follow your queue live, keep your reports.'),
    ];
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (sheet) {
        final isDark = Theme.of(sheet).brightness == Brightness.dark;
        return SafeArea(
          child: Padding(
            key: const Key('how-it-works-sheet'),
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('How DocLink works'.tr,
                  style: TextStyle(
                      fontSize: 20, fontWeight: FontWeight.w900, color: isDark ? Colors.white : AppColors.slate900)),
              const SizedBox(height: 14),
              for (var i = 0; i < steps.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                          color: AppColors.primary.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(12)),
                      child: Icon(steps[i].$1, size: 19, color: const Color(0xFF0369A1)),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('${i + 1}. ${steps[i].$2}',
                            style: TextStyle(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w800,
                                color: isDark ? AppColors.slate100 : AppColors.slate900)),
                        const SizedBox(height: 2),
                        Text(steps[i].$3.tr,
                            style: TextStyle(fontSize: 13, color: isDark ? AppColors.slate400 : AppColors.slate500)),
                      ]),
                    ),
                  ]),
                ),
            ]),
          ),
        );
      },
    );
  }
}

class _Shortcut {
  const _Shortcut(this.key, this.icon, this.label, this.color, this.onTap);
  final Key key;
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;
}

class _ShortcutTile extends StatelessWidget {
  const _ShortcutTile({required this.item, required this.isDark});

  final _Shortcut item;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: item.label.replaceAll('\n', ' '),
      excludeSemantics: true,
      child: InkWell(
        key: item.key,
        borderRadius: BorderRadius.circular(16),
        onTap: item.onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 2),
          child: Column(children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: item.color.withValues(alpha: isDark ? 0.2 : 0.1),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(item.icon, size: 23, color: item.color),
            ),
            const SizedBox(height: 7),
            Text(
              item.label.tr,
              textAlign: TextAlign.center,
              maxLines: 2,
              style: TextStyle(
                fontSize: 11.5,
                height: 1.2,
                fontWeight: FontWeight.w700,
                color: isDark ? AppColors.slate300 : AppColors.slate700,
              ),
            ),
          ]),
        ),
      ),
    );
  }
}
