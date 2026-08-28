import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'core/navigation/app_routes.dart';
import 'core/navigation/auth_navigation.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/bloc/auth_state.dart';
import 'features/auth/presentation/pages/login_screen.dart';
import 'features/home/presentation/pages/patient_main_shell.dart';
import 'core/constants/app_constants.dart';
import 'features/onboarding/presentation/pages/splash_screen.dart';
import 'service_locator.dart';
import 'shared/themes/app_theme.dart';

/// Root widget for the DocLink Flutter application.
class MyApp extends StatelessWidget {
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
          AppRoutes.home: (_) => const PatientMainShell(),
        },
        home: const AppStartupGate(),
      ),
    );
  }
}

/// Shows animated splash, then opens the patient experience by default.
class AppStartupGate extends StatefulWidget {
  const AppStartupGate({super.key});

  @override
  State<AppStartupGate> createState() => _AppStartupGateState();
}

class _AppStartupGateState extends State<AppStartupGate> {
  bool _splashFinished = false;

  @override
  void initState() {
    super.initState();
    Future<void>.delayed(AppConstants.splashDuration, () {
      if (mounted) {
        setState(() => _splashFinished = true);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, state) {
        final authReady = state is! AuthInitial;
        final showSplash = !_splashFinished || !authReady;

        return AnimatedSwitcher(
          duration: const Duration(milliseconds: 700),
          switchInCurve: Curves.easeOutCubic,
          switchOutCurve: Curves.easeInCubic,
          child: showSplash
              ? const SplashScreen(key: ValueKey('splash'))
              : const PatientMainShell(key: ValueKey('patient_home')),
        );
      },
    );
  }
}
