import '../auth/session.dart';

/// Decides where a navigation should really go, given the session.
///
/// Mirrors the web's `ProtectedRoute`:
/// - the patient dashboard is public (guests browse doctors and use the AI);
/// - the doctor and assistant portals need that role;
/// - a signed-in user on the wrong portal is sent to their own home;
/// - a signed-in user opening a login/signup screen is sent home.
///
/// Returns the redirect target, or null to allow the navigation.
String? guardRoute(SessionState session, String location) {
  // Until storage has been read, only the splash screen may show.
  if (session.status == SessionStatus.unknown) {
    return location == '/splash' ? null : '/splash';
  }

  final required = requiredRoleFor(location);

  if (!session.isSignedIn) {
    if (required == null) return null;
    return required.loginRoute;
  }

  final role = session.role!;
  if (required != null && required != role) return role.homeRoute;
  if (_authScreens.contains(location)) return role.homeRoute;
  return null;
}

const _authScreens = {
  '/patient/login',
  '/patient/signup',
  '/forgot-password',
  '/doctor/login',
  '/doctor/signup',
  '/assistant/login',
  '/master-panel/login',
  '/master-panel/signup',
};

/// Doctor routes that must stay reachable without a doctor session.
const _doctorPublic = {
  '/doctor/login',
  '/doctor/signup',
  '/doctor/pending',
  '/doctor/rejected',
  '/doctor/forgot-password',
};

const _assistantPublic = {
  '/assistant/login',
  '/assistant/forgot-password',
};

const _adminPublic = {
  '/master-panel/login',
  '/master-panel/signup',
};

/// The role a location needs, or null when it is public.
UserRole? requiredRoleFor(String location) {
  if (location == '/master-panel' || location.startsWith('/master-panel/')) {
    return _adminPublic.contains(location) ? null : UserRole.admin;
  }
  if (location == '/doctor' || location.startsWith('/doctor/')) {
    return _doctorPublic.contains(location) ? null : UserRole.doctor;
  }
  if (location == '/assistant' || location.startsWith('/assistant/')) {
    return _assistantPublic.contains(location) ? null : UserRole.assistant;
  }
  return null;
}
