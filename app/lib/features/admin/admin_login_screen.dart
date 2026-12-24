import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_repository.dart';

/// Master-panel sign-in (web: AdminLogin.jsx) — credentials first, then the
/// two-factor step when the admin account has MFA enabled.
class AdminLoginScreen extends ConsumerStatefulWidget {
  const AdminLoginScreen({super.key});

  @override
  ConsumerState<AdminLoginScreen> createState() => _AdminLoginScreenState();
}

class _AdminLoginScreenState extends ConsumerState<AdminLoginScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _mfaCode = TextEditingController();
  final _backupCode = TextEditingController();
  final _mfaSecret = TextEditingController();

  AdminMfaChallenge? _challenge;
  bool _useBackup = false;
  bool _showManualSecret = false;
  bool _hide = true;
  bool _busy = false;
  String? _error;
  String? _success;

  @override
  void initState() {
    super.initState();
    // The web clears stale session cookies when this screen mounts.
    ref.read(adminRepositoryProvider).clearSession();
  }

  @override
  void dispose() {
    for (final c in [_email, _password, _mfaCode, _backupCode, _mfaSecret]) {
      c.dispose();
    }
    super.dispose();
  }

  void _setMessage({String? error, String? success}) {
    _error = error;
    _success = success;
  }

  Future<void> _submit() async {
    if (_email.text.trim().isEmpty || _password.text.isEmpty) {
      setState(() => _setMessage(error: 'Enter your email and password.'));
      return;
    }
    setState(() {
      _busy = true;
      _setMessage();
    });
    try {
      final challenge = await ref.read(sessionProvider.notifier).loginAdmin(
            email: _email.text,
            password: _password.text,
          );
      if (!mounted) return;
      if (challenge != null) {
        setState(() {
          _challenge = challenge;
          _busy = false;
          _setMessage();
        });
        return;
      }
      setState(() {
        _busy = false;
        _setMessage(success: 'Welcome back!');
      });
      context.go(UserRole.admin.homeRoute);
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _setMessage(error: e.message);
        });
      }
    }
  }

  Future<void> _verifyMfa() async {
    final challenge = _challenge;
    if (challenge == null) return;
    final code = _mfaCode.text.trim();
    final backup = _backupCode.text.trim();
    if (!_useBackup && code.length != 6) {
      setState(() => _setMessage(error: 'Enter the 6-digit code from your authenticator app.'));
      return;
    }
    if (_useBackup && backup.isEmpty) {
      setState(() => _setMessage(error: 'Enter one of your backup codes.'));
      return;
    }
    setState(() {
      _busy = true;
      _setMessage();
    });
    try {
      await ref.read(sessionProvider.notifier).verifyAdminMfa(
            mfaToken: challenge.mfaToken,
            code: _useBackup ? null : code,
            backupCode: _useBackup ? backup : null,
            mfaSecret: _showManualSecret && !_useBackup ? _mfaSecret.text.trim() : null,
          );
      if (!mounted) return;
      setState(() {
        _busy = false;
        _setMessage(success: 'Verified! Opening the dashboard…');
      });
      context.go(UserRole.admin.homeRoute);
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _setMessage(error: e.message);
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PortalColors.page,
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFFEAFBF3), PortalColors.page, PortalColors.page],
            stops: [0, 0.16, 1],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 470),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Align(
                      alignment: Alignment.centerLeft,
                      child: TextButton.icon(
                        onPressed: () => context.go('/patient'),
                        icon: const Icon(LucideIcons.arrowLeft, size: 18),
                        style: TextButton.styleFrom(foregroundColor: PortalColors.body),
                        label: Text('Back to Home'.tr,
                            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                      ),
                    ),
                    const SizedBox(height: 8),
                    const _Header(),
                    const SizedBox(height: 24),
                    Container(
                      padding: const EdgeInsets.fromLTRB(26, 30, 26, 30),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(32),
                        boxShadow: [
                          BoxShadow(
                            color: PortalColors.ink.withValues(alpha: 0.07),
                            blurRadius: 30,
                            offset: const Offset(0, 14),
                          ),
                        ],
                      ),
                      child: _challenge == null ? _credentialsStep() : _mfaStep(),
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

  // ── Step 1: email + password ────────────────────────────────

  Widget _credentialsStep() => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Secure Access',
              style: TextStyle(fontSize: 21, fontWeight: FontWeight.w900, color: PortalColors.ink)),
          const SizedBox(height: 5),
          Text('Enter your administrative credentials'.tr,
              style: const TextStyle(fontSize: 14, color: PortalColors.body)),
          const SizedBox(height: 20),
          CustomTextField(
            label: 'Access Email'.tr,
            controller: _email,
            prefixIcon: LucideIcons.mail,
            keyboardType: TextInputType.emailAddress,
          ),
          const SizedBox(height: 14),
          CustomTextField(
            label: 'Password'.tr,
            controller: _password,
            prefixIcon: LucideIcons.lock,
            obscureText: _hide,
            suffixIcon: IconButton(
              tooltip: _hide ? 'Show password' : 'Hide password',
              icon: Icon(_hide ? LucideIcons.eye : LucideIcons.eyeOff, size: 18),
              onPressed: () => setState(() => _hide = !_hide),
            ),
          ),
          if (_error != null || _success != null) ...[
            const SizedBox(height: 14),
            _Message(error: _error, success: _success),
          ],
          const SizedBox(height: 20),
          SizedBox(
            height: 54,
            child: FilledButton(
              key: const Key('admin-signin'),
              style: FilledButton.styleFrom(
                backgroundColor: PortalColors.ink,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              onPressed: _busy ? null : _submit,
              child: _busy
                  ? const SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white),
                    )
                  : Text('SIGN IN'.tr,
                      style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w900, letterSpacing: 1)),
            ),
          ),
          const SizedBox(height: 8),
          Center(
            child: TextButton(
              onPressed: () => context.go('/master-panel/signup'),
              child: Text('Create an admin account'.tr,
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
            ),
          ),
        ],
      );

  // ── Step 2: two-factor ──────────────────────────────────────

  Widget _mfaStep() {
    final manual = _showManualSecret && !_useBackup;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: PortalColors.blue.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            child: const Icon(LucideIcons.shieldCheck, color: PortalColors.blue, size: 22),
          ),
          const SizedBox(width: 12),
          const Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Two-Factor Auth',
                    style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                Text('The password was correct — one more check',
                    style: TextStyle(fontSize: 12.5, color: PortalColors.body)),
              ],
            ),
          ),
        ]),
        const SizedBox(height: 14),
        Text(_challenge?.message ?? '',
            style: const TextStyle(fontSize: 13, color: PortalColors.body, height: 1.45)),
        const SizedBox(height: 18),
        if (_useBackup)
          CustomTextField(
            label: 'Backup Code'.tr,
            controller: _backupCode,
            prefixIcon: LucideIcons.keyRound,
            hint: 'e.g. 4f9c-2ab1',
          )
        else ...[
          CustomTextField(
            label: 'Authenticator Code'.tr,
            controller: _mfaCode,
            prefixIcon: LucideIcons.shieldCheck,
            hint: '000000',
            keyboardType: TextInputType.number,
            inputStyle: const TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w900,
              letterSpacing: 10,
            ),
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 22),
          ),
          TextButton(
            onPressed: () => setState(() => _showManualSecret = !_showManualSecret),
            child: Text(
              (_showManualSecret ? 'Hide manual secret entry' : 'Enter MFA secret manually').tr,
              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800),
            ),
          ),
          if (manual) ...[
            CustomTextField(
              label: 'Authenticator Secret'.tr,
              controller: _mfaSecret,
              prefixIcon: LucideIcons.keyRound,
              hint: 'JBSWY3DPEHPK3PXP',
            ),
            const SizedBox(height: 8),
          ],
        ],
        if (_error != null || _success != null) ...[
          const SizedBox(height: 12),
          _Message(error: _error, success: _success),
        ],
        const SizedBox(height: 18),
        SizedBox(
          height: 54,
          child: FilledButton(
            key: const Key('admin-mfa-verify'),
            style: FilledButton.styleFrom(
              backgroundColor: PortalColors.ink,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            ),
            onPressed: _busy ? null : _verifyMfa,
            child: _busy
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white),
                  )
                : Text('VERIFY & SIGN IN'.tr,
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, letterSpacing: 1)),
          ),
        ),
        const SizedBox(height: 6),
        Center(
          child: TextButton(
            onPressed: _busy
                ? null
                : () => setState(() {
                      _useBackup = !_useBackup;
                      _showManualSecret = false;
                      _setMessage();
                    }),
            child: Text(
              (_useBackup ? 'Use an authenticator code instead' : 'Use a backup code instead').tr,
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
            ),
          ),
        ),
        Center(
          child: TextButton(
            onPressed: _busy
                ? null
                : () => setState(() {
                      _challenge = null;
                      _useBackup = false;
                      _showManualSecret = false;
                      _mfaCode.clear();
                      _backupCode.clear();
                      _setMessage();
                    }),
            child: Text('Back to sign in'.tr,
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
          ),
        ),
      ],
    );
  }
}

