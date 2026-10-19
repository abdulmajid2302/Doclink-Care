import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../core/constants/app_colors.dart';
import '../../core/constants/app_dimensions.dart';
import '../../shared/widgets/doclink_logo.dart';
import '../../shared/widgets/gradient_button.dart';
import '../../shared/widgets/custom_text_field.dart';
import '../../shared/widgets/glass_card.dart';

class AdminLoginScreen extends StatefulWidget {
  const AdminLoginScreen({super.key});

  @override
  State<AdminLoginScreen> createState() => _AdminLoginScreenState();
}

class _AdminLoginScreenState extends State<AdminLoginScreen> {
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
          // Web: `bg-[#f8fafc] dark:bg-[#0f172a]` (flat)
          color: isDark ? AppColors.backgroundDark : AppColors.backgroundLight,
        ),
        child: Stack(
          children: [
            Positioned(
              top: -100,
              right: -100,
              child: Container(
                width: 300, height: 300,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(colors: [AppColors.primary.withValues(alpha: 0.08), Colors.transparent]),
                ),
              ),
            ),
            Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(AppDimensions.paddingXxl),
                child: GlassCard(
                  // Web card: `bg-white rounded-[2.5rem] shadow-2xl
                  // border-gray-100 p-8`
                  backgroundColor:
                      isDark ? AppColors.cardDark : Colors.white,
                  borderRadius: AppDimensions.radiusModal,
                  padding: const EdgeInsets.all(27.2),
                  // Web: `shadow-2xl shadow-slate-200/80 dark:shadow-black/20`
                  boxShadow: [
                    BoxShadow(
                      color: isDark
                          ? Colors.black.withValues(alpha: 0.2)
                          : AppColors.slate200.withValues(alpha: 0.8),
                      blurRadius: 50,
                      spreadRadius: -12,
                      offset: const Offset(0, 25),
                    ),
                  ],
                  child: Form(
                    key: _formKey,
                    child: Column(
                      children: [
                        // Web logo box: `p-3 bg-white rounded-3xl shadow-xl
                        // border-gray-100 mb-6` (logo img 47.6px)
                        const DocLinkLogo(size: 47.6),
                        const SizedBox(height: 20.4),
                        // Web: `text-3xl font-black tracking-tighter`
                        Text('Admin Portal',
                            style: TextStyle(
                                fontSize: 25.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: -1.275,
                                color: isDark
                                    ? AppColors.textDarkPrimary
                                    : AppColors.textPrimary)),
                        const SizedBox(height: 6.8),
                        // Web: `text-gray-400 font-bold text-xs uppercase
                        // tracking-[0.2em]`
                        Text('Secure Access Only'.toUpperCase(),
                            style: const TextStyle(
                                fontSize: 10.2,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 2.04,
                                color: AppColors.textMuted)),
                        const SizedBox(height: 27.2),
                        // Web: label `text-[11px] font-black text-gray-400
                        // uppercase tracking-widest`; input `pl-12 pr-4 py-4
                        // rounded-2xl bg-gray-50/50 border-gray-100 font-bold`
                        CustomTextField(
                          label: 'Email',
                          prefixIcon: LucideIcons.mail,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.1,
                            color: AppColors.textMuted,
                          ),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w700,
                            color: AppColors.slate900,
                          ),
                          iconSize: 17,
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                        ),
                        const SizedBox(height: 20.4),
                        CustomTextField(
                          label: 'Password',
                          prefixIcon: LucideIcons.lock,
                          uppercase: true,
                          labelTextStyle: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.1,
                            color: AppColors.textMuted,
                          ),
                          inputStyle: const TextStyle(
                            fontSize: 13.6,
                            fontWeight: FontWeight.w700,
                            color: AppColors.slate900,
                          ),
                          iconSize: 17,
                          obscureText: _obscurePassword,
                          controller: _passwordController,
                          suffixIcon: IconButton(
                            icon: Icon(
                                _obscurePassword
                                    ? LucideIcons.eyeOff
                                    : LucideIcons.eye,
                                size: 17,
                                color: AppColors.textMuted),
                            onPressed: () =>
                                setState(() => _obscurePassword = !_obscurePassword),
                          ),
                        ),
                        const SizedBox(height: 20.4),
                        // Web: `w-full py-4 bg-[#0f172a] text-white
                        // rounded-2xl font-black uppercase tracking-widest
                        // text-xs`
                        GradientButton(
                          text: 'Sign In',
                          height: 40.8,
                          gradient: const LinearGradient(
                            colors: [AppColors.slate900, AppColors.slate900],
                          ),
                          boxShadow: const [],
                          onPressed: () {
                            if (_formKey.currentState!.validate()) {
                              context.go('/master-panel/dashboard');
                            }
                          },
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
