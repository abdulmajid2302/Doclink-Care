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

class PatientSignupScreen extends StatefulWidget {
  const PatientSignupScreen({super.key});

  @override
  State<PatientSignupScreen> createState() => _PatientSignupScreenState();
}

class _PatientSignupScreenState extends State<PatientSignupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  bool _isLoading = false;

  int _passwordStrength = 0;

  void _checkPasswordStrength(String value) {
    int strength = 0;
    if (value.length >= 8) strength++;
    if (value.contains(RegExp(r'[A-Z]'))) strength++;
    if (value.contains(RegExp(r'[0-9]'))) strength++;
    if (value.contains(RegExp(r'[!@#$%^&*(),.?":{}|<>]'))) strength++;
    if (value.length >= 12) strength++;
    setState(() => _passwordStrength = strength);
  }

  Color _getStrengthColor() {
    if (_passwordStrength <= 1) return AppColors.error;
    if (_passwordStrength <= 2) return Colors.orange;
    if (_passwordStrength <= 3) return Colors.amber;
    return AppColors.success;
  }

  String _getStrengthText() {
    if (_passwordStrength <= 1) return AppStrings.veryWeak;
    if (_passwordStrength <= 2) return AppStrings.weak;
    if (_passwordStrength <= 3) return AppStrings.medium;
    return AppStrings.strong;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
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
                  width: AppDimensions.maxSignupCardWidth,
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
                        // Logo — web: `w-20 h-20 rounded-3xl shadow-lg mb-6` (68px)
                        const DocLinkLogo(size: 68),
                        const SizedBox(height: 20.4),

                        // Title — web: `text-3xl font-black tracking-tight mb-2`
                        RichText(
                          text: TextSpan(
                            children: [
                              TextSpan(
                                text: 'Join ',
                                style: TextStyle(
                                  fontSize: 25.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.64,
                                  color: isDark
                                      ? AppColors.textDarkPrimary
                                      : AppColors.textPrimary,
                                ),
                              ),
                              TextSpan(
                                text: AppStrings.joinDoc,
                                style: const TextStyle(
                                  fontSize: 25.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.64,
                                  color: AppColors.secondary,
                                ),
                              ),
                              TextSpan(
                                text: AppStrings.joinLink,
                                style: const TextStyle(
                                  fontSize: 25.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.64,
                                  color: AppColors.primary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 27.2),

                        // Shared field styling (web signup):
                        // label `text-xs font-bold uppercase tracking-wider
                        // text-gray-700`, input `pl-10 pr-4 py-3 rounded-xl
                        // border-gray-100 font-medium`

                        // Name
                        CustomTextField(
                          label: AppStrings.fullName,
                          hint: 'Enter your full name',
                          prefixIcon: LucideIcons.user,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.51,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusXl,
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
                        const SizedBox(height: 13.6),

                        // Phone
                        CustomTextField(
                          label: AppStrings.phoneNumber,
                          hint: '03XXXXXXXXX',
                          prefixIcon: LucideIcons.phone,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.51,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusXl,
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
                        const SizedBox(height: 13.6),

                        // Email
                        CustomTextField(
                          label: AppStrings.email,
                          hint: 'Enter your email',
                          prefixIcon: LucideIcons.mail,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.51,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusXl,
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
                        const SizedBox(height: 4),

                        // Verification note — web: `text-[10px] text-blue-500
                        // font-bold uppercase tracking-wider`
                        Row(
                          children: [
                            Icon(LucideIcons.info,
                                size: 12, color: AppColors.info),
                            const SizedBox(width: 5.1),
                            Expanded(
                              child: Text(
                                AppStrings.verificationNote,
                                style: const TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.5,
                                  color: AppColors.info,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 13.6),

                        // Password
                        CustomTextField(
                          label: AppStrings.password,
                          hint: 'Create a strong password',
                          prefixIcon: LucideIcons.lock,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.51,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusXl,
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
                          onChanged: _checkPasswordStrength,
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

                        // Password strength — web: bar `h-1.5 rounded-full
                        // gap-1.5`, labels `text-[10px] uppercase
                        // tracking-wider font-bold text-gray-400`
                        if (_passwordController.text.isNotEmpty) ...[
                          const SizedBox(height: 6.8),
                          Row(
                            children: [
                              // Strength bar
                              ...List.generate(5, (i) {
                                return Expanded(
                                  child: Container(
                                    height: 5.1,
                                    margin: const EdgeInsets.symmetric(
                                        horizontal: 2.55),
                                    decoration: BoxDecoration(
                                      color: i < _passwordStrength
                                          ? _getStrengthColor()
                                          : AppColors.slate100,
                                      borderRadius:
                                          BorderRadius.circular(AppDimensions.radiusFull),
                                    ),
                                  ),
                                );
                              }),
                              const SizedBox(width: 6.8),
                              Text(
                                _getStrengthText(),
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.5,
                                  color: _getStrengthColor(),
                                ),
                              ),
                            ],
                          ),
                        ],
                        const SizedBox(height: 13.6),

                        // Confirm Password
                        CustomTextField(
                          label: AppStrings.confirmPassword,
                          hint: 'Confirm your password',
                          prefixIcon: LucideIcons.lock,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.51,
                            color: AppColors.slate700,
                          ),
                          radius: AppDimensions.radiusXl,
                          iconSize: 13.6,
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 13.6, vertical: 10.2),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate900,
                          ),
                          obscureText: _obscureConfirm,
                          controller: _confirmPasswordController,
                          suffixIcon: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (_confirmPasswordController.text.isNotEmpty &&
                                  _confirmPasswordController.text ==
                                      _passwordController.text)
                                const Icon(LucideIcons.checkCircle,
                                    size: 16, color: AppColors.success),
                              IconButton(
                                icon: Icon(
                                  _obscureConfirm
                                      ? LucideIcons.eyeOff
                                      : LucideIcons.eye,
                                  size: 16,
                                  color: AppColors.textMuted,
                                ),
                                onPressed: () {
                                  setState(() => _obscureConfirm = !_obscureConfirm);
                                },
                              ),
                            ],
                          ),
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Confirm password';
                            if (v != _passwordController.text) {
                              return 'Passwords do not match';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 13.6),

                        // Sign up button — web: `mt-4 bg-[#38b6ff] py-5
                        // rounded-2xl shadow-2xl shadow-blue-500/20 font-black
                        // uppercase tracking-widest text-xs`
                        GradientButton(
                          text: AppStrings.createAccount,
                          isLoading: _isLoading,
                          height: 47.6,
                          gradient: const LinearGradient(
                            colors: [AppColors.primary, AppColors.primary],
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primary.withValues(alpha: 0.2),
                              blurRadius: 50,
                              spreadRadius: -12,
                              offset: const Offset(0, 25),
                            ),
                          ],
                          onPressed: () async {
                            if (_formKey.currentState!.validate()) {
                              setState(() => _isLoading = true);
                              await Future.delayed(const Duration(seconds: 1));
                              if (mounted) {
                                setState(() => _isLoading = false);
                                context.go('/patient/login');
                              }
                            }
                          },
                        ),
                        const SizedBox(height: 27.2),

                        // Sign in link — web: `mt-8 text-center text-sm`,
                        // `text-gray-500 font-medium` + `text-blue-600 font-bold`
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              AppStrings.alreadyHaveAccount,
                              style: TextStyle(
                                fontSize: 11.9,
                                fontWeight: FontWeight.w500,
                                color: isDark
                                    ? AppColors.textDarkSecondary
                                    : AppColors.textSecondary,
                              ),
                            ),
                            TextButton(
                              onPressed: () => context.go('/patient/login'),
                              child: Text(
                                AppStrings.signIn,
                                style: const TextStyle(
                                  fontSize: 11.9,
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
