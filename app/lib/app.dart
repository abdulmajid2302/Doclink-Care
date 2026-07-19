import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'core/navigation/app_routes.dart';
import 'core/navigation/auth_navigation.dart';
import 'core/storage/app_preferences.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/bloc/auth_state.dart';
import 'features/auth/presentation/pages/login_screen.dart';
import 'features/home/presentation/pages/main_shell.dart';
import 'features/onboarding/presentation/pages/role_selection_screen.dart';
import 'features/onboarding/presentation/pages/welcome_screen.dart';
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
          AppRoutes.home: (_) => const MainShell(),
        },
        home: const AppStartupGate(),
      ),
    );
  }
}

/// Routes users through onboarding, auth, and the authenticated shell.
class AppStartupGate extends StatefulWidget {
  const AppStartupGate({super.key});

  @override
  State<AppStartupGate> createState() => _AppStartupGateState();
}

class _AppStartupGateState extends State<AppStartupGate> {
  bool _loadingPrefs = true;
  bool _hasSeenOnboarding = false;

  @override
  void initState() {
    super.initState();
    _loadPrefs();
  }

  Future<void> _loadPrefs() async {
    final prefs = await AppPreferences.create();
    setState(() {
      _hasSeenOnboarding = prefs.hasSeenOnboarding;
      _loadingPrefs = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_loadingPrefs) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    if (!_hasSeenOnboarding) {
      return const WelcomeScreen();
    }

    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, state) {
        if (state is AuthInitial) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        if (state is AuthAuthenticated) {
          return const MainShell();
        }
        return const RoleSelectionScreen();
      },
    );
  }
}
