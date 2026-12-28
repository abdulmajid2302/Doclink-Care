import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/auth/session.dart';
import '../../core/network/api_exception.dart';
import 'package:app/shared/icons/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_strings.dart';
import '../../core/constants/app_dimensions.dart';
import '../../shared/widgets/doclink_logo.dart';
import '../../shared/widgets/gradient_button.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../core/auth/new_device_prompt.dart';
import '../../shared/widgets/glass_card.dart';
import '../../core/l10n/app_lang.dart';

class DoctorLoginScreen extends ConsumerStatefulWidget {
  const DoctorLoginScreen({super.key});

  @override
  ConsumerState<DoctorLoginScreen> createState() => _DoctorLoginScreenState();
}

class _DoctorLoginScreenState extends ConsumerState<DoctorLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    // Explain an involuntary sign-out (expired session, suspended account…).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final notice = ref.read(sessionProvider.notifier).takeNotice();
      if (notice != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(notice.tr), backgroundColor: AppColors.emergency),
        );
      }
    });
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: BoxDecoration(
          // Web: `bg-[#f8fafc] dark:bg-slate-950` (flat)
          color: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
        ),
        child: Stack(
          children: [
            // Decorative blurs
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
                      AppColors.secondary.withValues(alpha: 0.08),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),
            Positioned(
              bottom: -100,
              right: -100,
              child: Container(
                width: 300,
                height: 300,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      AppColors.primary.withValues(alpha: 0.06),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),

            // Content
            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(AppDimensions.paddingXxl),
                child: GlassCard(
                  // Web card: `bg-white/80 dark:bg-slate-900/80 p-8
                  // rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)]
                  // dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)]
                  // border border-white/20 dark:border-slate-800/50`
                  backgroundColor: isDark
                      ? AppColors.cardDark.withValues(alpha: 0.8)
                      : Colors.white.withValues(alpha: 0.8),
                  borderRadius: AppDimensions.radiusModal,
                  padding: const EdgeInsets.all(27.2),
                  borderColor: isDark
                      ? AppColors.slate800.withValues(alpha: 0.5)
                      : Colors.white.withValues(alpha: 0.2),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.05),
                      blurRadius: 50,
                      offset: const Offset(0, 20),
                    ),
                  ],
                  child: Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        // Logo — web: `w-20 h-20 rounded-[2rem] shadow-xl mb-6` (68px)
                        const DocLinkLogo(size: 68),
                        const SizedBox(height: 20.4),

                        // Title — web: `text-3xl font-black tracking-tight mb-1`
                        RichText(
                          text: TextSpan(
                            children: [
                              TextSpan(
                                text: bidiStart + 'Doctor '.trRaw,
                                style: TextStyle(
                                  fontSize: 25.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.64,
                                  color: AppColors.secondary,
                                ),
                              ),
                              TextSpan(
                                text: 'Login'.trRaw + bidiEnd,
                                style: TextStyle(
                                  fontSize: 25.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.64,
                                  color: isDark
                                      ? AppColors.textDarkPrimary
                                      : AppColors.textPrimary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 3.4),

                        // Subtitle — web: `text-[10px] font-black text-[#38b6ff]
                        // uppercase tracking-[0.2em]`
                        Text(
                          AppStrings.secureGateway.toUpperCase(),
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 2.0,
                            color: AppColors.primary,
                          ),
                        ),
                        const SizedBox(height: 27.2),

                        // Email
                        CustomTextField(
                          label: AppStrings.email,
                          hint: 'Enter your email'.tr,
                          prefixIcon: LucideIcons.mail,
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Email is required';
                            if (!v.contains('@')) return 'Invalid email';
                            return null;
                          },
                        ),
                        const SizedBox(height: 20.4),

                        // Password
                        CustomTextField(
                          label: AppStrings.password,
                          hint: 'Enter your password'.tr,
                          prefixIcon: LucideIcons.lock,
                          obscureText: _obscurePassword,
                          controller: _passwordController,
                          suffixIcon: IconButton(
                            icon: Icon(
                              _obscurePassword
                                  ? LucideIcons.eyeOff
                                  : LucideIcons.eye,
                              size: 17,
                              color: AppColors.textMuted,
                            ),
                            onPressed: () {
                              setState(() {
                                _obscurePassword = !_obscurePassword;
                              });
                            },
                          ),
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Password is required';
                            return null;
                          },
                        ),
                        const SizedBox(height: 6.8),

                        // Forgot password — web: `text-xs font-bold text-blue-600`
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: () => context.push('/forgot-password?role=doctor'),
                            child: Text(
                              AppStrings.forgotPassword,
                              style: TextStyle(
                                fontSize: 10.2,
                                color: AppColors.infoText,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 20.4),

                        // Login button — web: `bg-[#0f172a] py-4 rounded-2xl
                        // font-black uppercase tracking-[0.2em] text-xs
                        // border border-white/10`
                        GradientButton(
                          text: AppStrings.signIn,
                          isLoading: _isLoading,
                          height: 40.8,
                          letterSpacing: 2.04, // web: tracking-[0.2em] on text-xs
                          borderColor: Colors.white.withValues(alpha: 0.1),
                          gradient: const LinearGradient(
                            colors: [AppColors.slate900, AppColors.slate900],
                          ),
                          onPressed: () async {
                            if (_formKey.currentState!.validate()) {
                              setState(() => _isLoading = true);
                              try {
                                final challenge = await ref.read(sessionProvider.notifier).loginDoctor(
                                      email: _emailController.text,
                                      password: _passwordController.text,
                                    );
                                if (!context.mounted) return;
                                if (challenge != null) {
                                  final ok = await confirmNewDevice(context, ref, challenge);
                                  if (!context.mounted) return;
                                  if (!ok) {
                                    setState(() => _isLoading = false);
                                    return;
                                  }
                                }
                                context.go('/doctor/home');
                              } on ApiException catch (e) {
                                if (!context.mounted) return;
                                setState(() => _isLoading = false);
                                // Same routing as the web: an unapproved
                                // doctor goes to the pending/rejected screen.
                                final verification = e.data['verificationStatus'];
                                if (verification == 'rejected') {
                                  context.go('/doctor/rejected');
                                  return;
                                }
                                if (verification == 'pending') {
                                  context.go('/doctor/pending');
                                  return;
                                }
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(e.message),
                                    backgroundColor: AppColors.emergency,
                                  ),
                                );
                              }
                            }
                          },
                        ),
                        const SizedBox(height: 34),

                        // Sign up link — web: `mt-10 text-center`,
                        // `text-gray-500 font-medium` + `text-blue-600 font-bold`
                        Wrap(
                          alignment: WrapAlignment.center,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            Text(
                              AppStrings.dontHaveAccount,
                              style: TextStyle(
                                fontSize: 13.6,
                                fontWeight: FontWeight.w500,
                                color: isDark
                                    ? AppColors.textDarkSecondary
                                    : AppColors.textSecondary,
                              ),
                            ),
                            TextButton(
                              onPressed: () => context.go('/doctor/signup'),
                              child: Text(
                                AppStrings.createAccount,
                                style: const TextStyle(
                                  fontSize: 13.6,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.infoText,
                                ),
                              ),
                            ),
                          ],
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
