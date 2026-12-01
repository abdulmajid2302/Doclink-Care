import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/l10n/app_lang.dart';

/// Shared building blocks for the doctor and clinic-assistant portals,
/// in the web's slate + brand palette.
class PortalColors {
  static const blue = Color(0xFF38B6FF);
  static const green = Color(0xFF7ED957);
  static const ink = Color(0xFF0F172A); // slate-900
  static const body = Color(0xFF475569); // slate-600
  static const muted = Color(0xFF94A3B8); // slate-400
  static const line = Color(0xFFF1F5F9); // slate-100
  static const border = Color(0xFFE2E8F0); // slate-200
  static const page = Color(0xFFF8FAFC); // slate-50
  static const red = Color(0xFFEF4444);
  static const amber = Color(0xFFF59E0B);
  static const emerald = Color(0xFF10B981);
  static const violet = Color(0xFF8B5CF6);
}

/// Small uppercase section label, e.g. "PENDING REQUESTS".
class PortalLabel extends StatelessWidget {
  const PortalLabel(this.text, {super.key, this.trailing});

  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Expanded(
            child: Text(
              text.tr.toUpperCase(),
              style: const TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.3,
                color: PortalColors.muted,
              ),
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}

/// White rounded card with a hairline border.
class PortalCard extends StatelessWidget {
  const PortalCard({super.key, required this.child, this.padding = const EdgeInsets.all(16), this.onTap, this.borderColor});

  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final Color? borderColor;

  @override
  Widget build(BuildContext context) {
    final body = Container(
      padding: padding,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: borderColor ?? PortalColors.line),
      ),
      child: child,
    );
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(20),
      child: onTap == null
          ? body
          : InkWell(borderRadius: BorderRadius.circular(20), onTap: onTap, child: body),
    );
  }
}

/// A number tile: icon chip, big value, label.
class PortalStat extends StatelessWidget {
  const PortalStat({
    super.key,
    required this.icon,
    required this.value,
    required this.label,
    required this.color,
    this.onTap,
  });

  final IconData icon;
  final String value;
  final String label;
  final Color color;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return PortalCard(
      onTap: onTap,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, size: 16, color: color),
          ),
          const SizedBox(height: 10),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w900,
                color: PortalColors.ink,
                letterSpacing: -0.5,
              ),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label.tr,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: PortalColors.body),
          ),
        ],
      ),
    );
  }
}

/// Coloured status pill for an appointment status.
class StatusPill extends StatelessWidget {
  const StatusPill(this.status, {super.key});

  final String status;

  static (Color, Color) colorsFor(String status) => switch (status.toLowerCase()) {
        'pending' => (const Color(0xFFB45309), const Color(0xFFFFFBEB)),
        'confirmed' => (const Color(0xFF0369A1), const Color(0xFFF0F9FF)),
        'completed' => (const Color(0xFF15803D), const Color(0xFFF0FDF4)),
        'cancelled' => (const Color(0xFFB91C1C), const Color(0xFFFEF2F2)),
        _ => (PortalColors.body, PortalColors.line),
      };

  @override
  Widget build(BuildContext context) {
    final (fg, bg) = colorsFor(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(8)),
      child: Text(
        status.tr.toUpperCase(),
        style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: fg),
      ),
    );
  }
}

/// Centered empty / error state with an optional action.
class PortalNotice extends StatelessWidget {
  const PortalNotice({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
    this.compact = false,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;

  /// Inline (inside a card) rather than filling the screen.
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final content = Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: compact ? 44 : 60,
          height: compact ? 44 : 60,
          decoration: BoxDecoration(color: PortalColors.line, borderRadius: BorderRadius.circular(18)),
          child: Icon(icon, size: compact ? 20 : 26, color: PortalColors.muted),
        ),
        const SizedBox(height: 12),
        Text(title.tr,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: PortalColors.ink)),
        const SizedBox(height: 4),
        Text(message,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 12.5, color: PortalColors.body, height: 1.4)),
        if (actionLabel != null && onAction != null) ...[
          const SizedBox(height: 14),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: PortalColors.ink,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            ),
            onPressed: onAction,
            child: Text(actionLabel!, style: const TextStyle(fontWeight: FontWeight.w800)),
          ),
        ],
      ],
    );
    if (compact) return Padding(padding: const EdgeInsets.symmetric(vertical: 18), child: content);
    return Center(child: SingleChildScrollView(padding: const EdgeInsets.all(32), child: content));
  }
}

/// Error state for a failed load.
class PortalError extends StatelessWidget {
  const PortalError({super.key, required this.message, required this.onRetry, this.compact = false});

  final String message;
  final VoidCallback onRetry;
  final bool compact;

  @override
  Widget build(BuildContext context) => PortalNotice(
        icon: LucideIcons.wifiOff,
        title: 'Could not load'.tr,
        message: message,
        actionLabel: 'Try again'.tr,
        onAction: onRetry,
        compact: compact,
      );
}

