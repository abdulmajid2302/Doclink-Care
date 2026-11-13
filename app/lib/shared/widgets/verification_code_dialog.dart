import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/network/api_exception.dart';
import 'portal_ui.dart';
import '../../core/l10n/app_lang.dart';

/// Asks for the 6-digit code the backend emailed and checks it with
/// [onSubmit]. Returns true once the code is accepted.
class VerificationCodeDialog extends StatefulWidget {
  const VerificationCodeDialog({
    super.key,
    required this.title,
    required this.message,
    required this.onSubmit,
    this.onResend,
    this.confirmLabel = 'Verify',
  });

  final String title;
  final String message;
  final Future<void> Function(String code) onSubmit;
  final Future<String> Function()? onResend;
  final String confirmLabel;

  static Future<bool> show(
    BuildContext context, {
    required String title,
    required String message,
    required Future<void> Function(String code) onSubmit,
    Future<String> Function()? onResend,
    String confirmLabel = 'Verify',
  }) async {
    final ok = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => VerificationCodeDialog(
        title: title,
        message: message,
        onSubmit: onSubmit,
        onResend: onResend,
        confirmLabel: confirmLabel,
      ),
    );
    return ok == true;
  }

  @override
  State<VerificationCodeDialog> createState() => _VerificationCodeDialogState();
}

class _VerificationCodeDialogState extends State<VerificationCodeDialog> {
  final _code = TextEditingController();
  bool _busy = false;
  String? _error;
  late String _message = widget.message;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final code = _code.text.trim();
    if (code.length < 4) {
      setState(() => _error = 'Enter the code from your email.'.tr);
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.onSubmit(code);
      if (mounted) Navigator.pop(context, true);
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _error = e.message;
        });
      }
    }
  }

  Future<void> _resend() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final m = await widget.onResend!();
      if (mounted) setState(() => _message = m);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      title: Row(children: [
        const Icon(LucideIcons.mailCheck, size: 20, color: PortalColors.blue),
        const SizedBox(width: 8),
        Expanded(child: Text(widget.title.tr, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 17))),
      ]),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(_message.tr, style: const TextStyle(fontSize: 13, color: PortalColors.body)),
          const SizedBox(height: 14),
          TextField(
            key: const Key('code-field'),
            controller: _code,
            autofocus: true,
            keyboardType: TextInputType.number,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, letterSpacing: 8),
            inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
            decoration: portalInput('••••••'),
            onSubmitted: (_) => _submit(),
          ),
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: PortalColors.red)),
          ],
          if (widget.onResend != null)
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(onPressed: _busy ? null : _resend, child: Text('Send a new code'.tr)),
            ),
        ],
      ),
      actions: [
        TextButton(onPressed: _busy ? null : () => Navigator.pop(context, false), child: Text('Cancel'.tr)),
        FilledButton(
          key: const Key('code-submit'),
          style: FilledButton.styleFrom(backgroundColor: PortalColors.ink),
          onPressed: _busy ? null : _submit,
          child: _busy
              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              : Text(widget.confirmLabel.tr),
        ),
      ],
    );
  }
}
