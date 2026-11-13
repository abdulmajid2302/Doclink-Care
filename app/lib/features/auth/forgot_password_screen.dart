import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import '../../core/l10n/app_lang.dart';

/// Password reset by emailed code, on the same endpoints as the web:
/// email (and PMDC number for doctors) → 6-digit code → new password.
///
/// [role] is `patient` (default), `doctor` or `assistant`.
class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key, this.role = 'patient'});

  final String role;

  @override
  ConsumerState<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  int _step = 0; // 0 email, 1 code, 2 new password, 3 done
  bool _busy = false;
  final Map<String, String> _errors = {};

  final _email = TextEditingController();
  final _pmdc = TextEditingController();
  final _code = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _hide = true;

  Timer? _cooldown;
  int _secondsLeft = 0;

  String get _base => switch (widget.role) {
        'doctor' => '/doctor',
        'assistant' => '/clinic/assistant',
        _ => '/patient',
      };

  String get _loginRoute => switch (widget.role) {
        'doctor' => '/doctor/login',
        'assistant' => '/assistant/login',
        _ => '/patient/login',
      };

  bool get _isDoctor => widget.role == 'doctor';

  Map<String, dynamic> get _identity => {
        'email': _email.text.trim().toLowerCase(),
        if (_isDoctor) 'pmdcNumber': _pmdc.text.trim().toUpperCase(),
      };

  @override
  void dispose() {
    for (final c in [_email, _pmdc, _code, _password, _confirm]) {
      c.dispose();
    }
    _cooldown?.cancel();
    super.dispose();
  }

  void _startCooldown() {
    _cooldown?.cancel();
    setState(() => _secondsLeft = 60);
    _cooldown = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() => _secondsLeft--);
      if (_secondsLeft <= 0) t.cancel();
    });
  }

  Future<bool> _run(Future<void> Function() action) async {
    setState(() => _busy = true);
    try {
      await action();
      return true;
    } on ApiException catch (e) {
      if (mounted) portalToast(context, e.message, error: true);
      return false;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _sendCode({bool resend = false}) async {
    final e = <String, String>{};
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(_email.text.trim())) e['email'] = 'Enter the email you signed up with.'.tr;
    if (_isDoctor && _pmdc.text.trim().length < 6) e['pmdc'] = 'Enter your PMDC number.';
    setState(() {
      _errors
        ..clear()
        ..addAll(e);
    });
    if (e.isNotEmpty) return;
    final ok = await _run(() async {
      await ref.read(apiClientProvider).post('$_base/send-otp', skipAuth: true, body: _identity);
    });
    if (!ok || !mounted) return;
    _startCooldown();
    if (resend) {
      portalToast(context, 'A new code is on its way.');
    } else {
      setState(() => _step = 1);
    }
  }

  Future<void> _verifyCode() async {
    if (!RegExp(r'^\d{6}$').hasMatch(_code.text.trim())) {
      setState(() => _errors['code'] = 'Enter the 6-digit code from your email.');
      return;
    }
    final ok = await _run(() async {
      await ref.read(apiClientProvider).post('$_base/verify-otp', skipAuth: true, body: {..._identity, 'otp': _code.text.trim()});
    });
    if (ok && mounted) setState(() => _step = 2);
  }

  bool get _pwLength => _password.text.length >= 8;
  bool get _pwUpper => RegExp(r'[A-Z]').hasMatch(_password.text);
  bool get _pwLower => RegExp(r'[a-z]').hasMatch(_password.text);
  bool get _pwDigit => RegExp(r'\d').hasMatch(_password.text);

  Future<void> _reset() async {
    final e = <String, String>{};
    if (!(_pwLength && _pwUpper && _pwLower && _pwDigit)) e['password'] = 'Your new password needs all four ticks.';
    if (_confirm.text != _password.text) e['confirm'] = 'Passwords do not match.';
    setState(() {
      _errors
        ..clear()
        ..addAll(e);
    });
    if (e.isNotEmpty) return;
    final ok = await _run(() async {
      await ref.read(apiClientProvider).post('$_base/reset-password', skipAuth: true, body: {
        ..._identity,
        'otp': _code.text.trim(),
        'newPassword': _password.text,
      });
    });
    if (ok && mounted) setState(() => _step = 3);
  }

  @override
  Widget build(BuildContext context) {
    final who = switch (widget.role) { 'doctor' => 'doctor', 'assistant' => 'clinic assistant', _ => 'patient' };
    return Scaffold(
      backgroundColor: PortalColors.page,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          tooltip: 'Back'.tr,
          icon: const Icon(LucideIcons.arrowLeft, color: PortalColors.ink),
          onPressed: () {
            if (_step == 1 || _step == 2) {
              setState(() => _step--);
            } else {
              context.canPop() ? context.pop() : context.go(_loginRoute);
            }
          },
        ),
        title: Text('Reset password'.tr, style: TextStyle(fontWeight: FontWeight.w900, color: PortalColors.ink, fontSize: 17)),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
          children: [
            switch (_step) {
              0 => _emailStep(who),
              1 => _codeStep(),
              2 => _passwordStep(),
              _ => _doneStep(),
            },
          ],
        ),
      ),
    );
  }

  Widget _title(IconData icon, String title, String subtitle) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: PortalColors.blue.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(16)),
          child: Icon(icon, color: PortalColors.blue, size: 26),
        ),
        const SizedBox(height: 16),
        Text(title.tr, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: PortalColors.ink)),
        const SizedBox(height: 6),
        Text(subtitle.tr, style: const TextStyle(fontSize: 14, color: PortalColors.body, height: 1.4)),
        const SizedBox(height: 22),
      ]);

  Widget _field(String key, TextEditingController c, String label, String hint,
      {TextInputType? keyboard, List<TextInputFormatter>? formatters, bool obscure = false, Widget? suffix, TextAlign align = TextAlign.start, TextStyle? style}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label.tr, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: PortalColors.ink)),
        const SizedBox(height: 8),
        TextField(
          key: Key('fp-$key'),
          controller: c,
          keyboardType: keyboard,
          inputFormatters: formatters,
          obscureText: obscure,
          textAlign: align,
          style: style ?? const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
          onChanged: (_) => setState(() => _errors.remove(key)),
          decoration: portalInput(hint).copyWith(
            errorText: _errors[key],
            suffixIcon: suffix,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          ),
        ),
      ]),
    );
  }

  Widget _button(String label, VoidCallback onPressed, {Key? key}) => SizedBox(
        width: double.infinity,
        height: 54,
        child: FilledButton(
          key: key,
          style: FilledButton.styleFrom(backgroundColor: PortalColors.blue, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
          onPressed: _busy ? null : onPressed,
          child: _busy
              ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
              : Text(label.tr, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
        ),
      );

  Widget _emailStep(String who) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _title(LucideIcons.keyRound, 'Forgot your password?', 'Enter the email of your {who} account and we will email you a 6-digit code.'.trf({'who': who.tr})),
        _field('email', _email, 'Email'.tr, 'name@example.com'.tr, keyboard: TextInputType.emailAddress),
        if (_isDoctor)
          _field('pmdc', _pmdc, 'PMDC number', 'e.g. 12345-P',
              formatters: [FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9-]')), LengthLimitingTextInputFormatter(15)]),
        const SizedBox(height: 4),
        _button('Send code', () => _sendCode(), key: const Key('fp-send')),
      ]);

  Widget _codeStep() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _title(LucideIcons.mailCheck, 'Check your email', 'If an account exists for {email}, a 6-digit code is on its way. It expires in 10 minutes.'.trf({'email': _email.text.trim()})),
        _field('code', _code, 'Code', '••••••',
            keyboard: TextInputType.number,
            formatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
            align: TextAlign.center,
            style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900, letterSpacing: 10)),
        _button('Verify code', _verifyCode, key: const Key('fp-verify')),
        const SizedBox(height: 8),
        Center(
          child: TextButton(
            onPressed: _busy || _secondsLeft > 0 ? null : () => _sendCode(resend: true),
            child: Text(_secondsLeft > 0 ? 'Send a new code in ${_secondsLeft}s' : 'Didn’t get it? Send a new code',
                style: const TextStyle(fontWeight: FontWeight.w800)),
          ),
        ),
        Center(
          child: Text('Also check your spam folder.'.tr, style: TextStyle(fontSize: 12, color: PortalColors.muted)),
        ),
      ]);

  Widget _tick(bool ok, String text) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Row(children: [
          Icon(ok ? LucideIcons.circleCheck : LucideIcons.circle, size: 16, color: ok ? PortalColors.emerald : PortalColors.muted),
          const SizedBox(width: 8),
          Text(text.tr, style: TextStyle(fontSize: 13, color: ok ? PortalColors.ink : PortalColors.body)),
        ]),
      );

  Widget _passwordStep() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _title(LucideIcons.lockKeyhole, 'Choose a new password', 'You will be signed out on every other device for safety.'),
        _field('password', _password, 'New password', 'Create a password',
            obscure: _hide,
            suffix: IconButton(
              tooltip: _hide ? 'Show password' : 'Hide password',
              icon: Icon(_hide ? LucideIcons.eye : LucideIcons.eyeOff, size: 20),
              onPressed: () => setState(() => _hide = !_hide),
            )),
        _tick(_pwLength, 'At least 8 characters'),
        _tick(_pwUpper, 'One capital letter (A–Z)'),
        _tick(_pwLower, 'One small letter (a–z)'),
        _tick(_pwDigit, 'One number (0–9)'),
        const SizedBox(height: 12),
        _field('confirm', _confirm, 'Confirm new password', 'Type it again', obscure: _hide),
        _button('Save new password', _reset, key: const Key('fp-reset')),
      ]);

  Widget _doneStep() => Column(children: [
        const SizedBox(height: 20),
        Container(
          width: 80,
          height: 80,
          decoration: BoxDecoration(color: PortalColors.emerald.withValues(alpha: 0.15), shape: BoxShape.circle),
          child: const Icon(LucideIcons.check, size: 40, color: PortalColors.emerald),
        ),
        const SizedBox(height: 18),
        Text('Password changed'.tr, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: PortalColors.ink)),
        const SizedBox(height: 8),
        Text('Sign in with your new password.'.tr, style: TextStyle(fontSize: 14, color: PortalColors.body)),
        const SizedBox(height: 28),
        _button('Go to sign in', () => context.go(_loginRoute), key: const Key('fp-done')),
      ]);
}
