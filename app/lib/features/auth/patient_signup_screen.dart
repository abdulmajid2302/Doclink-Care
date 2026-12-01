import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import '../patient/data/patient_repository.dart';
import 'widgets/auth_shell.dart';
import '../../core/auth/google/google_auth.dart';
import '../../core/auth/google/google_button.dart';
import '../../core/l10n/app_lang.dart';
import '../../shared/widgets/legal_links.dart';
import '../../core/auth/apple/apple_auth.dart';

/// Patient registration. Mirrors `PatientSignup.jsx`: same fields, order,
/// wording, validation rules and password strength meter. A successful signup
/// signs the patient in and opens the dashboard, as on the web.
class PatientSignupScreen extends ConsumerStatefulWidget {
  const PatientSignupScreen({super.key});

  @override
  ConsumerState<PatientSignupScreen> createState() => _PatientSignupScreenState();
}

class _PatientSignupScreenState extends ConsumerState<PatientSignupScreen> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  bool _loading = false;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _email.dispose();
    _password.dispose();
    _confirm.dispose();
    super.dispose();
  }

  /// The web's `calculateStrength`: one point each for length ≥ 8, an
  /// uppercase letter, a lowercase letter, a digit and one of `@$!%*?&`.
  int get _strength {
    final pass = _password.text;
    var score = 0;
    if (pass.length >= 8) score++;
    if (RegExp('[A-Z]').hasMatch(pass)) score++;
    if (RegExp('[a-z]').hasMatch(pass)) score++;
    if (RegExp('[0-9]').hasMatch(pass)) score++;
    if (RegExp(r'[@$!%*?&]').hasMatch(pass)) score++;
    return score;
  }

  /// Digits only, at most 11, and it must start with 0 (local format).
  void _onPhoneChanged(String value) {
    var digits = value.replaceAll(RegExp(r'\D'), '');
    String? warning;
    if (value.trim().startsWith('+')) {
      warning = 'Please enter your number in local format (03XXXXXXXXX), without the country code';
      if (digits.startsWith('92')) digits = '0${digits.substring(2)}';
    } else if (digits.isNotEmpty && digits[0] != '0') {
      warning = 'Phone number must start with 0';
      digits = '';
    }
    if (digits.length > 11) digits = digits.substring(0, 11);
    if (digits != value) {
      _phone.value = TextEditingValue(
        text: digits,
        selection: TextSelection.collapsed(offset: digits.length),
      );
    }
    if (warning != null) showAuthMessage(context, warning);
  }

  /// The web's checks, in the same order and with the same messages.
  String? _validate() {
    if (_name.text.trim().length < 2) return 'Name must be at least 2 characters';
    if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(_email.text.trim())) {
      return 'Please enter a valid email address';
    }
    final phone = _phone.text.replaceAll(RegExp(r'\D'), '');
    if (phone.length != 11 || !phone.startsWith('0')) {
      return 'Please enter a complete 11-digit Pakistani phone number starting with 0';
    }
    if (_password.text.length < 6) return 'Password must be at least 6 characters long';
    if (_password.text != _confirm.text) return 'Passwords do not match';
    return null;
  }

  Future<void> _submit() async {
    if (_loading) return;
    final problem = _validate();
    if (problem != null) {
      showAuthMessage(context, problem);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);
    try {
      final res = await ref.read(patientRepositoryProvider).signup(
            name: _name.text,
            email: _email.text,
            phone: _phone.text,
            password: _password.text,
          );
      await ref.read(sessionProvider.notifier).startSession(
            role: UserRole.patient,
            response: res,
          );
      if (!mounted) return;
      showAuthMessage(context, 'Account created successfully!', error: false);
      context.go('/patient');
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      // The web maps "already exists" replies to these messages.
      var message = e.message;
      if (e.statusCode == 409) {
        final lower = message.toLowerCase();
        if (lower.contains('email')) {
          message = 'Email address is already in use';
        } else if (lower.contains('phone')) {
          message = 'Phone number is already in use';
        } else {
          message = 'User already exists with these details';
        }
      }
      showAuthMessage(context, message);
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
    final strength = _strength;
    final strengthColor = strength >= 5
        ? const Color(0xFF22C55E)
        : strength >= 3
            ? const Color(0xFFF97316)
            : const Color(0xFFEF4444);
    const gap = SizedBox(height: 13.6); // space-y-4

    return AuthShell(
      maxWidth: 550,
      secondBlob: const Color(0xFFDCFCE7), // green-100
      headerGap: 27.2, // mb-8
      title: TextSpan(
        children: [
          TextSpan(text: bidiStart + 'Join '.trRaw),
          TextSpan(text: 'Doc'.tr, style: TextStyle(color: AuthColors.brandGreen)),
          TextSpan(text: 'Link$bidiEnd', style: TextStyle(color: AuthColors.brandBlue)),
        ],
      ),
      subtitle: 'Create your healthcare profile'.tr,
      children: [
        AuthField(
          compact: true,
          label: 'Full Name'.tr,
          controller: _name,
          icon: LucideIcons.user,
          hint: 'John Doe'.tr,
          textInputAction: TextInputAction.next,
          autofillHints: const [AutofillHints.name],
        ),
        gap,
        AuthField(
          compact: true,
          label: 'Phone (11 Digits)'.tr,
          controller: _phone,
          icon: LucideIcons.phone,
          hint: '03XXXXXXXXX'.tr,
          keyboardType: TextInputType.phone,
          textInputAction: TextInputAction.next,
          onChanged: _onPhoneChanged,
        ),
        gap,
        // `text-[10px] text-blue-500 font-bold uppercase tracking-wider` + note
        Padding(
          padding: EdgeInsets.only(left: 3.4, bottom: 6.8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'VERIFICATION REQUIRED'.tr,
                style: TextStyle(
                  fontFamily: 'Inter',
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.5,
                  color: AuthColors.blue500,
                ),
              ),
              SizedBox(height: 3.4),
              Text(
                'Please use an email address that is currently in use by you.'.tr,
                style: TextStyle(
                  fontFamily: 'Inter',
                  fontSize: 11,
                  fontWeight: FontWeight.w500,
                  color: AuthColors.gray400,
                ),
              ),
            ],
          ),
        ),
        AuthField(
          compact: true,
          label: 'Email'.tr,
          controller: _email,
          icon: LucideIcons.mail,
          hint: 'email@example.com'.tr,
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.next,
          autofillHints: const [AutofillHints.email],
        ),
        gap,
        AuthField(
          compact: true,
          label: 'Password'.tr,
          controller: _password,
          icon: LucideIcons.lock,
          hint: 'Enter your password'.tr,
          obscure: _obscurePassword,
          onToggleObscure: () => setState(() => _obscurePassword = !_obscurePassword),
          textInputAction: TextInputAction.next,
          autofillHints: const [AutofillHints.newPassword],
          onChanged: (_) => setState(() {}),
        ),
        if (_password.text.isNotEmpty) ...[
          const SizedBox(height: 6.8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'SECURITY STRENGTH'.tr,
                style: TextStyle(
                  fontFamily: 'Inter',
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.5,
                  color: AuthColors.gray400,
                ),
              ),
              Text(
                (strength >= 5 ? 'STRONG' : strength >= 3 ? 'MODERATE' : 'WEAK').tr,
                style: TextStyle(
                  fontFamily: 'Inter',
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.5,
                  color: strengthColor,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6.8),
          // five `h-1.5 rounded-full` segments with `gap-1.5`
          Row(
            children: [
              for (var level = 1; level <= 5; level++) ...[
                if (level > 1) const SizedBox(width: 5.1),
                Expanded(
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 500),
                    height: 5.1,
                    decoration: BoxDecoration(
                      color: level <= strength ? strengthColor : AuthColors.gray100,
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ],
        gap,
        AuthField(
          compact: true,
          label: 'Confirm Password'.tr,
          controller: _confirm,
          icon: LucideIcons.shieldCheck,
          hint: 'Repeat your password'.tr,
          obscure: _obscureConfirm,
          onToggleObscure: () => setState(() => _obscureConfirm = !_obscureConfirm),
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => _submit(),
        ),
        const SizedBox(height: 13.6 + 13.6), // space-y-4 + mt-4
        AuthSubmitButton(
          label: 'Create Account'.tr,
          loading: _loading,
          verticalPadding: 17, // py-5
          onPressed: _submit,
        ),
        if (GoogleAuth.isConfigured || AppleAuth.isAvailable) _googleSection(),
        const SizedBox(height: 18),
        const LegalAgreementText(),
        const SizedBox(height: 18),
        AuthFooterLink(
          prompt: 'Already have an account?',
          linkLabel: 'Sign In'.tr,
          fontSize: 11.9, // text-sm
          onTap: () => context.go('/patient/login'),
        ),
      ],
    );
  }
}
