import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/active_devices_panel.dart';
import '../../shared/widgets/portal_ui.dart';
import 'data/assistant_repository.dart';

/// Assistant account settings (web `/assistant/settings`): password change
/// with the emailed one-time code and the signed-in devices panel.
/// (Language and theme toggles are web-only; the app has no dark theme.)
class AssistantSettingsScreen extends ConsumerStatefulWidget {
  const AssistantSettingsScreen({super.key});

  @override
  ConsumerState<AssistantSettingsScreen> createState() => _AssistantSettingsScreenState();
}

class _AssistantSettingsScreenState extends ConsumerState<AssistantSettingsScreen> {
  final _currentCtrl = TextEditingController();
  final _newCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();

  bool _showCurrent = false;
  bool _showNew = false;
  bool _sending = false;
  bool _otpSent = false;
  bool _saving = false;

  @override
  void dispose() {
    _currentCtrl.dispose();
    _newCtrl.dispose();
    _confirmCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  AssistantRepository get _repo => ref.read(assistantRepositoryProvider);

  void _onPasswordChanged() {
    // Editing the passwords invalidates a code that was already sent — the
    // web resets the OTP the same way.
    if (_otpSent || _otpCtrl.text.isNotEmpty) {
      setState(() {
        _otpCtrl.clear();
        _otpSent = false;
      });
    }
  }

  Future<void> _sendOtp({bool resend = false}) async {
    if (_currentCtrl.text.isEmpty || _newCtrl.text.isEmpty || _confirmCtrl.text.isEmpty) {
      portalToast(context, 'Please fill in all required fields.'.tr, error: true);
      return;
    }
    if (_newCtrl.text.length < 6) {
      portalToast(context, 'Password must be at least 6 characters.'.tr, error: true);
      return;
    }
    if (_newCtrl.text != _confirmCtrl.text) {
      portalToast(context, 'Passwords do not match.'.tr, error: true);
      return;
    }
    setState(() => _sending = true);
    try {
      final message = await _repo.sendChangePasswordOtp(currentPassword: _currentCtrl.text);
      if (!mounted) return;
      setState(() => _otpSent = true);
      portalToast(context, message.isEmpty ? 'Verification code sent to your email.'.tr : message);
    } on ApiException catch (e) {
      if (!mounted) return;
      portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _verify() async {
    if (_currentCtrl.text.isEmpty || _newCtrl.text.isEmpty || _confirmCtrl.text.isEmpty) {
      portalToast(context, 'Please fill in all required fields.'.tr, error: true);
      return;
    }
    if (_newCtrl.text.length < 6) {
      portalToast(context, 'Password must be at least 6 characters.'.tr, error: true);
      return;
    }
    if (_newCtrl.text != _confirmCtrl.text) {
      portalToast(context, 'Passwords do not match.'.tr, error: true);
      return;
    }
    if (_otpCtrl.text.length < 4) {
      portalToast(context, 'Enter the verification code from your email'.tr, error: true);
      return;
    }
    setState(() => _saving = true);
    try {
      final message = await _repo.changePassword(
        currentPassword: _currentCtrl.text,
        newPassword: _newCtrl.text,
        otp: _otpCtrl.text,
      );
      if (!mounted) return;
      setState(() {
        _currentCtrl.clear();
        _newCtrl.clear();
        _confirmCtrl.clear();
        _otpCtrl.clear();
        _otpSent = false;
      });
      portalToast(context, message.isEmpty ? 'Password updated successfully'.tr : message);
    } on ApiException catch (e) {
      if (!mounted) return;
      portalToast(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(sessionProvider).user;
    final name = (user['name'] ?? '').toString();
    final email = (user['email'] ?? '').toString();

    return Scaffold(
      backgroundColor: PortalColors.page,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          onPressed: () => Navigator.maybePop(context),
          icon: const Icon(LucideIcons.chevronLeft, size: 22, color: PortalColors.ink),
        ),
        title: Text('Settings'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 15, fontWeight: FontWeight.w900, letterSpacing: 1, color: PortalColors.ink)),
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(1),
          child: Divider(height: 1, thickness: 1, color: PortalColors.line),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 18, 16, 32),
        children: [
          Row(children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: const Color(0xFF38B6FF).withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(13),
              ),
              child: const Icon(LucideIcons.settings, size: 21, color: Color(0xFF38B6FF)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Settings'.tr.toUpperCase(),
                    style: const TextStyle(
                        fontSize: 21, fontWeight: FontWeight.w900, letterSpacing: -0.2, color: PortalColors.ink)),
                if (name.isNotEmpty || email.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    [if (name.isNotEmpty) name, if (email.isNotEmpty) email].join(' · '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 12.5, color: PortalColors.muted),
                  ),
                ],
              ]),
            ),
          ]),
          const SizedBox(height: 16),
          _passwordCard(email),
          const SizedBox(height: 14),
          _shieldNote(),
        ],
      ),
    );
  }

  // ------------------------------------------------------ change password

  Widget _passwordCard(String email) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: PortalColors.line),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(LucideIcons.lock, size: 18, color: Color(0xFF38B6FF)),
          const SizedBox(width: 9),
          Text('Change Password'.tr,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: PortalColors.ink)),
        ]),
        const SizedBox(height: 8),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Icon(LucideIcons.mail, size: 13, color: Color(0xFF7ED957)),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              'Email OTP required — code is sent to {email}'.trf({'email': email}),
              style: const TextStyle(fontSize: 12.5, color: PortalColors.muted),
            ),
          ),
        ]),
        const SizedBox(height: 16),
        _field(
          ctrl: _currentCtrl,
          label: 'Current Password'.tr,
          obscure: !_showCurrent,
          suffix: _eye(
            shown: _showCurrent,
            onTap: () => setState(() => _showCurrent = !_showCurrent),
          ),
          onChanged: (_) => _onPasswordChanged(),
        ),
        const SizedBox(height: 13),
        _field(
          ctrl: _newCtrl,
          label: 'New Password'.tr,
          obscure: !_showNew,
          suffix: _eye(shown: _showNew, onTap: () => setState(() => _showNew = !_showNew)),
          onChanged: (_) => _onPasswordChanged(),
        ),
        const SizedBox(height: 13),
        _field(
          ctrl: _confirmCtrl,
          label: 'Confirm New Password'.tr,
          obscure: !_showNew,
          suffix: _eye(shown: _showNew, onTap: () => setState(() => _showNew = !_showNew)),
          onChanged: (_) => _onPasswordChanged(),
        ),
        if (_otpSent) ...[
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFF38B6FF).withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFF38B6FF).withValues(alpha: 0.3)),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                const Icon(LucideIcons.keyRound, size: 15, color: Color(0xFF38B6FF)),
                const SizedBox(width: 7),
                Expanded(
                  child: Text('Enter the 6-digit code sent to your email'.tr,
                      style: const TextStyle(fontSize: 11.5, color: Color(0xFF1A8FD4))),
                ),
              ]),
              const SizedBox(height: 11),
              TextField(
                key: const Key('assistant-otp'),
                controller: _otpCtrl,
                maxLength: 6,
                keyboardType: TextInputType.number,
                onChanged: (v) {
                  final digits = v.replaceAll(RegExp('[^0-9]'), '');
                  if (digits != v) {
                    _otpCtrl.text = digits;
                    _otpCtrl.selection = TextSelection.collapsed(offset: digits.length);
                  }
                },
                textAlign: TextAlign.center,
                style: const TextStyle(
                    fontSize: 20, fontWeight: FontWeight.w900, letterSpacing: 8, color: PortalColors.ink),
                decoration: InputDecoration(
                  counterText: '',
                  hintText: '••••••',
                  hintStyle: TextStyle(fontSize: 20, letterSpacing: 8, color: Colors.black.withValues(alpha: 0.2)),
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: Color(0xFF38B6FF)),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: Color(0xFF38B6FF)),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: Color(0xFF38B6FF), width: 1.6),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              GestureDetector(
                onTap: _sending ? null : () => _sendOtp(resend: true),
                child: Text(
                  _sending ? 'Sending…'.tr : 'Resend code'.tr,
                  style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF38B6FF),
                      decoration: TextDecoration.underline),
                ),
              ),
            ]),
          ),
        ],
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          child: _otpSent ? _verifyButton() : _sendButton(),
        ),
        const SizedBox(height: 18),
        const Divider(height: 1, thickness: 1, color: PortalColors.line),
        const SizedBox(height: 14),
        Text('Signed-in devices'.tr.toUpperCase(),
            style: const TextStyle(
                fontSize: 10.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF6B7280))),
        const SizedBox(height: 10),
        const ActiveDevicesPanel(basePath: '/clinic/assistant'),
      ]),
    );
  }

  Widget _sendButton() {
    final busy = _sending;
    return FilledButton(
      key: const Key('assistant-send-otp'),
      style: FilledButton.styleFrom(
        backgroundColor: const Color(0xFF38B6FF),
        padding: const EdgeInsets.symmetric(vertical: 15),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        disabledBackgroundColor: const Color(0xFF38B6FF).withValues(alpha: 0.5),
      ),
      onPressed: busy ? null : () => _sendOtp(),
      child: busy
          ? Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
              const SizedBox(
                  width: 15, height: 15, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)),
              const SizedBox(width: 9),
              Text('Sending code…'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1, color: Colors.white)),
            ])
          : Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
              const Icon(LucideIcons.mail, size: 15, color: Colors.white),
              const SizedBox(width: 8),
              Text('Send email code'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1, color: Colors.white)),
            ]),
    );
  }

  Widget _verifyButton() {
    final busy = _saving;
    return FilledButton(
      key: const Key('assistant-verify-password'),
      style: FilledButton.styleFrom(
        backgroundColor: const Color(0xFF7ED957),
        padding: const EdgeInsets.symmetric(vertical: 15),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        disabledBackgroundColor: const Color(0xFF7ED957).withValues(alpha: 0.5),
      ),
      onPressed: busy ? null : _verify,
      child: busy
          ? Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
              const SizedBox(
                  width: 15, height: 15, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)),
              const SizedBox(width: 9),
              Text('Updating…'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1, color: Colors.white)),
            ])
          : Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
              const Icon(LucideIcons.save, size: 15, color: Colors.white),
              const SizedBox(width: 8),
              Text('Verify & update password'.tr.toUpperCase(),
                  style: const TextStyle(
                      fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1, color: Colors.white)),
            ]),
    );
  }

  Widget _field({
    required TextEditingController ctrl,
    required String label,
    required bool obscure,
    Widget? suffix,
    ValueChanged<String>? onChanged,
  }) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(label.toUpperCase(),
          style: const TextStyle(
              fontSize: 9.5, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF6B7280))),
      const SizedBox(height: 6),
      TextField(
        controller: ctrl,
        obscureText: obscure,
        onChanged: onChanged,
        style: const TextStyle(fontSize: 14, color: PortalColors.ink),
        decoration: InputDecoration(
          suffixIcon: suffix,
          suffixIconConstraints: const BoxConstraints(minWidth: 0, minHeight: 0),
          filled: true,
          fillColor: const Color(0xFFF8FAFC),
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: PortalColors.line),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: PortalColors.line),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFF38B6FF), width: 1.5),
          ),
        ),
      ),
    ]);
  }

  Widget _eye({required bool shown, required VoidCallback onTap}) {
    return IconButton(
      onPressed: onTap,
      icon: Icon(shown ? LucideIcons.eyeOff : LucideIcons.eye,
          size: 17, color: const Color(0xFF94A3B8)),
    );
  }

  // --------------------------------------------------------- shield note

  Widget _shieldNote() {
    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: PortalColors.line),
      ),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Icon(LucideIcons.shield, size: 18, color: Color(0xFF7ED957)),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            'Password changes require a one-time code on your email. Sign out other devices if you used a shared computer.'
                .tr,
            style: const TextStyle(fontSize: 12.5, color: PortalColors.muted, height: 1.5),
          ),
        ),
      ]),
    );
  }
}
