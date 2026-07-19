import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/navigation/app_routes.dart';
import '../../../../core/utils/validators.dart';
import '../../../../shared/widgets/auth_dialog_helper.dart';
import '../../../../shared/widgets/auth_gradient_header.dart';
import '../../../../shared/widgets/custom_button.dart';
import '../../../../shared/widgets/custom_text_field.dart';
import '../../../home/presentation/pages/patient_main_shell.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import 'forgot_password_screen.dart';
import 'signup_screen.dart';

/// Login screen for existing DocLink users.
class LoginScreen extends StatefulWidget {
  /// Creates a [LoginScreen].
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  late final AnimationController _fadeController;
  late final Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();
    _fadeController = AnimationController(
      vsync: this,
      duration: AppConstants.animationNormal,
    );
    _fadeAnimation = CurvedAnimation(
      parent: _fadeController,
      curve: Curves.easeOut,
    );
    _fadeController.forward();
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _submitLogin() {
    if (!_formKey.currentState!.validate()) {
      return;
    }

    context.read<AuthBloc>().add(
          SignInEvent(
            email: _emailController.text.trim(),
            password: _passwordController.text,
          ),
        );
  }

  void _navigateToSignup() {
    Navigator.of(context).push(
      AppRoutes.slideRoute(const SignupScreen()),
    );
  }

  void _navigateToForgotPassword() {
    Navigator.of(context).push(
      AppRoutes.slideRoute(const ForgotPasswordScreen()),
    );
  }

  void _navigateToHome() {
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute<void>(builder: (_) => const PatientMainShell()),
      (_) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<AuthBloc, AuthState>(
      listener: (context, state) {
        if (state is AuthSignInSuccess || state is AuthAuthenticated) {
          _navigateToHome();
        } else if (state is AuthError) {
          AuthDialogHelper.showErrorDialog(
            context,
            message: state.message,
          );
        }
      },
      builder: (context, state) {
        final isLoading = state is AuthLoading;

        return Scaffold(
          backgroundColor: AppColors.lightBackground,
          body: SafeArea(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const AuthGradientHeader(
                    title: AppStrings.welcomeBack,
                    subtitle: AppStrings.signInSubtitle,
                  ),
                  FadeTransition(
                    opacity: _fadeAnimation,
                    child: Padding(
                      padding: const EdgeInsets.all(AppDimensions.lg),
                      child: AbsorbPointer(
                        absorbing: isLoading,
                        child: Form(
                          key: _formKey,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              CustomTextField(
                                controller: _emailController,
                                label: AppStrings.emailAddressLabel,
                                hint: AppStrings.enterYourEmail,
                                icon: Icons.mail_outline,
                                keyboardType: TextInputType.emailAddress,
                                enabled: !isLoading,
                                validator: (value) => Validators.emailError(value ?? ''),
                              ),
                              const SizedBox(height: AppDimensions.lg),
                              CustomTextField(
                                controller: _passwordController,
                                label: AppStrings.password,
                                hint: AppStrings.passwordHint,
                                icon: Icons.lock_outline,
                                obscureText: true,
                                enabled: !isLoading,
                                validator: (value) {
                                  if (value == null || value.isEmpty) {
                                    return AppStrings.requiredField;
                                  }
                                  return null;
                                },
                              ),
                              const SizedBox(height: AppDimensions.sm),
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton(
                                  onPressed: isLoading ? null : _navigateToForgotPassword,
                                  child: Text(
                                    AppStrings.forgotPassword,
                                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                          color: AppColors.primaryBlue,
                                          fontWeight: FontWeight.w600,
                                        ),
                                  ),
                                ),
                              ),
                              const SizedBox(height: AppDimensions.lg),
                              CustomButton(
                                text: AppStrings.signIn,
                                onPressed: isLoading ? null : _submitLogin,
                                isLoading: isLoading,
                              ),
                              const SizedBox(height: AppDimensions.xl),
                              Center(
                                child: GestureDetector(
                                  onTap: isLoading ? null : _navigateToSignup,
                                  child: Text(
                                    AppStrings.newToDocLinkCreateAccount,
                                    textAlign: TextAlign.center,
                                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                                          color: AppColors.primaryBlue,
                                          fontWeight: FontWeight.w600,
                                        ),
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
          ),
        );
      },
    );
  }
}