/// Rounded search field.
class PortalSearchField extends StatelessWidget {
  const PortalSearchField({super.key, required this.hint, required this.onChanged, this.controller});

  final String hint;
  final ValueChanged<String> onChanged;
  final TextEditingController? controller;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      onChanged: onChanged,
      textInputAction: TextInputAction.search,
      decoration: portalInput(hint).copyWith(
        prefixIcon: const Icon(LucideIcons.search, size: 18, color: PortalColors.muted),
      ),
    );
  }
}

/// Input decoration used by every portal form field.
InputDecoration portalInput(String hint, {String? label}) => InputDecoration(
      hintText: hint.tr,
      labelText: label?.tr,
      hintStyle: const TextStyle(fontSize: 13, color: PortalColors.muted),
      filled: true,
      fillColor: Colors.white,
      counterText: '',
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: PortalColors.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: PortalColors.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: PortalColors.blue, width: 1.5),
      ),
    );

/// Horizontal filter chips.
class PortalChips extends StatelessWidget {
  const PortalChips({super.key, required this.options, required this.selected, required this.onSelected});

  /// (value, label) pairs.
  final List<(String, String)> options;
  final String selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 36,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: options.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final (value, label) = options[i];
          final active = value == selected;
          return GestureDetector(
            onTap: () => onSelected(value),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: active ? PortalColors.ink : Colors.white,
                borderRadius: BorderRadius.circular(99),
                border: Border.all(color: active ? PortalColors.ink : PortalColors.border),
              ),
              child: Text(
                label.tr,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: active ? Colors.white : PortalColors.body,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Snack-bar helper.
void portalToast(BuildContext context, String message, {bool error = false}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(
      content: Text(message),
      backgroundColor: error ? const Color(0xFFB91C1C) : PortalColors.ink,
      behavior: SnackBarBehavior.floating,
    ));
}

/// Asks to confirm a destructive action.
Future<bool> portalConfirm(
  BuildContext context, {
  required String title,
  required String message,
  String confirmLabel = 'Confirm',
  bool destructive = false,
}) async {
  final ok = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      title: Text(title.tr, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 17)),
      content: Text(message),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text('Cancel'.tr)),
        FilledButton(
          style: FilledButton.styleFrom(backgroundColor: destructive ? PortalColors.red : PortalColors.ink),
          onPressed: () => Navigator.pop(ctx, true),
          child: Text(confirmLabel.tr),
        ),
      ],
    ),
  );
  return ok == true;
}

/// "Rs. 2,500"
String formatRupees(int amount) {
  final s = amount.abs().toString();
  final buf = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) buf.write(',');
    buf.write(s[i]);
  }
  return 'Rs. ${amount < 0 ? '-' : ''}$buf';
}

/// Dialog with a message and one text field. Returns the trimmed text when
/// confirmed (possibly empty), or null when dismissed.
Future<String?> portalPrompt(
  BuildContext context, {
  required String title,
  required String message,
  required String hint,
  required String confirmLabel,
  String cancelLabel = 'Cancel',
  bool destructive = false,
  int maxLength = 300,
  int maxLines = 1,
  Key? fieldKey,
}) {
  return showDialog<String>(
    context: context,
    builder: (_) => _PromptDialog(
      title: title,
      message: message,
      hint: hint,
      confirmLabel: confirmLabel,
      cancelLabel: cancelLabel,
      destructive: destructive,
      maxLength: maxLength,
      maxLines: maxLines,
      fieldKey: fieldKey,
    ),
  );
}

class _PromptDialog extends StatefulWidget {
  const _PromptDialog({
    required this.title,
    required this.message,
    required this.hint,
    required this.confirmLabel,
    required this.cancelLabel,
    required this.destructive,
    required this.maxLength,
    required this.maxLines,
    this.fieldKey,
  });

  final String title;
  final String message;
  final String hint;
  final String confirmLabel;
  final String cancelLabel;
  final bool destructive;
  final int maxLength;
  final int maxLines;
  final Key? fieldKey;

  @override
  State<_PromptDialog> createState() => _PromptDialogState();
}

class _PromptDialogState extends State<_PromptDialog> {
  final _ctrl = TextEditingController();

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      title: Text(widget.title.tr, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 17)),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.message, style: const TextStyle(fontSize: 13, color: PortalColors.body)),
            const SizedBox(height: 14),
            TextField(
              key: widget.fieldKey,
              controller: _ctrl,
              maxLength: widget.maxLength,
              maxLines: widget.maxLines,
              decoration: portalInput(widget.hint),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: Text(widget.cancelLabel.tr)),
        FilledButton(
          style: FilledButton.styleFrom(backgroundColor: widget.destructive ? PortalColors.red : PortalColors.ink),
          onPressed: () => Navigator.pop(context, _ctrl.text.trim()),
          child: Text(widget.confirmLabel.tr),
        ),
      ],
    );
  }
}