// ── Shared bits ──────────────────────────────────────────────────

class _Header extends StatelessWidget {
  const _Header();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          width: 70,
          height: 70,
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [PortalColors.green, PortalColors.blue]),
            borderRadius: BorderRadius.circular(22),
            boxShadow: [
              BoxShadow(
                color: PortalColors.blue.withValues(alpha: 0.3),
                blurRadius: 18,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: const Icon(LucideIcons.shield, color: Colors.white, size: 34),
        ),
        const SizedBox(height: 14),
        RichText(
          text: const TextSpan(children: [
            TextSpan(
              text: 'Admin ',
              style: TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: PortalColors.ink),
            ),
            TextSpan(
              text: 'Portal',
              style: TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: PortalColors.blue),
            ),
          ]),
        ),
        const SizedBox(height: 6),
        Text(
          'SYSTEM INFRASTRUCTURE & CONTROL'.tr,
          style: const TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w900,
            letterSpacing: 2,
            color: PortalColors.muted,
          ),
        ),
      ],
    );
  }
}

class _Message extends StatelessWidget {
  const _Message({this.error, this.success});

  final String? error;
  final String? success;

  @override
  Widget build(BuildContext context) {
    final isError = error != null;
    final color = isError ? PortalColors.red : PortalColors.emerald;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.09),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(isError ? LucideIcons.circleX : LucideIcons.circleCheck,
              size: 17, color: color),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              (isError ? error! : success!),
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: color),
            ),
          ),
        ],
      ),
    );
  }
}
