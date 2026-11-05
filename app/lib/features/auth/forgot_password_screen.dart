import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_strings.dart';
import '../../core/constants/app_dimensions.dart';
import '../../shared/widgets/gradient_button.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/glass_card.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  int _currentStep = 0;
  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  final bool _isLoading = false;

  @override
  void dispose() {
    _phoneController.dispose();
    _otpController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Widget _buildProgressDots() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: List.generate(4, (i) {
        final isActive = i == _currentStep;
        final isCompleted = i < _currentStep;
        return AnimatedContainer(
          duration: const Duration(milliseconds: 300),
          // Web: `h-1.5 rounded-full`, active `w-8 bg-[#38b6ff]`,
          // done `w-4 bg-green-500`, idle `w-4 bg-gray-200`, `gap-2`
          width: isActive ? 27.2 : 13.6,
          height: 5.1,
          margin: const EdgeInsets.symmetric(horizontal: 3.4),
          decoration: BoxDecoration(
            color: isCompleted
                ? AppColors.success
                : isActive
                    ? AppColors.primary
                    : AppColors.slate200,
            borderRadius: BorderRadius.circular(AppDimensions.radiusFull),
          ),
        );
      }),
    );
  }

  Widget _buildStepContent() {
    switch (_currentStep) {
      case 0:
        return Column(
          children: [
            CustomTextField(
              label: AppStrings.phoneNumber,
              hint: '03XXXXXXXXX',
              prefixIcon: LucideIcons.phone,
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              validator: (v) {
                if (v == null || v.isEmpty) return 'Phone is required';
                if (!RegExp(r'^03\d{9}$').hasMatch(v)) return 'Invalid phone';
                return null;
              },
            ),
            const SizedBox(height: 20.4),
            // Web CTA: `bg-[#38b6ff] font-bold py-4 rounded-2xl
            // shadow-xl shadow-blue-500/20` (no uppercase)
            GradientButton(
              text: 'Send SMS Code',
              isLoading: _isLoading,
              height: 43.5,
              fontSize: 13.6,
              fontWeight: FontWeight.w700,
              letterSpacing: 0,
              uppercase: false,
              gradient: const LinearGradient(
                colors: [AppColors.primary, AppColors.primary],
              ),
              onPressed: () {
                setState(() => _currentStep = 1);
              },
            ),
          ],
        );
      case 1:
        return Column(
          children: [
            // OTP input — web uses a single `rounded-2xl` field with
            // `text-2xl font-bold tracking-[0.5em]`
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(6, (i) {
                return Container(
                  width: 44,
                  height: 48,
                  margin: const EdgeInsets.symmetric(horizontal: 3.4),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius:
                        BorderRadius.circular(AppDimensions.radiusXxl),
                    border: Border.all(color: AppColors.slate100),
                  ),
                  child: const Center(
                    child: Text(
                      '',
                      style: TextStyle(
                        fontSize: 20.4,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                );
              }),
            ),
            const SizedBox(height: 13.6),
            // Web: `text-[#38b6ff] text-sm font-bold`
            TextButton(
              onPressed: () {},
              child: Text(
                'Did not get it? Resend',
                style: TextStyle(
                  fontSize: 11.9,
                  color: AppColors.primary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(height: 13.6),
            GradientButton(
              text: 'Verify Identity',
              isLoading: _isLoading,
              height: 43.5,
              fontSize: 13.6,
              fontWeight: FontWeight.w700,
              letterSpacing: 0,
              uppercase: false,
              gradient: const LinearGradient(
                colors: [AppColors.primary, AppColors.primary],
              ),
              onPressed: () {
                setState(() => _currentStep = 2);
              },
            ),
          ],
        );
      case 2:
        return Column(
          children: [
            // Account found card — web: `bg-[#38b6ff]/5 border-[#38b6ff]/20
            // p-8 rounded-3xl`
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(27.2),
              decoration: BoxDecoration(
                color: AppColors.primary.withValues(alpha: 0.05),
                borderRadius: BorderRadius.circular(AppDimensions.radiusCard),
                border: Border.all(
                  color: AppColors.primary.withValues(alpha: 0.2),
                ),
              ),
              child: Row(
                children: [
                  // Web: `w-20 h-20 bg-[#38b6ff]/10 rounded-full`
                  Container(
                    width: 68,
                    height: 68,
                    decoration: BoxDecoration(
                      color: AppColors.primary.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(LucideIcons.user,
                        color: AppColors.primary, size: 34),
                  ),
                  const SizedBox(width: 10.2),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Web: `text-xs font-black text-[#38b6ff] uppercase
                        // tracking-widest`
                        Text(
                          'Account Found',
                          style: TextStyle(
                            fontSize: 10.2,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.02,
                            color: AppColors.primary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        // Web: `text-sm font-medium text-gray-500`
                        Text(
                          'user@example.com',
                          style: TextStyle(
                            fontSize: 11.9,
                            fontWeight: FontWeight.w500,
                            color: AppColors.slate500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20.4),
            Row(
              children: [
                Expanded(
                  // Web: `bg-gray-100 text-gray-600 font-bold py-4 rounded-2xl`
                  child: OutlinedButton(
                    onPressed: () => setState(() => _currentStep = 0),
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(0, 43.5),
                      backgroundColor: AppColors.slate100,
                      foregroundColor: AppColors.slate600,
                      side: BorderSide.none,
                      textStyle: const TextStyle(
                        fontSize: 13.6,
                        fontWeight: FontWeight.w700,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius:
                            BorderRadius.circular(AppDimensions.radiusXxl),
                      ),
                    ),
                    child: const Text('Try Again'),
                  ),
                ),
                const SizedBox(width: 13.6),
                Expanded(
                  child: GradientButton(
                    text: "Yes, It's Me",
                    height: 43.5,
                    fontSize: 13.6,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0,
                    uppercase: false,
                    gradient: const LinearGradient(
                      colors: [AppColors.primary, AppColors.primary],
                    ),
                    onPressed: () {
                      setState(() => _currentStep = 3);
                    },
                  ),
                ),
              ],
            ),
          ],
        );
      case 3:
        return Column(
          children: [
            CustomTextField(
              label: AppStrings.password,
              hint: 'Enter new password',
              prefixIcon: LucideIcons.lock,
              obscureText: true,
              controller: _passwordController,
            ),
            const SizedBox(height: 16),
            CustomTextField(
              label: AppStrings.confirmPassword,
              hint: 'Confirm new password',
              prefixIcon: LucideIcons.lock,
              obscureText: true,
              controller: _confirmPasswordController,
            ),
            const SizedBox(height: 13.6),
            GradientButton(
              text: 'Reset Password',
              isLoading: _isLoading,
              height: 43.5,
              fontSize: 13.6,
              fontWeight: FontWeight.w700,
              letterSpacing: 0,
              uppercase: false,
              gradient: const LinearGradient(
                colors: [AppColors.primary, AppColors.primary],
              ),
              onPressed: () {
                context.go('/patient/login');
              },
            ),
          ],
        );
      default:
        return const SizedBox.shrink();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: BoxDecoration(
          // Web: `bg-[#f8fafc]` (flat)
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

            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(AppDimensions.paddingXxl),
                child: GlassCard(
                  // Web card: `bg-white dark:bg-[#0f172a] p-8 rounded-[2.5rem]
                  // shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-black/50
                  // border border-white/20 dark:border-blue-900/30`
                  backgroundColor:
                      isDark ? AppColors.cardDark : Colors.white,
                  borderRadius: AppDimensions.radiusModal,
                  padding: const EdgeInsets.all(27.2),
                  // blue-900 has no AppColors token -> nearest dark border token
                  borderColor: isDark
                      ? AppColors.cardBorderDark
                      : Colors.white.withValues(alpha: 0.2),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: isDark ? 0.5 : 0.05),
                      blurRadius: 50,
                      offset: const Offset(0, 20),
                    ),
                  ],
                  child: Column(
                    children: [
                      // Icon — web logo box: `w-20 h-20 rounded-3xl shadow-lg mb-6`
                      Container(
                        width: 68,
                        height: 68,
                        decoration: BoxDecoration(
                          color: AppColors.primary.withValues(alpha: 0.1),
                          borderRadius:
                              BorderRadius.circular(AppDimensions.radiusCard),
                        ),
                        child: const Icon(
                          LucideIcons.keyRound,
                          color: AppColors.primary,
                        ),
                      ),
                      const SizedBox(height: 20.4),

                      // Title — web: `text-3xl font-bold text-gray-900 mb-2`
                      Text(
                        'Reset Password',
                        style: TextStyle(
                          fontSize: 25.5,
                          fontWeight: FontWeight.w700,
                          color: isDark
                              ? AppColors.textDarkPrimary
                              : AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 6.8),

                      // Progress dots
                      _buildProgressDots(),
                      const SizedBox(height: 20.4),

                      // Step content
                      _buildStepContent(),
                      const SizedBox(height: 27.2),

                      // Back to login — web: `text-blue-600 font-bold`
                      TextButton(
                        onPressed: () => context.go('/patient/login'),
                        child: Text(
                          'Back to Login',
                          style: TextStyle(
                            fontSize: 13.6,
                            color: AppColors.infoText,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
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
