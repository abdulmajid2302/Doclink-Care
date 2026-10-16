import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import '../../shared/widgets/doclink_logo.dart';
import '../../shared/widgets/gradient_button.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/glass_card.dart';

class AssistantLoginScreen extends StatefulWidget {
  const AssistantLoginScreen({super.key});

  @override
  State<AssistantLoginScreen> createState() => _AssistantLoginScreenState();
}

class _AssistantLoginScreenState extends State<AssistantLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
              isDark ? AppColors.backgroundDark : Colors.white,
            ],
          ),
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
                      AppColors.secondary.withValues(alpha: 0.08),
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
                  child: Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        const DocLinkLogo(size: 56),
                        const SizedBox(height: 20),
                        RichText(
                          text: TextSpan(
                            children: [
                              TextSpan(
                                text: 'Assistant ',
                                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: AppColors.secondary),
                              ),
                              TextSpan(
                                text: 'Login',
                                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: isDark ? AppColors.textDarkPrimary : AppColors.textPrimary),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text('Clinic Desk Access'.toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.5, color: isDark ? AppColors.textDarkSecondary : AppColors.textSecondary)),
                        const SizedBox(height: 28),
                        CustomTextField(
                          label: 'Email',
                          prefixIcon: LucideIcons.mail,
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                        ),
                        const SizedBox(height: 14),
                        CustomTextField(
                          label: 'Password',
                          prefixIcon: LucideIcons.lock,
                          obscureText: _obscurePassword,
                          controller: _passwordController,
                          suffixIcon: IconButton(
                            icon: Icon(_obscurePassword ? LucideIcons.eyeOff : LucideIcons.eye, size: 18, color: AppColors.textMuted),
                            onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                          ),
                        ),
                        const SizedBox(height: 20),
                        GradientButton(
                          text: 'Sign In',
                          gradient: AppColors.secondaryGradient,
                          onPressed: () {
                            if (_formKey.currentState!.validate()) {
                              context.go('/assistant');
                            }
                          },
                        ),
                        const SizedBox(height: 16),
                        TextButton(
                          onPressed: () => context.go('/patient'),
                          child: Text('Continue as Patient', style: TextStyle(fontSize: 12, color: AppColors.secondary, fontWeight: FontWeight.w600)),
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
