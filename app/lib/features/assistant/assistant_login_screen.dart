import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/auth/session.dart';
import '../../core/constants/app_colors.dart';
import '../../core/network/api_exception.dart';
import '../../core/constants/app_dimensions.dart';
import '../../shared/widgets/doclink_logo.dart';
import '../../shared/widgets/gradient_button.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../core/auth/new_device_prompt.dart';
import '../../shared/widgets/glass_card.dart';
import '../../core/l10n/app_lang.dart';

class AssistantLoginScreen extends ConsumerStatefulWidget {
  const AssistantLoginScreen({super.key});

  @override
  ConsumerState<AssistantLoginScreen> createState() => _AssistantLoginScreenState();
}

class _AssistantLoginScreenState extends ConsumerState<AssistantLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    // Explain an involuntary sign-out (expired session, inactivity…).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final notice = ref.read(sessionProvider.notifier).takeNotice();
      if (notice != null) _show(notice);
    });
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _show(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: AppColors.emergency),
    );
  }

  Future<void> _submit() async {
    if (_loading || !_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);
    try {
      final challenge = await ref.read(sessionProvider.notifier).loginAssistant(
            email: _emailController.text,
            password: _passwordController.text,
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
      context.go('/assistant/home');
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      _show(e.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // Web: `bg-slate-950` (always dark, no light variant)
      backgroundColor: AppColors.backgroundDark,
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(
          color: AppColors.backgroundDark,
        ),
        child: Stack(
          children: [
            Positioned(
              top: -100,
              left: -100,
              child: Container(
                width: 300,
                height: 300,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      // Web: `bg-[#7ed957]/5`
                      AppColors.secondary.withValues(alpha: 0.05),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),
            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(AppDimensions.paddingXxl),
                child: GlassCard(
                  // Web card: `bg-slate-900/60 border-slate-800 rounded-[2rem]
                  // p-8 shadow-2xl`
                  backgroundColor: AppColors.slate900.withValues(alpha: 0.6),
                  borderColor: AppColors.slate800,
                  borderRadius: AppDimensions.radiusCardLg,
                  padding: const EdgeInsets.all(27.2),
                  boxShadow: AppColors.shadowModal,
                  child: Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        // Web: `w-16 h-16 rounded-2xl bg-slate-900 border
                        // border-slate-800 shadow-lg mb-4` (54.4px)
                        const DocLinkLogo(size: 54.4),
                        const SizedBox(height: 13.6),
                        // Web: `text-2xl font-black tracking-tight text-white`
                        RichText(
                          text: TextSpan(
                            children: [
                              TextSpan(
                                text: bidiStart + 'Assistant '.trRaw,
                                style: TextStyle(
                                    fontSize: 20.4,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: -0.51,
                                    color: Colors.white),
                              ),
                              TextSpan(
                                text: 'Login'.trRaw + bidiEnd,
                                style: TextStyle(
                                    fontSize: 20.4,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: -0.51,
                                    color: AppColors.primary),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 3.4),
                        // Web: `text-xs text-slate-400 mt-1 uppercase
                        // tracking-widest font-black`
                        Text('Clinic Desk Access'.tr.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 10.2,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.02,
                                color: AppColors.slate400)),
                        const SizedBox(height: 27.2),
                        // Web: label `text-[10px] font-black text-slate-400
                        // uppercase tracking-widest`; input `pl-11 pr-4
                        // py-3.5 bg-slate-950/60 border-slate-800 rounded-xl
                        // text-white placeholder-slate-600`
                        CustomTextField(
                          label: 'Email'.tr,
                          prefixIcon: LucideIcons.mail,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.0,
                            color: AppColors.slate400,
                          ),
                          radius: AppDimensions.radiusXl,
                          iconSize: 16,
                          fillColor: AppColors.slate950.withValues(alpha: 0.6),
                          borderColor: AppColors.slate800,
                          focusColor: AppColors.primary.withValues(alpha: 0.5),
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 11.9),
                          inputStyle: const TextStyle(
                            fontSize: 11.9,
                            color: Colors.white,
                          ),
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                        ),
                        const SizedBox(height: 13.6),
                        CustomTextField(
                          label: 'Password'.tr,
                          prefixIcon: LucideIcons.lock,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.0,
                            color: AppColors.slate400,
                          ),
                          radius: AppDimensions.radiusXl,
                          iconSize: 16,
                          fillColor: AppColors.slate950.withValues(alpha: 0.6),
                          borderColor: AppColors.slate800,
                          focusColor: AppColors.primary.withValues(alpha: 0.5),
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 11.9),
                          inputStyle: const TextStyle(
                            fontSize: 11.9,
                            color: Colors.white,
                          ),
                          obscureText: _obscurePassword,
                          controller: _passwordController,
                          suffixIcon: IconButton(
                            icon: Icon(
                                _obscurePassword
                                    ? LucideIcons.eyeOff
                                    : LucideIcons.eye,
                                size: 16,
                                color: AppColors.slate500),
                            onPressed: () =>
                                setState(() => _obscurePassword = !_obscurePassword),
                          ),
                        ),
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: () => context.push('/forgot-password?role=assistant'),
                            child: Text('Forgot password?'.tr,
                                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.primary)),
                          ),
                        ),
                        const SizedBox(height: 8),
                        // Web: `bg-[#38b6ff] py-3.5 rounded-xl text-xs
                        // uppercase tracking-widest font-black shadow-lg
                        // shadow-[#38b6ff]/10 mt-6`
                        GradientButton(
                          text: 'Sign In'.tr,
                          height: 37.4,
                          borderRadius: AppDimensions.radiusXl,
                          gradient: const LinearGradient(
                            colors: [AppColors.primary, AppColors.primary],
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primary.withValues(alpha: 0.1),
                              blurRadius: 15,
                              spreadRadius: -3,
                              offset: const Offset(0, 10),
                            ),
                            BoxShadow(
                              color: AppColors.primary.withValues(alpha: 0.1),
                              blurRadius: 6,
                              spreadRadius: -4,
                              offset: const Offset(0, 4),
                            ),
                          ],
                          isLoading: _loading,
                          onPressed: _submit,
                        ),
                        const SizedBox(height: 20.4),
                        // Web patient portal card: `mt-6 p-5 rounded-2xl
                        // border-2 border-slate-800 bg-slate-900/40`,
                        // title `text-sm font-black text-white`
                        TextButton(
                          onPressed: () => context.go('/patient'),
                          style: TextButton.styleFrom(
                            // Web: `p-5` + text-sm line (17 + 17 + 17 = 51)
                            minimumSize: const Size(double.infinity, 51),
                            padding: const EdgeInsets.all(17),
                            backgroundColor:
                                AppColors.slate900.withValues(alpha: 0.4),
                            side: const BorderSide(
                                color: AppColors.slate800, width: 2),
                            shape: RoundedRectangleBorder(
                              borderRadius:
                                  BorderRadius.circular(AppDimensions.radiusXxl),
                            ),
                          ),
                          child: Text(
                            'Continue as Patient'.tr,
                            style: TextStyle(
                              fontSize: 11.9,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
