import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart' show FirebaseAuthException;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/portal_ui.dart';
import '../../core/l10n/app_lang.dart';
import 'firebase_phone.dart';

/// Password reset, on the same endpoints as the web: a 6-digit code the user
/// sends to either WhatsApp (the number registered on the account, via the
/// self-hosted OpenWA-OTP gateway) or email — plus, for patients and doctors,
/// an SMS code via Firebase phone auth (4 steps: phone → code → confirm
/// account → new password).
///
/// WhatsApp may only target the number already on file: accepting any number
/// would let an attacker point a victim's code at their own phone.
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
  final _waPhone = TextEditingController();
  final _code = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _hide = true;

  // Delivery channel the user picked on step 0.
  String _channel = 'whatsapp';

  // ── SMS method (web: Firebase phone auth) ────────────────────
  String _method = 'email'; // 'email' (default) or 'sms'
  int _smsStep = 1; // 1 phone, 2 code, 3 confirm account, 4 new password, 5 done
  final _phone = TextEditingController();
  final _smsCode = TextEditingController();
  final _session = PhoneResetSession();
  String? _idToken;
  ({String name, String email})? _accountInfo;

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
        'channel': _channel,
        // Only meaningful for WhatsApp; the server matches it against the
        // number already registered on the account.
        if (_channel == 'whatsapp') 'phone': _waPhone.text.trim(),
      };

  /// Password reset offers the 6-digit code path on either channel. The
  /// Firebase SMS tab is not shown in the app.
  bool get _showSmsTab => false;

  @override
  void dispose() {
    for (final c in [_email, _pmdc, _waPhone, _code, _password, _confirm, _phone, _smsCode]) {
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
    if (_channel == 'whatsapp' && _waPhone.text.replaceAll(RegExp(r'\D'), '').length < 7) {
      e['waPhone'] = 'Enter the WhatsApp number registered on your account.';
    }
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
      setState(() => _errors['code'] = 'Enter the 6-digit code we sent you.');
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

  // ── SMS method (web: ForgotPassword.jsx steps 1–4) ──────────

  Future<void> _sendSmsCode() async {
    final phone = _phone.text.trim();
    if (toE164Pakistan(phone) == null) {
      setState(() => _errors['phone'] = 'Enter a valid Pakistani mobile number, e.g. 03001234567.');
      return;
    }
    setState(() {
      _errors.remove('phone');
      _busy = true;
    });
    try {
      await _session.sendCode(phone);
      if (!mounted) return;
      _startCooldown();
      setState(() => _smsStep = 2);
      portalToast(context, 'Code sent! Check your SMS messages.');
    } catch (e) {
      if (mounted) portalToast(context, phoneAuthErrorMessage(e), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verifySmsCode() async {
    final code = _smsCode.text.trim();
    if (!RegExp(r'^\d{6}$').hasMatch(code)) {
      setState(() => _errors['smsCode'] = 'Please enter the 6-digit code from the SMS.');
      return;
    }
    setState(() {
      _errors.remove('smsCode');
      _busy = true;
    });
    try {
      final idToken = await _session.confirmCode(code);
      final res =
          await ref.read(apiClientProvider).post('$_base/verify-phone-reset', skipAuth: true, body: {'idToken': idToken});
      final data = res['data'];
      if (!mounted) return;
      setState(() {
        _idToken = idToken;
        _accountInfo = data is Map
            ? (name: (data['name'] ?? '').toString(), email: (data['email'] ?? '').toString())
            : null;
        _smsStep = 3;
        _busy = false;
      });
      portalToast(context, 'Identity verified!');
    } catch (e) {
      if (!mounted) return;
      setState(() => _busy = false);
      if (e is FirebaseAuthException && e.code == 'auth/code-expired') {
        _startSmsOver();
        setState(() => _smsStep = 1);
      }
      portalToast(context, e is ApiException ? e.message : phoneAuthErrorMessage(e), error: true);
    }
  }

  Future<void> _resetSms() async {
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
      await ref.read(apiClientProvider).post('$_base/reset-password-phone', skipAuth: true, body: {
        'idToken': _idToken,
        'newPassword': _password.text,
      });
    });
    if (ok && mounted) setState(() => _smsStep = 5);
  }

  /// Wrong number or expired code: drop the Firebase session and restart.
  void _startSmsOver() {
    _session.reset();
    _smsCode.clear();
    _idToken = null;
    _accountInfo = null;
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
            if (_method == 'sms') {
              if (_smsStep > 1 && _smsStep < 5) {
                setState(() => _smsStep--);
              } else {
                context.canPop() ? context.pop() : context.go(_loginRoute);
              }
            } else if (_step == 1 || _step == 2) {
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
            if (_showSmsTab) _methodTabs(),
            if (_method == 'sms') _smsProgressDots(),
            switch (_method) {
              'sms' => switch (_smsStep) {
                  1 => _smsPhoneStep(),
                  2 => _smsCodeStep(),
                  3 => _smsConfirmStep(),
                  4 => _passwordStep(sms: true),
                  _ => _doneStep(),
                },
              _ => switch (_step) {
                  0 => _emailStep(who),
                  1 => _codeStep(),
                  2 => _passwordStep(),
                  _ => _doneStep(),
                },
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

  Widget _button(String label, VoidCallback? onPressed, {Key? key}) => SizedBox(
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
        _title(LucideIcons.keyRound, 'Forgot your password?', 'Choose where we should send the 6-digit code for your {who} account.'.trf({'who': who.tr})),
        _field('email', _email, 'Email'.tr, 'name@example.com'.tr, keyboard: TextInputType.emailAddress),
        if (_isDoctor)
          _field('pmdc', _pmdc, 'PMDC number', 'e.g. 12345-P',
              formatters: [FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9-]')), LengthLimitingTextInputFormatter(15)]),
        _channelPicker(),
        if (_channel == 'whatsapp') ...[
          _field('waPhone', _waPhone, 'WhatsApp number', '0300 1234567',
              keyboard: TextInputType.phone,
              formatters: [
                FilteringTextInputFormatter.allow(RegExp(r'[0-9+ ()-]')),
                LengthLimitingTextInputFormatter(17),
              ]),
          Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Text(
              'Use the WhatsApp number registered on your account — we cannot send to any other number.'.tr,
              style: const TextStyle(fontSize: 12.5, color: PortalColors.body, height: 1.4),
            ),
          ),
        ],
        const SizedBox(height: 4),
        _button('Send code', () => _sendCode(), key: const Key('fp-send')),
      ]);

  /// WhatsApp | Email — the two places a code can go (web: the choice cards).
  Widget _channelPicker() {
    const choices = [
      ('whatsapp', 'WhatsApp', 'To your number'),
      ('email', 'Email', 'To your inbox'),
    ];
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Row(
        children: [
          for (final (i, c) in choices.indexed)
            Expanded(
              child: Padding(
                padding: EdgeInsets.only(left: i == 0 ? 0 : 8, right: i == 0 ? 8 : 0),
                child: _channelCard(c.$1, c.$2, c.$3),
              ),
            ),
        ],
      ),
    );
  }

  Widget _channelCard(String key, String label, String hint) {
    final active = _channel == key;
    final icon = key == 'whatsapp' ? LucideIcons.messageCircle : LucideIcons.mail;
    return InkWell(
      key: Key('fp-channel-$key'),
      borderRadius: BorderRadius.circular(16),
      onTap: () => setState(() {
        _channel = key;
        _errors.remove('waPhone');
      }),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        decoration: BoxDecoration(
          color: active ? PortalColors.blue.withValues(alpha: 0.07) : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: active ? PortalColors.blue : const Color(0xFFE2E8F0),
            width: active ? 2 : 1,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Icon(icon, size: 18, color: active ? PortalColors.blue : PortalColors.muted),
              const SizedBox(width: 8),
              Expanded(
                child: Text(label.tr,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w900,
                        color: active ? PortalColors.ink : PortalColors.body)),
              ),
            ]),
            const SizedBox(height: 4),
            Text(hint.tr, style: TextStyle(fontSize: 11.5, color: PortalColors.muted)),
          ],
        ),
      ),
    );
  }

  Widget _codeStep() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _title(
            LucideIcons.mailCheck,
            'Check your messages',
            _channel == 'whatsapp'
                ? 'If an account exists for {email}, a 6-digit code is on its way to its WhatsApp number. It expires in a few minutes.'.trf(
                    {'email': _email.text.trim()})
                : 'If an account exists for {email}, a 6-digit code is on its way to your email. It expires in a few minutes.'.trf(
                    {'email': _email.text.trim()})),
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
          child: TextButton(
            onPressed: _busy
                ? null
                : () => setState(() {
                      _step = 0;
                      _code.clear();
                      _errors.clear();
                    }),
            child: Text('Change method'.tr,
                style: const TextStyle(fontWeight: FontWeight.w800, color: PortalColors.muted)),
          ),
        ),
        if (_channel == 'email')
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

  Widget _passwordStep({bool sms = false}) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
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
        _button('Save new password', sms ? _resetSms : _reset, key: const Key('fp-reset')),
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

  // ── SMS method UI ───────────────────────────────────────────

  /// Email code | SMS code segmented control (web: the two method tabs).
  Widget _methodTabs() => Padding(
        padding: const EdgeInsets.only(bottom: 20),
        child: Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(16)),
          child: Row(children: [
            for (final (key, label) in [('email', 'Email code'), ('sms', 'SMS code')])
              Expanded(
                child: InkWell(
                  borderRadius: BorderRadius.circular(13),
                  onTap: () => setState(() {
                    _method = key;
                    _errors.clear();
                  }),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    padding: const EdgeInsets.symmetric(vertical: 11),
                    decoration: BoxDecoration(
                      color: _method == key ? Colors.white : Colors.transparent,
                      borderRadius: BorderRadius.circular(13),
                      boxShadow: _method == key
                          ? [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 6)]
                          : null,
                    ),
                    child: Text(
                      label.tr,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w900,
                        color: _method == key ? PortalColors.ink : PortalColors.muted,
                      ),
                    ),
                  ),
                ),
              ),
          ]),
        ),
      );

  /// 4-dot progress under the tabs (web: the SMS step dots).
  Widget _smsProgressDots() => Padding(
        padding: const EdgeInsets.only(bottom: 22),
        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          for (var s = 1; s <= 4; s++)
            AnimatedContainer(
              duration: const Duration(milliseconds: 250),
              margin: const EdgeInsets.symmetric(horizontal: 4),
              width: s == _smsStep ? 32 : 16,
              height: 6,
              decoration: BoxDecoration(
                color: s == _smsStep
                    ? PortalColors.blue
                    : (s < _smsStep ? PortalColors.emerald : const Color(0xFFE2E8F0)),
                borderRadius: BorderRadius.circular(99),
              ),
            ),
        ]),
      );

  /// Step 1 — registered phone number.
  Widget _smsPhoneStep() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _title(LucideIcons.smartphone, 'Recover Account', 'Enter your registered phone number'),
        _field('phone', _phone, 'Phone Number', '03001234567',
            keyboard: TextInputType.phone,
            formatters: [
              FilteringTextInputFormatter.allow(RegExp(r'[0-9+ ()-]')),
              LengthLimitingTextInputFormatter(17),
            ]),
        Padding(
          padding: const EdgeInsets.only(bottom: 18),
          child: Text(
            "We'll send a 6-digit code by SMS to the number registered on your account.".tr,
            style: const TextStyle(fontSize: 12.5, color: PortalColors.body, height: 1.4),
          ),
        ),
        _button(
          _secondsLeft > 0 ? 'Wait {n}s to resend'.trf({'n': _secondsLeft}) : 'Send SMS Code',
          _secondsLeft > 0 ? null : _sendSmsCode,
          key: const Key('fp-sms-send'),
        ),
      ]);

  /// Step 2 — the 6-digit SMS code.
  Widget _smsCodeStep() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _title(LucideIcons.shieldCheck, 'Verify Code',
            'Enter the 6-digit code sent by SMS to {phone}'.trf({'phone': _phone.text.trim()})),
        _field('smsCode', _smsCode, '6-Digit Code', '000000',
            keyboard: TextInputType.number,
            formatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
            align: TextAlign.center,
            style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900, letterSpacing: 8)),
        Padding(
          padding: const EdgeInsets.only(bottom: 16),
          child: Text('The code expires in 10 minutes.'.tr,
              style: const TextStyle(fontSize: 12.5, color: PortalColors.body)),
        ),
        _button('Verify Identity', _verifySmsCode, key: const Key('fp-sms-verify')),
        const SizedBox(height: 6),
        Center(
          child: TextButton(
            onPressed: _busy
                ? null
                : () {
                    _startSmsOver();
                    setState(() => _smsStep = 1);
                  },
            child: Text(
              _secondsLeft > 0
                  ? 'Didn’t get it? You can resend in {n}s'.trf({'n': _secondsLeft})
                  : 'Did not get the code? Change number or resend',
              style: const TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ]);

  /// Step 3 — confirm the account the code belongs to (web: Account Found).
  Widget _smsConfirmStep() {
    final info = _accountInfo;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _title(LucideIcons.user, 'Confirm Identity', 'Does this look like your account?'),
      Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 26),
        decoration: BoxDecoration(
          color: PortalColors.blue.withValues(alpha: 0.07),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: PortalColors.blue.withValues(alpha: 0.25)),
        ),
        child: Column(children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(color: PortalColors.blue.withValues(alpha: 0.15), shape: BoxShape.circle),
            child: const Icon(LucideIcons.user, size: 30, color: PortalColors.blue),
          ),
          const SizedBox(height: 12),
          Text('ACCOUNT FOUND'.tr,
              style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 1.4,
                  color: PortalColors.blue)),
          const SizedBox(height: 6),
          Text((info?.name ?? '').toUpperCase(),
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: PortalColors.ink)),
          const SizedBox(height: 4),
          Text(info?.email ?? '', style: const TextStyle(fontSize: 13.5, color: PortalColors.body)),
        ]),
      ),
      const SizedBox(height: 22),
      Row(children: [
        Expanded(
          child: OutlinedButton(
            onPressed: () {
              _startSmsOver();
              setState(() => _smsStep = 1);
            },
            style: OutlinedButton.styleFrom(
              foregroundColor: PortalColors.body,
              side: const BorderSide(color: Color(0xFFE2E8F0)),
              minimumSize: const Size(0, 54),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            ),
            child: Text('Try Again'.tr, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900)),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          flex: 2,
          child: _button(
            "Yes, It's Me",
            () => setState(() => _smsStep = 4),
            key: const Key('fp-sms-confirm'),
          ),
        ),
      ]),
    ]);
  }
}
