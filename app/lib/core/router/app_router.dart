import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../features/welcome/welcome_screen.dart';
import '../../features/role_selection/role_selection_screen.dart';
import '../../features/auth/patient_login_screen.dart';
import '../../features/auth/patient_signup_screen.dart';
import '../../features/auth/doctor_login_screen.dart';
import '../../features/auth/doctor_signup_screen.dart';
import '../../features/auth/forgot_password_screen.dart';
import '../../features/patient/patient_dashboard.dart';
import '../../features/patient/patient_doctors_screen.dart';
import '../../features/patient/patient_appointments_screen.dart';
import '../../features/patient/patient_profile_screen.dart';
import '../../features/doctor/doctor_home_screen.dart';
import '../../features/doctor/doctor_appointments_screen.dart';
import '../../features/doctor/doctor_patients_screen.dart';
import '../../features/doctor/doctor_profile_screen.dart';
import '../../features/doctor/doctor_clinics_screen.dart';
import '../../features/doctor/doctor_settings_screen.dart';
import '../../features/doctor/doctor_pending_screen.dart';
import '../../features/doctor/doctor_rejected_screen.dart';
import '../../features/assistant/assistant_login_screen.dart';
import '../../features/assistant/assistant_home_screen.dart';
import '../../features/admin/admin_login_screen.dart';
import '../../features/admin/admin_dashboard_screen.dart';

final GlobalKey<NavigatorState> _rootNavigatorKey = GlobalKey<NavigatorState>();

final GoRouter appRouter = GoRouter(
  navigatorKey: _rootNavigatorKey,
  initialLocation: '/welcome',
  routes: [
    // Welcome & Role Selection
    GoRoute(
      path: '/welcome',
      builder: (context, state) => const WelcomeScreen(),
    ),
    GoRoute(
      path: '/role-selection',
      builder: (context, state) => const RoleSelectionScreen(),
    ),

    // Patient Auth
    GoRoute(
      path: '/patient/login',
      builder: (context, state) => const PatientLoginScreen(),
    ),
    GoRoute(
      path: '/patient/signup',
      builder: (context, state) => const PatientSignupScreen(),
    ),
    GoRoute(
      path: '/forgot-password',
      builder: (context, state) => const ForgotPasswordScreen(),
    ),

    // Patient Portal
    GoRoute(
      path: '/patient',
      builder: (context, state) => const PatientDashboard(),
    ),
    GoRoute(
      path: '/patient/doctors',
      builder: (context, state) => const PatientDoctorsScreen(),
    ),
    GoRoute(
      path: '/patient/appointments',
      builder: (context, state) => const PatientAppointmentsScreen(),
    ),
    GoRoute(
      path: '/patient/profile',
      builder: (context, state) => const PatientProfileScreen(),
    ),

    // Doctor Auth
    GoRoute(
      path: '/doctor/login',
      builder: (context, state) => const DoctorLoginScreen(),
    ),
    GoRoute(
      path: '/doctor/signup',
      builder: (context, state) => const DoctorSignupScreen(),
    ),
    GoRoute(
      path: '/doctor/pending',
      builder: (context, state) => const DoctorPendingScreen(),
    ),
    GoRoute(
      path: '/doctor/rejected',
      builder: (context, state) => const DoctorRejectedScreen(),
    ),

    // Doctor Portal
    GoRoute(
      path: '/doctor',
      builder: (context, state) => const DoctorHomeScreen(),
    ),
    GoRoute(
      path: '/doctor/home',
      builder: (context, state) => const DoctorHomeScreen(),
    ),
    GoRoute(
      path: '/doctor/appointments',
      builder: (context, state) => const DoctorAppointmentsScreen(),
    ),
    GoRoute(
      path: '/doctor/patients',
      builder: (context, state) => const DoctorPatientsScreen(),
    ),
    GoRoute(
      path: '/doctor/profile',
      builder: (context, state) => const DoctorProfileScreen(),
    ),
    GoRoute(
      path: '/doctor/clinics',
      builder: (context, state) => const DoctorClinicsScreen(),
    ),
    GoRoute(
      path: '/doctor/settings',
      builder: (context, state) => const DoctorSettingsScreen(),
    ),

    // Assistant
    GoRoute(
      path: '/assistant/login',
      builder: (context, state) => const AssistantLoginScreen(),
    ),
    GoRoute(
      path: '/assistant',
      builder: (context, state) => const AssistantHomeScreen(),
    ),
    GoRoute(
      path: '/assistant/home',
      builder: (context, state) => const AssistantHomeScreen(),
    ),

    // Admin
    GoRoute(
      path: '/master-panel/login',
      builder: (context, state) => const AdminLoginScreen(),
    ),
    GoRoute(
      path: '/master-panel/dashboard',
      builder: (context, state) => const AdminDashboardScreen(),
    ),
  ],
);
