import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../auth/session.dart';
import 'route_guard.dart';
import '../../features/splash/splash_screen.dart';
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
import '../../features/doctor/doctor_queue_screen.dart';
import '../../features/doctor/doctor_pending_screen.dart';
import '../../features/doctor/doctor_rejected_screen.dart';
import '../../features/assistant/assistant_login_screen.dart';
import '../../features/assistant/assistant_home_screen.dart';
import '../../features/assistant/assistant_settings_screen.dart';
import '../../features/admin/admin_shell.dart';
import '../../features/admin/admin_login_screen.dart';
import '../../features/admin/admin_signup_screen.dart';
import '../../features/admin/admin_dashboard_view.dart';
import '../../features/admin/admin_doctors_view.dart';
import '../../features/admin/admin_patients_view.dart';
import '../../features/admin/admin_analytics_view.dart';
import '../../features/admin/admin_broadcast_view.dart';
import '../../features/admin/admin_reviews_view.dart';
import '../../features/admin/admin_security_view.dart';
import '../../features/patient/chat/ask_doctors_screen.dart';
import '../../features/patient/chat/patient_chat_screen.dart';
import '../../features/doctor/doctor_assistants_screen.dart';
import '../../features/doctor/doctor_inbox_screen.dart';
import '../../features/doctor/doctor_more_screen.dart';
import '../../features/doctor/doctor_reviews_screen.dart';
import '../../features/doctor/doctor_chats_screen.dart';
import '../../features/doctor/doctor_questions_screen.dart';
import '../../features/doctor/doctor_tasks_screen.dart';
import '../../features/doctor/doctor_memory_screen.dart';
import '../../features/doctor/doctor_emergency_screen.dart';

final GlobalKey<NavigatorState> _rootNavigatorKey = GlobalKey<NavigatorState>();

/// The app router. Re-evaluates its guards whenever the session changes, so
/// signing out (or an expired token) leaves a protected screen immediately and
/// the back stack cannot return to it.
final appRouterProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier<int>(0);
  ref.listen<SessionState>(sessionProvider, (_, _) => refresh.value++);
  ref.onDispose(refresh.dispose);

  return GoRouter(
  navigatorKey: _rootNavigatorKey,
  initialLocation: '/splash',
  refreshListenable: refresh,
  redirect: (context, state) =>
      guardRoute(ref.read(sessionProvider), state.matchedLocation),
  routes: [
    // Splash animation
    GoRoute(
      path: '/splash',
      builder: (context, state) => const SplashScreen(),
    ),
    GoRoute(
      path: '/welcome',
      redirect: (context, state) => '/patient',
    ),
    GoRoute(
      path: '/role-selection',
      redirect: (context, state) => '/patient',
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
      builder: (context, state) => ForgotPasswordScreen(role: state.uri.queryParameters['role'] ?? 'patient'),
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
    GoRoute(
      path: '/patient/chat',
      builder: (context, state) => PatientChatScreen(
        doctorId: state.uri.queryParameters['doctor'],
        threadId: state.uri.queryParameters['thread'],
      ),
    ),
    GoRoute(
      path: '/patient/ask',
      builder: (context, state) => const AskDoctorsScreen(),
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
      builder: (context, state) => DoctorAppointmentsScreen(initialStatus: state.uri.queryParameters['status']),
    ),
    GoRoute(
      path: '/doctor/inbox',
      builder: (context, state) => const DoctorInboxScreen(),
    ),
    GoRoute(
      path: '/doctor/chats',
      builder: (context, state) => const DoctorChatsScreen(),
    ),
    GoRoute(
      path: '/doctor/questions',
      builder: (context, state) => const DoctorQuestionsScreen(),
    ),
    GoRoute(
      path: '/doctor/tasks',
      builder: (context, state) => const DoctorTasksScreen(),
    ),
    GoRoute(
      path: '/doctor/memory',
      builder: (context, state) => const DoctorMemoryScreen(),
    ),
    GoRoute(
      path: '/doctor/emergency',
      builder: (context, state) => const DoctorEmergencyScreen(),
    ),
    GoRoute(
      path: '/doctor/more',
      builder: (context, state) => const DoctorMoreScreen(),
    ),
    GoRoute(
      path: '/doctor/reviews',
      builder: (context, state) => const DoctorReviewsScreen(),
    ),
    GoRoute(
      path: '/doctor/assistants',
      builder: (context, state) => const DoctorAssistantsScreen(),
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

    GoRoute(
      path: '/doctor/queue',
      builder: (context, state) => const DoctorQueueScreen(),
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
    GoRoute(
      path: '/assistant/queue',
      builder: (context, state) => const AssistantHomeScreen(initialTab: 1),
    ),
    GoRoute(
      path: '/assistant/walk-in',
      builder: (context, state) => const AssistantHomeScreen(initialTab: 2),
    ),
    GoRoute(
      path: '/assistant/slots',
      builder: (context, state) => const AssistantHomeScreen(initialTab: 3),
    ),
    GoRoute(
      path: '/assistant/appointments',
      builder: (context, state) => const AssistantHomeScreen(initialTab: 4),
    ),
    GoRoute(
      path: '/assistant/tasks',
      builder: (context, state) => const AssistantHomeScreen(initialTab: 5),
    ),
    GoRoute(
      path: '/assistant/patients',
      builder: (context, state) => const AssistantHomeScreen(initialTab: 6),
    ),
    GoRoute(
      path: '/assistant/settings',
      builder: (context, state) => const AssistantSettingsScreen(),
    ),

    // Admin (master-panel) — same obscure prefix as the web
    GoRoute(
      path: '/master-panel',
      redirect: (context, state) => '/master-panel/dashboard',
    ),
    GoRoute(
      path: '/master-panel/login',
      builder: (context, state) => const AdminLoginScreen(),
    ),
    GoRoute(
      path: '/master-panel/signup',
      builder: (context, state) => const AdminSignupScreen(),
    ),
    GoRoute(
      path: '/master-panel/dashboard',
      builder: (context, state) => const AdminShell(
        currentPage: 'dashboard',
        child: AdminDashboardView(),
      ),
    ),
    GoRoute(
      path: '/master-panel/doctors',
      builder: (context, state) => const AdminShell(
        currentPage: 'doctors',
        child: AdminDoctorsView(),
      ),
    ),
    GoRoute(
      path: '/master-panel/patients',
      builder: (context, state) => const AdminShell(
        currentPage: 'patients',
        child: AdminPatientsView(),
      ),
    ),
    GoRoute(
      path: '/master-panel/analytics',
      builder: (context, state) => const AdminShell(
        currentPage: 'analytics',
        child: AdminAnalyticsView(),
      ),
    ),
    GoRoute(
      path: '/master-panel/broadcast',
      builder: (context, state) => const AdminShell(
        currentPage: 'broadcast',
        child: AdminBroadcastView(),
      ),
    ),
    GoRoute(
      path: '/master-panel/reviews',
      builder: (context, state) => const AdminShell(
        currentPage: 'reviews',
        child: AdminReviewsView(),
      ),
    ),
    GoRoute(
      path: '/master-panel/security',
      builder: (context, state) => const AdminShell(
        currentPage: 'security',
        child: AdminSecurityView(),
      ),
    ),
  ],
  );
});
