import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'core/navigation/app_routes.dart';
import 'core/navigation/auth_navigation.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/bloc/auth_state.dart';
import 'features/auth/presentation/pages/login_screen.dart';
import 'features/home/presentation/pages/main_shell.dart';
import 'service_locator.dart';
import 'shared/themes/app_theme.dart';

/// Root widget for the DocLink Flutter application.
class MyApp extends StatelessWidget {
  /// Creates [MyApp].
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      create: (_) => getIt<AuthBloc>()..add(const CheckAuthStatusEvent()),
      child: MaterialApp(
        title: 'DocLink - Premium Medical Access',
        debugShowCheckedModeBanner: false,
        theme: getAppTheme(),
        navigatorKey: AuthNavigation.navigatorKey,
        routes: {
          AppRoutes.login: (_) => const LoginScreen(),
          AppRoutes.home: (_) => const MainShell(),
        },
        home: const AuthGate(),
      ),
    );
  }
}

/// Decides whether to show the home screen or login flow.
class AuthGate extends StatelessWidget {
  /// Creates an [AuthGate].
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, state) {
        if (state is AuthInitial) {
          return const Scaffold(
            body: Center(
              child: CircularProgressIndicator(),
            ),
          );
        }

        if (state is AuthAuthenticated) {
          return const MainShell();
        }

        return const LoginScreen();
      },
    );
  }
}
