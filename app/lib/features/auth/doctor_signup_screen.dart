import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_strings.dart';
import '../../core/constants/app_dimensions.dart';
import '../../shared/widgets/doclink_logo.dart';
import '../../shared/widgets/gradient_button.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/glass_card.dart';

class DoctorSignupScreen extends StatefulWidget {
  const DoctorSignupScreen({super.key});

  @override
  State<DoctorSignupScreen> createState() => _DoctorSignupScreenState();
}

class _DoctorSignupScreenState extends State<DoctorSignupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  final _pmdcController = TextEditingController();
  bool _obscurePassword = true;
  bool _isLoading = false;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _pmdcController.dispose();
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
            Positioned(
              top: -100,
              right: -100,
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
              left: -100,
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

            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(AppDimensions.paddingXxl),
                child: GlassCard(
                  width: AppDimensions.maxSignupCardWidth,
                  // Web step card: `bg-white dark:bg-slate-900 rounded-xl
                  // shadow-md p-6 border border-transparent dark:border-slate-800`
                  backgroundColor:
                      isDark ? AppColors.cardDark : Colors.white,
                  borderRadius: AppDimensions.radiusXl,
                  padding: const EdgeInsets.all(20.4),
                  borderColor:
                      isDark ? AppColors.slate800 : Colors.transparent,
                  boxShadow: AppColors.shadowMedium,
                  child: Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        // Logo — web header logo ~68px on the auth pages
                        const DocLinkLogo(size: 68),
                        const SizedBox(height: 20.4),

                        // Title — web: `text-2xl sm:text-4xl font-black
                        // tracking-tight` (phone = 20.4)
                        RichText(
                          text: TextSpan(
                            children: [
                              TextSpan(
                                text: 'Join as ',
                                style: TextStyle(
                                  fontSize: 20.4,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.51,
                                  color: isDark
                                      ? AppColors.textDarkPrimary
                                      : AppColors.textPrimary,
                                ),
                              ),
                              TextSpan(
                                text: 'Doctor',
                                style: const TextStyle(
                                  fontSize: 20.4,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.51,
                                  color: AppColors.secondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 6.8),

                        // Subtitle — web: `text-[#38b6ff] font-black uppercase
                        // tracking-[0.2em] text-[8px] sm:text-[10px]`
                        Text(
                          AppStrings.verificationRequired.toUpperCase(),
                          style: const TextStyle(
                            fontSize: 8,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.6,
                            color: AppColors.primary,
                          ),
                        ),
                        const SizedBox(height: 20.4),

                        // Web signup field styling: label `text-sm font-medium
                        // text-gray-700`, input `px-4 py-3 rounded-lg
                        // border-gray-300 font-medium`
                        CustomTextField(
                          label: AppStrings.fullName,
                          hint: 'Dr. Full Name',
                          prefixIcon: LucideIcons.user,
                          labelTextStyle: const TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusLg,
                          borderColor: AppColors.slate300,
                          iconSize: 13.6,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 10.2),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate900,
                          ),
                          controller: _nameController,
                          validator: (v) =>
                              v == null || v.isEmpty ? 'Name is required' : null,
                        ),
                        const SizedBox(height: 20.4),

                        CustomTextField(
                          label: 'PMDC Number',
                          hint: 'Enter your PMDC number',
                          prefixIcon: LucideIcons.badgeCheck,
                          labelTextStyle: const TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusLg,
                          borderColor: AppColors.slate300,
                          iconSize: 13.6,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 10.2),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate900,
                          ),
                          controller: _pmdcController,
                          validator: (v) =>
                              v == null || v.isEmpty ? 'PMDC is required' : null,
                        ),
                        const SizedBox(height: 20.4),

                        CustomTextField(
                          label: AppStrings.phoneNumber,
                          hint: '03XXXXXXXXX',
                          prefixIcon: LucideIcons.phone,
                          labelTextStyle: const TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusLg,
                          borderColor: AppColors.slate300,
                          iconSize: 13.6,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 10.2),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate900,
                          ),
                          controller: _phoneController,
                          keyboardType: TextInputType.phone,
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Phone is required';
                            if (!RegExp(r'^03\d{9}$').hasMatch(v)) {
                              return 'Enter valid 11-digit phone';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 20.4),

                        CustomTextField(
                          label: AppStrings.email,
                          hint: 'Enter your email',
                          prefixIcon: LucideIcons.mail,
                          labelTextStyle: const TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusLg,
                          borderColor: AppColors.slate300,
                          iconSize: 13.6,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 10.2),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate900,
                          ),
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Email is required';
                            if (!v.contains('@')) return 'Invalid email';
                            return null;
                          },
                        ),
                        const SizedBox(height: 20.4),

                        CustomTextField(
                          label: AppStrings.password,
                          hint: 'Create a strong password',
                          prefixIcon: LucideIcons.lock,
                          labelTextStyle: const TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusLg,
                          borderColor: AppColors.slate300,
                          iconSize: 13.6,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 10.2),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate900,
                          ),
                          obscureText: _obscurePassword,
                          controller: _passwordController,
                          suffixIcon: IconButton(
                            icon: Icon(
                              _obscurePassword
                                  ? LucideIcons.eyeOff
                                  : LucideIcons.eye,
                              size: 16,
                              color: AppColors.textMuted,
                            ),
                            onPressed: () {
                              setState(() => _obscurePassword = !_obscurePassword);
                            },
                          ),
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Password is required';
                            if (v.length < 8) return 'Min 8 characters';
                            return null;
                          },
                        ),
                        const SizedBox(height: 20.4),

                        CustomTextField(
                          label: AppStrings.confirmPassword,
                          hint: 'Confirm your password',
                          prefixIcon: LucideIcons.lock,
                          labelTextStyle: const TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusLg,
                          borderColor: AppColors.slate300,
                          iconSize: 13.6,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 10.2),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate900,
                          ),
                          obscureText: true,
                          controller: _confirmPasswordController,
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Confirm password';
                            if (v != _passwordController.text) {
                              return 'Passwords do not match';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 20.4),

                        // Submit — web: `bg-[#0f172a] px-8 py-3.5 rounded-2xl
                        // font-black uppercase tracking-[0.2em] text-[10px]
                        // border border-white/10 shadow-xl shadow-blue-500/5`
                        GradientButton(
                          text: AppStrings.createAccount,
                          isLoading: _isLoading,
                          height: 35.8,
                          fontSize: 10,
                          letterSpacing: 2.0,
                          borderColor: Colors.white.withValues(alpha: 0.1),
                          gradient: const LinearGradient(
                            colors: [AppColors.slate900, AppColors.slate900],
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primary.withValues(alpha: 0.05),
                              blurRadius: 25,
                              spreadRadius: -5,
                              offset: const Offset(0, 20),
                            ),
                            BoxShadow(
                              color: AppColors.primary.withValues(alpha: 0.05),
                              blurRadius: 10,
                              spreadRadius: -6,
                              offset: const Offset(0, 8),
                            ),
                          ],
                          onPressed: () async {
                            if (_formKey.currentState!.validate()) {
                              setState(() => _isLoading = true);
                              await Future.delayed(const Duration(seconds: 1));
                              if (mounted) {
                                setState(() => _isLoading = false);
                                context.go('/doctor/pending');
                              }
                            }
                          },
                        ),
                        const SizedBox(height: 27.2),

                        // Sign in link — web footer recipe:
                        // `text-gray-500 font-medium` + `text-blue-600 font-bold`
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              AppStrings.alreadyHaveAccount,
                              style: TextStyle(
                                fontSize: 13.6,
                                fontWeight: FontWeight.w500,
                                color: isDark
                                    ? AppColors.textDarkSecondary
                                    : AppColors.textSecondary,
                              ),
                            ),
                            TextButton(
                              onPressed: () => context.go('/doctor/login'),
                              child: Text(
                                AppStrings.signIn,
                                style: const TextStyle(
                                  fontSize: 13.6,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.secondary,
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
