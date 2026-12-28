import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:app/shared/icons/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import 'widgets/auth_shell.dart';
import '../../core/auth/google/google_auth.dart';
import '../../core/auth/new_device_prompt.dart';
import '../../core/auth/google/google_button.dart';
import '../../core/l10n/app_lang.dart';
import '../../shared/widgets/legal_links.dart';
import '../../core/auth/apple/apple_auth.dart';

/// Patient sign-in. Mirrors `PatientLogin.jsx`: same layout, wording and
/// validation messages, plus the web's "Continue with Google".
class PatientLoginScreen extends ConsumerStatefulWidget {
  const PatientLoginScreen({super.key});

  @override
  ConsumerState<PatientLoginScreen> createState() => _PatientLoginScreenState();
}

class _PatientLoginScreenState extends ConsumerState<PatientLoginScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;
  bool _loading = false;
  String? _emailError;
  String? _passwordError;

  @override
  void initState() {
    super.initState();
    // Explain an involuntary sign-out (expired session, suspended account…).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final notice = ref.read(sessionProvider.notifier).takeNotice();
      if (notice != null) showAuthMessage(context, notice);
    });
  }

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  /// The web's rules and messages.
  bool _validate() {
    final email = _email.text.trim();
    final password = _password.text;
    String? emailError;
    String? passwordError;

    if (email.isEmpty) {
      emailError = 'Email address is required';
    } else if (!RegExp(r'\S+@\S+\.\S+').hasMatch(email)) {
      emailError = 'Please enter a valid email address';
    }
    if (password.isEmpty) {
      passwordError = 'Password is required';
    } else if (password.length < 6) {
      passwordError = 'Password must be at least 6 characters';
    }

    setState(() {
      _emailError = emailError;
      _passwordError = passwordError;
    });
    return emailError == null && passwordError == null;
  }

  Future<void> _submit() async {
    if (_loading || !_validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);
    try {
      final challenge = await ref.read(sessionProvider.notifier).loginPatient(
            email: _email.text,
            password: _password.text,
          );
      if (!mounted) return;
      if (challenge != null) {
        final ok = await confirmNewDevice(context, ref, challenge);
        if (!mounted) return;
        if (!ok) {
          setState(() => _loading = false);
          return;
        }
      }
      final name = ref.read(sessionProvider).userName;
      showAuthMessage(context, 'Welcome back, {name}!'.trf({'name': name.isEmpty ? 'Patient'.tr : name}), error: false);
      context.go('/patient');
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      showAuthMessage(context, e.message);
    }
  }

  bool _googleBusy = false;

  Future<void> _google(String idToken) async {
    if (_googleBusy) return;
    setState(() => _googleBusy = true);
    try {
      await ref.read(sessionProvider.notifier).loginPatientWithGoogle(idToken);
      if (!mounted) return;
      final name = ref.read(sessionProvider).userName;
      showAuthMessage(context, 'Welcome, {name}!'.trf({'name': name.isEmpty ? 'Patient'.tr : name}), error: false);
      context.go('/patient');
    } on ApiException catch (e) {
      if (!mounted) return;
      showAuthMessage(context, e.message);
    } finally {
      if (mounted) setState(() => _googleBusy = false);
    }
  }

  void _afterApple() {
    final name = ref.read(sessionProvider).userName;
    showAuthMessage(context, 'Welcome, {name}!'.trf({'name': name.isEmpty ? 'Patient'.tr : name}), error: false);
    context.go('/patient');
  }

  Widget _googleSection() => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const SizedBox(height: 17),
          Row(children: [
            Expanded(child: Divider(color: Color(0xFFE5E7EB))),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: 10),
              child: Text('OR'.tr,
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, color: Color(0xFF9CA3AF), letterSpacing: 1.5)),
            ),
            Expanded(child: Divider(color: Color(0xFFE5E7EB))),
          ]),
          const SizedBox(height: 14),
          if (AppleAuth.isAvailable) ...[
            AppleSignInButton(onSignedIn: _afterApple, onError: (m) => showAuthMessage(context, m)),
            if (GoogleAuth.isConfigured) const SizedBox(height: 10),
          ],
          if (!GoogleAuth.isConfigured)
            const SizedBox.shrink()
          else if (_googleBusy)
            const Center(
              child: SizedBox(
                height: 44,
                child: Padding(padding: EdgeInsets.all(10), child: CircularProgressIndicator(strokeWidth: 2)),
              ),
            )
          else
            GoogleSignInButton(onIdToken: _google, onError: (m) => showAuthMessage(context, m)),
        ],
      );

  @override
  Widget build(BuildContext context) {
    return AuthShell(
      title: TextSpan(
        children: [
          TextSpan(text: bidiStart + 'Patient'.trRaw, style: TextStyle(color: AuthColors.brandBlue)),
          TextSpan(text: ' Login'.trRaw + bidiEnd),
        ],
      ),
      subtitle: 'Secure Healthcare Gateway'.tr,
      children: [
        AutofillGroup(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              AuthField(
                label: 'Email Address'.tr,
                controller: _email,
                icon: LucideIcons.mail,
                hint: 'name@example.com'.tr,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                autofillHints: const [AutofillHints.email],
                errorText: _emailError,
                onChanged: (_) {
                  if (_emailError != null) setState(() => _emailError = null);
                },
              ),
              const SizedBox(height: 17), // space-y-5
              AuthField(
                label: 'Password'.tr,
                controller: _password,
                icon: LucideIcons.lock,
                hint: '••••••••',
                obscure: _obscure,
                onToggleObscure: () => setState(() => _obscure = !_obscure),
                textInputAction: TextInputAction.done,
                autofillHints: const [AutofillHints.password],
                errorText: _passwordError,
                onChanged: (_) {
                  if (_passwordError != null) setState(() => _passwordError = null);
                },
                onSubmitted: (_) => _submit(),
                // `text-xs font-bold text-blue-600`
                labelTrailing: InkWell(
                  onTap: () => context.push('/forgot-password'),
                  child: Text(
                    'Forgot?'.tr,
                    style: TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 10.2,
                      fontWeight: FontWeight.w700,
                      color: AuthColors.blue600,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 17),
        AuthSubmitButton(label: 'Sign In'.tr, loading: _loading, onPressed: _submit),
        if (GoogleAuth.isConfigured || AppleAuth.isAvailable) _googleSection(),
        const SizedBox(height: 18),
        const LegalAgreementText(),
        const SizedBox(height: 18),
        AuthFooterLink(
          prompt: "Don't have an account?",
          linkLabel: 'Create Account'.tr,
          onTap: () => context.go('/patient/signup'),
        ),
        const SizedBox(height: 8),
        Center(
          child: TextButton(
            onPressed: () => context.go('/patient'),
            child: Text(
              'Browse doctors as guest'.tr,
              style: TextStyle(
                fontFamily: 'Inter',
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: AuthColors.gray500,
              ),
            ),
          ),
        ),
      ],
    );
  }
}
