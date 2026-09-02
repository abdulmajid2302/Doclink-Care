import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../core/auth/auth_provider.dart';
import '../core/theme/app_theme.dart';
import '../models/doctor.dart';
import '../models/user_role.dart';
import '../screens/assistant/assistant_screens.dart';
import '../screens/doctor/doctor_screens.dart';
import '../screens/login_screen.dart';
import '../screens/patient/appointments_screen.dart';
import '../screens/patient/doctor_booking_screen.dart';
import '../screens/patient/doctors_screen.dart';
import '../screens/patient/patient_shell.dart';
import '../screens/role_select_screen.dart';

GoRouter createAppRouter(AuthProvider auth) {
  return GoRouter(
    initialLocation: '/',
    refreshListenable: auth,
    redirect: (context, state) {
      if (auth.isLoading) return null;

      final path = state.uri.path;
      final isLogin = path.startsWith('/login');
      final isPublic = path == '/' || isLogin;

      if (!auth.isAuthenticated && !isPublic) {
        return '/';
      }

      if (auth.isAuthenticated && (path == '/' || isLogin)) {
        return auth.role?.homePath ?? '/';
      }

      if (auth.isAuthenticated && auth.role != null) {
        final rolePrefix = auth.role!.homePath;
        if (!path.startsWith(rolePrefix) && path != '/') {
          return rolePrefix;
        }
      }

      return null;
    },
    routes: [
      GoRoute(path: '/', builder: (_, __) => const RoleSelectScreen()),
      GoRoute(
        path: '/login/:role',
        builder: (context, state) {
          final roleName = state.pathParameters['role'] ?? 'patient';
          final role = UserRole.values.firstWhere(
            (r) => r.name == roleName,
            orElse: () => UserRole.patient,
          );
          return LoginScreen(role: role);
        },
      ),
      ShellRoute(
        builder: (_, __, child) => PatientShell(child: child),
        routes: [
          GoRoute(path: '/patient', builder: (_, __) => const PatientHomeScreen()),
          GoRoute(path: '/patient/appointments', builder: (_, __) => const PatientAppointmentsScreen()),
          GoRoute(path: '/patient/profile', builder: (_, __) => const PatientProfileScreen()),
        ],
      ),
      GoRoute(path: '/patient/doctors', builder: (_, __) => const DoctorsScreen()),
      GoRoute(
        path: '/patient/doctors/:id',
        builder: (context, state) {
          final extra = state.extra;
          if (extra is DoctorSummary) {
            return DoctorBookingScreen(doctor: extra);
          }
          return const Scaffold(body: Center(child: Text('Doctor not found')));
        },
      ),
      ShellRoute(
        builder: (_, __, child) => DoctorShell(child: child),
        routes: [
          GoRoute(path: '/doctor', builder: (_, __) => const DoctorDashboardScreen()),
          GoRoute(path: '/doctor/appointments', builder: (_, __) => const DoctorAppointmentsScreen()),
        ],
      ),
      ShellRoute(
        builder: (_, __, child) => AssistantShell(child: child),
        routes: [
          GoRoute(path: '/assistant', builder: (_, __) => const AssistantDashboardScreen()),
          GoRoute(path: '/assistant/appointments', builder: (_, __) => const AssistantAppointmentsScreen()),
        ],
      ),
    ],
    errorBuilder: (_, state) => Scaffold(
      body: Center(child: Text('Route not found: ${state.uri}')),
    ),
  );
}

class DocLinkApp extends StatelessWidget {
  const DocLinkApp({super.key, required this.router});

  final GoRouter router;

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'DocLink',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      routerConfig: router,
    );
  }
}
