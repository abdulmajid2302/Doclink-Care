import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/navigation/app_routes.dart';
import '../../../../core/utils/phone_formatter.dart';
import '../../../../core/utils/validators.dart';
import '../../../../shared/widgets/auth_dialog_helper.dart';
import '../../../../shared/widgets/auth_gradient_header.dart';
import '../../../../shared/widgets/custom_button.dart';
import '../../../../shared/widgets/custom_text_field.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../widgets/password_strength_indicator.dart';
import 'login_screen.dart';

/// Registration screen for new DocLink patients.
class SignupScreen extends StatefulWidget {
  /// Creates a [SignupScreen].
  const SignupScreen({super.key});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen>
    with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  bool _acceptedTerms = false;
  PasswordStrength _passwordStrength = PasswordStrength.weak;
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
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  bool get _canSubmit {
    return _acceptedTerms &&
        Validators.validateName(_nameController.text) &&
        Validators.validateEmail(_emailController.text) &&
        Validators.validatePhone(_phoneController.text) &&
        _passwordController.text.length >= 6 &&
        _passwordController.text == _confirmPasswordController.text;
  }

  void _handlePasswordChanged(String value) {
    setState(() {
      _passwordStrength = PasswordStrengthHelper.evaluate(value);
    });
  }

  void _submitSignup() {
    if (!_acceptedTerms) {
      AuthDialogHelper.showErrorDialog(
        context,
        message: AppStrings.agreeToTerms,
      );
      return;
    }

    if (!_formKey.currentState!.validate()) {
      return;
    }

    context.read<AuthBloc>().add(
          SignUpEvent(
            email: _emailController.text.trim(),
            password: _passwordController.text,
            fullName: _nameController.text.trim(),
            phone: _phoneController.text.trim(),
          ),
        );
  }

  void _navigateToLogin() {
    Navigator.of(context).pushReplacement(
      AppRoutes.slideRoute(const LoginScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<AuthBloc, AuthState>(
      listener: (context, state) {
        if (state is AuthSignUpSuccess) {
          AuthDialogHelper.showSuccessDialog(
            context,
            message: AppStrings.signupSuccess,
            continueLabel: AppStrings.continueToLogin,
            onContinue: _navigateToLogin,
          );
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
          appBar: AppBar(
            backgroundColor: AppColors.primaryDarkNavy,
            foregroundColor: AppColors.white,
            title: Text(AppStrings.createAccount),
          ),
          body: SafeArea(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const AuthGradientHeader(
                    title: AppStrings.createAccount,
                    subtitle: AppStrings.tagline,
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
                                controller: _nameController,
                                label: AppStrings.fullName,
                                hint: AppStrings.nameHint,
                                icon: Icons.person_outline,
                                enabled: !isLoading,
                                validator: (value) => Validators.nameError(value ?? ''),
                                onChanged: (_) => setState(() {}),
                              ),
                              const SizedBox(height: AppDimensions.lg),
                              CustomTextField(
                                controller: _emailController,
                                label: AppStrings.emailAddressLabel,
                                hint: AppStrings.enterYourEmail,
                                icon: Icons.mail_outline,
                                keyboardType: TextInputType.emailAddress,
                                enabled: !isLoading,
                                validator: (value) => Validators.emailError(value ?? ''),
                                onChanged: (_) => setState(() {}),
                              ),
                              const SizedBox(height: AppDimensions.lg),
                              CustomTextField(
                                controller: _phoneController,
                                label: AppStrings.phoneNumber,
                                hint: AppStrings.phoneHintExtended,
                                icon: Icons.phone_outlined,
                                keyboardType: TextInputType.phone,
                                enabled: !isLoading,
                                inputFormatters: [PhoneInputFormatter()],
                                validator: (value) => Validators.phoneError(value ?? ''),
                                onChanged: (_) => setState(() {}),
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
                                  if (value.length < 6) {
                                    return AppStrings.signUpPasswordTooShort;
                                  }
                                  return null;
                                },
                                onChanged: (value) {
                                  _handlePasswordChanged(value);
                                  setState(() {});
                                },
                              ),
                              const SizedBox(height: AppDimensions.sm),
                              PasswordStrengthIndicator(strength: _passwordStrength),
                              const SizedBox(height: AppDimensions.lg),
                              CustomTextField(
                                controller: _confirmPasswordController,
                                label: AppStrings.confirmPassword,
                                hint: AppStrings.confirmPasswordHint,
                                icon: Icons.lock_outline,
                                obscureText: true,
                                enabled: !isLoading,
                                validator: (value) => Validators.confirmPasswordError(
                                  _passwordController.text,
                                  value ?? '',
                                ),
                                onChanged: (_) => setState(() {}),
                              ),
                              const SizedBox(height: AppDimensions.lg),
                              CheckboxListTile(
                                value: _acceptedTerms,
                                onChanged: isLoading
                                    ? null
                                    : (value) {
                                        setState(() {
                                          _acceptedTerms = value ?? false;
                                        });
                                      },
                                activeColor: AppColors.primaryBlue,
                                checkColor: AppColors.white,
                                contentPadding: EdgeInsets.zero,
                                controlAffinity: ListTileControlAffinity.leading,
                                title: Text(
                                  AppStrings.agreeToTerms,
                                  style: Theme.of(context).textTheme.bodyLarge,
                                ),
                              ),
                              const SizedBox(height: AppDimensions.lg),
                              CustomButton(
                                text: AppStrings.createAccount,
                                onPressed: isLoading || !_canSubmit ? null : _submitSignup,
                                isLoading: isLoading,
                              ),
                              const SizedBox(height: AppDimensions.xl),
                              Center(
                                child: GestureDetector(
                                  onTap: isLoading ? null : _navigateToLogin,
                                  child: Text(
                                    AppStrings.alreadyHaveAccountSignIn,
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
