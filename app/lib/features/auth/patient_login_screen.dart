import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../services/auth_service.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_strings.dart';
import '../../core/constants/app_dimensions.dart';
import '../../shared/widgets/doclink_logo.dart';
import '../../shared/widgets/gradient_button.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/glass_card.dart';

class PatientLoginScreen extends StatefulWidget {
  const PatientLoginScreen({super.key});

  @override
  State<PatientLoginScreen> createState() => _PatientLoginScreenState();
}

class _PatientLoginScreenState extends State<PatientLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isLoading = false;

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
              right: -100,
              child: Container(
                width: 300,
                height: 300,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      AppColors.primary.withValues(alpha: 0.08),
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
                      Colors.purple.withValues(alpha: 0.06),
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
                        // Logo — web: `w-20 h-20 rounded-3xl shadow-lg mb-6` (68px)
                        const DocLinkLogo(size: 68),
                        const SizedBox(height: 20.4),

                        // Title — web: `text-3xl font-black tracking-tight`
                        RichText(
                          text: TextSpan(
                            children: [
                              TextSpan(
                                text: 'Patient ',
                                style: TextStyle(
                                  fontSize: 25.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: -0.64,
                                  color: AppColors.primary,
                                ),
                              ),
                              TextSpan(
                                text: 'Login',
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
                        const SizedBox(height: 6.8),

                        // Subtitle — web: `text-[10px] font-bold uppercase
                        // tracking-widest text-gray-400`
                        Text(
                          AppStrings.secureGateway.toUpperCase(),
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.0,
                            color: isDark
                                ? AppColors.textDarkSecondary
                                : AppColors.textMuted,
                          ),
                        ),
                        const SizedBox(height: 27.2),

                        // Email
                        CustomTextField(
                          label: AppStrings.email,
                          hint: 'Enter your email',
                          prefixIcon: LucideIcons.mail,
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Email is required';
                            if (!v.contains('@')) return 'Invalid email';
                            return null;
                          },
                        ),
                        const SizedBox(height: 17),

                        // Password
                        CustomTextField(
                          label: AppStrings.password,
                          hint: 'Enter your password',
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
                            onPressed: () => context.go('/forgot-password'),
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
                        const SizedBox(height: 17),

                        // Login button — web: `bg-[#38b6ff] py-4 rounded-2xl
                        // shadow-xl shadow-blue-500/20 font-black uppercase
                        // tracking-widest text-xs`
                        GradientButton(
                          text: AppStrings.signIn,
                          isLoading: _isLoading,
                          height: 40.8,
                          gradient: const LinearGradient(
                            colors: [AppColors.primary, AppColors.primary],
                          ),
                          onPressed: () async {
                            if (_formKey.currentState!.validate()) {
                              setState(() => _isLoading = true);
                              final authService = Provider.of<AuthService>(context, listen: false);
                              final res = await authService.loginPatientRemote(
                                _emailController.text,
                                _passwordController.text,
                              );
                              if (!context.mounted) return;
                              setState(() => _isLoading = false);
                              if (res['success'] == true) {
                                context.go('/patient');
                              } else {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(res['message'] ?? 'Login failed. Please check credentials.'),
                                    backgroundColor: AppColors.emergency,
                                  ),
                                );
                              }
                            }
                          },
                        ),
                        const SizedBox(height: 27.2),

                        // Divider — web: `my-8`, `text-[10px] uppercase
                        // tracking-widest`, `Or` font-black text-gray-400
                        Row(
                          children: [
                            const Expanded(child: Divider()),
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 13.6),
                              child: Text(
                                AppStrings.orContinueWith.toUpperCase(),
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 1.0,
                                  color: isDark
                                      ? AppColors.textDarkSecondary
                                      : AppColors.textMuted,
                                ),
                              ),
                            ),
                            const Expanded(child: Divider()),
                          ],
                        ),
                        const SizedBox(height: 27.2),

                        // Google Sign In — Google "outline/pill/large" ≈ h-40.8, pill
                        OutlinedButton.icon(
                          onPressed: () {
                            // TODO: Google sign in
                          },
                          style: OutlinedButton.styleFrom(
                            minimumSize: const Size(double.infinity, 40.8),
                            shape: RoundedRectangleBorder(
                              borderRadius:
                                  BorderRadius.circular(AppDimensions.radiusFull),
                            ),
                            side: const BorderSide(color: AppColors.slate200),
                          ),
                          icon: const Icon(LucideIcons.globe, size: 17),
                          label: Text(
                            'Google'.toUpperCase(),
                            style: const TextStyle(
                              fontSize: 11.9,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0,
                            ),
                          ),
                        ),
                        const SizedBox(height: 34),

                        // Sign up link — web: `mt-10 text-center`,
                        // `text-gray-500 font-medium` + `text-blue-600 font-bold`
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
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
                              onPressed: () => context.go('/patient/signup'),
                              child: Text(
                                AppStrings.createAccount,
                                style: TextStyle(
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
