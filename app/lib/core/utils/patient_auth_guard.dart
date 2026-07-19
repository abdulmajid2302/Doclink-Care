import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../navigation/app_routes.dart';
import '../../features/auth/presentation/bloc/auth_bloc.dart';
import '../../features/auth/presentation/bloc/auth_state.dart';
import '../../features/auth/presentation/pages/login_screen.dart';
import '../../features/auth/presentation/pages/signup_screen.dart';

/// Prompts login when a protected patient action is attempted as a guest.
class PatientAuthGuard {
  PatientAuthGuard._();

  static Future<bool> ensureAuthenticated(BuildContext context) async {
    if (context.read<AuthBloc>().state is AuthAuthenticated) {
      return true;
    }
    await Navigator.of(context).push(
      AppRoutes.slideRoute(const LoginScreen()),
    );
    if (!context.mounted) {
      return false;
    }
    return context.read<AuthBloc>().state is AuthAuthenticated;
  }

  static void openSignUp(BuildContext context) {
    Navigator.of(context).push(AppRoutes.slideRoute(const SignupScreen()));
  }
}
