import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/l10n/app_lang.dart';
import '../../core/network/api_exception.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/portal_ui.dart';
import 'admin_repository.dart';

/// Creates a master-panel account (web: AdminSignup.jsx) — name, email,
/// password and the server's admin secret key.
class AdminSignupScreen extends ConsumerStatefulWidget {
  const AdminSignupScreen({super.key});

  @override
  ConsumerState<AdminSignupScreen> createState() => _AdminSignupScreenState();
}

class _AdminSignupScreenState extends ConsumerState<AdminSignupScreen> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _secret = TextEditingController();

  bool _hide = true;
  bool _busy = false;
  String? _error;
  String? _success;

  @override
  void dispose() {
    for (final c in [_name, _email, _password, _secret]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (_name.text.trim().isEmpty ||
        _email.text.trim().isEmpty ||
        _password.text.isEmpty ||
        _secret.text.trim().isEmpty) {
      setState(() => _error = 'Fill in every field, including the security key.');
      return;
    }
    if (_password.text.length < 6) {
      setState(() => _error = 'Password must be at least 6 characters.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
      _success = null;
    });
    try {
      await ref.read(adminRepositoryProvider).signup(
            name: _name.text,
            email: _email.text,
            password: _password.text,
            secretKey: _secret.text.trim(),
          );
      if (!mounted) return;
      setState(() {
        _busy = false;
        _success = 'Admin account created! Redirecting to sign in…';
      });
      await Future<void>.delayed(const Duration(milliseconds: 1600));
      if (mounted) context.go('/master-panel/login');
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _busy = false;
          _error = e.message;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PortalColors.page,
      body: SafeArea(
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
                      onPressed: () => context.go('/master-panel/login'),
                      icon: const Icon(LucideIcons.arrowLeft, size: 18),
                      style: TextButton.styleFrom(foregroundColor: PortalColors.body),
                      label: Text('Back to sign in'.tr,
                          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                    ),
                  ),
                  const SizedBox(height: 4),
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
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(children: [
                          Container(
                            width: 46,
                            height: 46,
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                  colors: [PortalColors.green, PortalColors.blue]),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Icon(LucideIcons.shieldCheck,
                                color: Colors.white, size: 23),
                          ),
                          const SizedBox(width: 12),
                          const Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Admin Signup',
                                    style: TextStyle(
                                        fontSize: 21, fontWeight: FontWeight.w900, color: PortalColors.ink)),
                                Text('Master panel account creation',
                                    style: TextStyle(fontSize: 13, color: PortalColors.body)),
                              ],
                            ),
                          ),
                        ]),
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: PortalColors.amber.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: PortalColors.amber.withValues(alpha: 0.35)),
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(LucideIcons.shield, size: 16, color: PortalColors.amber),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'Note: Admin creation requires a security key.'.tr,
                                  style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700,
                                      color: Color(0xFF92400E),
                                      height: 1.4),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 18),
                        CustomTextField(
                          label: 'Full Name'.tr,
                          controller: _name,
                          prefixIcon: LucideIcons.user,
                          keyboardType: TextInputType.name,
                        ),
                        const SizedBox(height: 14),
                        CustomTextField(
                          label: 'Email'.tr,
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
                          hint: 'At least 6 characters',
                          suffixIcon: IconButton(
                            tooltip: _hide ? 'Show password' : 'Hide password',
                            icon: Icon(_hide ? LucideIcons.eye : LucideIcons.eyeOff, size: 18),
                            onPressed: () => setState(() => _hide = !_hide),
                          ),
                        ),
                        const SizedBox(height: 14),
                        CustomTextField(
                          label: 'Security Key'.tr,
                          controller: _secret,
                          prefixIcon: LucideIcons.keyRound,
                          hint: 'Provided by the server owner',
                        ),
                        if (_error != null) ...[
                          const SizedBox(height: 14),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                            decoration: BoxDecoration(
                              color: PortalColors.red.withValues(alpha: 0.09),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: PortalColors.red.withValues(alpha: 0.3)),
                            ),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Icon(LucideIcons.circleX, size: 17, color: PortalColors.red),
                                const SizedBox(width: 9),
                                Expanded(
                                  child: Text(_error!,
                                      style: const TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w700,
                                          color: PortalColors.red)),
                                ),
                              ],
                            ),
                          ),
                        ],
                        if (_success != null) ...[
                          const SizedBox(height: 14),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                            decoration: BoxDecoration(
                              color: PortalColors.emerald.withValues(alpha: 0.09),
                              borderRadius: BorderRadius.circular(14),
                              border:
                                  Border.all(color: PortalColors.emerald.withValues(alpha: 0.3)),
                            ),
                            child: Row(
                              children: [
                                const Icon(LucideIcons.circleCheck, size: 17, color: PortalColors.emerald),
                                const SizedBox(width: 9),
                                Expanded(
                                  child: Text(_success!,
                                      style: const TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w700,
                                          color: PortalColors.emerald)),
                                ),
                              ],
                            ),
                          ),
                        ],
                        const SizedBox(height: 20),
                        SizedBox(
                          height: 54,
                          child: FilledButton(
                            key: const Key('admin-signup'),
                            style: FilledButton.styleFrom(
                              backgroundColor: PortalColors.emerald,
                              shape:
                                  RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                            ),
                            onPressed: _busy ? null : _submit,
                            child: _busy
                                ? const SizedBox(
                                    width: 22,
                                    height: 22,
                                    child: CircularProgressIndicator(
                                        strokeWidth: 2.5, color: Colors.white),
                                  )
                                : Text('CREATE ADMIN ACCOUNT'.tr,
                                    style: const TextStyle(
                                        fontSize: 14.5,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: 0.8)),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Center(
                          child: TextButton(
                            onPressed: () => context.go('/master-panel/login'),
                            child: Text('Already have an account? Sign in'.tr,
                                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                          ),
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
  }
}
