import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/env.dart';
import '../network/api_client.dart';
import '../network/api_exception.dart';
import 'token_storage.dart';
import 'google/google_auth.dart';

/// Roles the mobile app supports.
enum UserRole {
  patient('patient', '/patient/profile', '/patient/logout', '/patient'),
  doctor('doctor', '/doctor/profile', '/doctor/logout', '/doctor/home'),
  assistant(
    'assistant',
    '/clinic/assistant/profile',
    '/clinic/assistant/logout',
    '/assistant/home',
  ),
  admin(
    'admin',
    '/master-panel/me',
    '/master-panel/logout',
    '/master-panel/dashboard',
  );

  const UserRole(this.id, this.profilePath, this.logoutPath, this.homeRoute);

  /// The `role` claim the backend puts in the JWT.
  final String id;
  final String profilePath;
  final String logoutPath;

  /// Where this role lands after signing in.
  final String homeRoute;

  /// Admin lives behind the obscure `/master-panel` prefix on the web,
  /// not `/admin/login` like the other roles.
  String get loginRoute =>
      this == UserRole.admin ? '/master-panel/login' : '/$id/login';

  static UserRole? fromId(String? id) {
    for (final role in values) {
      if (role.id == id) return role;
    }
    return null;
  }
}

enum SessionStatus {
  /// Storage has not been read yet (first frames after launch).
  unknown,
  signedOut,
  signedIn,
}

class SessionState {
  const SessionState({
    required this.status,
    this.role,
    this.token,
    this.user = const {},
    this.notice,
  });

  const SessionState.unknown() : this(status: SessionStatus.unknown);

  final SessionStatus status;
  final UserRole? role;
  final String? token;

  /// The account object exactly as the backend returned it.
  final Map<String, dynamic> user;

  /// Why the user was signed out involuntarily (expired session, suspended
  /// account…). Shown once on the login screen, like the web's `authError`.
  final String? notice;

  bool get isSignedIn => status == SessionStatus.signedIn;
  bool hasRole(UserRole r) => isSignedIn && role == r;

  String get userName => user['name']?.toString() ?? '';
  String get userEmail => user['email']?.toString() ?? '';
  String get userId =>
      (user['_id'] ?? user['id'])?.toString() ?? '';
}

/// Lets code that is not built on Riverpod yet (the static patient and doctor
/// services) read the current token. Remove once those services are migrated.
class SessionBridge {
  SessionBridge._();
  static String? token;
}

final tokenStorageProvider =
    Provider<TokenStorage>((ref) => const SecureTokenStorage());

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient(
    baseUrl: Env.apiBaseUrl,
    timeout: Env.apiTimeout,
    readToken: () => ref.read(sessionProvider).token,
    onSessionInvalid: (error) =>
        ref.read(sessionProvider.notifier).handleSessionInvalid(error),
    onTokenRefreshed: (token) =>
        ref.read(sessionProvider.notifier).adoptRefreshedToken(token),
  );
});

/// The password was right but this device is new: a 6-digit code was
/// emailed, and the sign-in finishes with [SessionController.verifyDevice].
class DeviceChallenge {
  const DeviceChallenge({
    required this.role,
    required this.challengeId,
    required this.maskedEmail,
    required this.message,
  });

  final UserRole role;
  final String challengeId;
  final String maskedEmail;
  final String message;
}

/// The admin password was right but two-factor auth is on: the sign-in
/// finishes with [SessionController.verifyAdminMfa].
class AdminMfaChallenge {
  const AdminMfaChallenge({required this.mfaToken, required this.message});

  final String mfaToken;
  final String message;
}

final sessionProvider =
    NotifierProvider<SessionController, SessionState>(SessionController.new);

class SessionController extends Notifier<SessionState> {
  /// Sent with every login so the account's "active sessions" list on the web
  /// shows this device by name.
  static const String deviceLabel = 'DocLink Android app';

  @override
  SessionState build() => const SessionState.unknown();

  ApiClient get _api => ref.read(apiClientProvider);
  TokenStorage get _storage => ref.read(tokenStorageProvider);

  void _set(SessionState next) {
    SessionBridge.token = next.token;
    state = next;
  }

  /// Restores the saved session at launch.
  ///
  /// Like the web app: show the cached account immediately, then confirm it
  /// with the role's profile endpoint. Only a 401/removed/suspended reply signs
  /// the user out; being offline keeps the cached session.
  Future<void> restore() async {
    final stored = await _storage.read();
    final role = UserRole.fromId(stored?.role);
    if (stored == null || role == null) {
      _set(const SessionState(status: SessionStatus.signedOut));
      return;
    }
    _set(SessionState(
      status: SessionStatus.signedIn,
      role: role,
      token: stored.token,
      user: stored.user,
    ));
    unawaited(refreshProfile());
  }

  /// Re-reads the signed-in account from the backend.
  Future<void> refreshProfile() async {
    final role = state.role;
    final token = state.token;
    if (!state.isSignedIn || role == null || token == null) return;
    try {
      final res = await _api.get(role.profilePath);
      final data = res['data'];
      // Ignore the reply if the user signed out or switched account meanwhile.
      if (data is Map && state.token == token) {
        final user = Map<String, dynamic>.from(data);
        _set(SessionState(
          status: SessionStatus.signedIn,
          role: role,
          token: token,
          user: user,
        ));
        await _storage.write(
          StoredSession(token: token, role: role.id, user: user),
        );
      }
    } on ApiException {
      // 401 / removed / suspended are handled by [handleSessionInvalid];
      // network errors keep the cached session.
    }
  }

  /// Returns null when signed in, or a [DeviceChallenge] when this device
  /// must confirm an emailed code first.
  Future<DeviceChallenge?> loginPatient({
    required String email,
    required String password,
  }) =>
      _login(UserRole.patient, '/patient/login', email, password);

  /// Signs a patient in (or up) with a Google ID token, verified by the
  /// backend at `POST /patient/google-login` exactly as for the website.
  Future<void> loginPatientWithGoogle(String idToken) async {
    final res = await _api.post(
      '/patient/google-login',
      skipAuth: true,
      body: {'credential': idToken, 'deviceLabel': deviceLabel, 'deviceId': await _storage.deviceId()},
    );
    await startSession(role: UserRole.patient, response: res);
  }

  /// Signs a patient in (or up) with Sign in with Apple. The backend checks
  /// Apple's token and the nonce at `POST /patient/apple-login`.
  Future<void> loginPatientWithApple({
    required String identityToken,
    required String nonce,
    String? givenName,
    String? familyName,
  }) async {
    final res = await _api.post(
      '/patient/apple-login',
      skipAuth: true,
      body: {
        'identityToken': identityToken,
        'nonce': nonce,
        'givenName': ?givenName,
        'familyName': ?familyName,
        'deviceLabel': deviceLabel,
        'deviceId': await _storage.deviceId(),
      },
    );
    await startSession(role: UserRole.patient, response: res);
  }

  /// Throws an [ApiException] whose `data['verificationStatus']` is
  /// `pending` or `rejected` when the doctor is not approved yet.
  Future<DeviceChallenge?> loginDoctor({
    required String email,
    required String password,
  }) =>
      _login(UserRole.doctor, '/doctor/login', email, password);

  Future<DeviceChallenge?> loginAssistant({
    required String email,
    required String password,
  }) =>
      _login(UserRole.assistant, '/clinic/assistant/login', email, password);

  /// Admin sign-in. Returns an [AdminMfaChallenge] when the account has
  /// two-factor auth enabled (web: the `requiresMfa` step); otherwise the
  /// session starts immediately.
  Future<AdminMfaChallenge?> loginAdmin({
    required String email,
    required String password,
  }) async {
    final res = await _api.post(
      '/master-panel/login',
      skipAuth: true,
      body: {'email': email.trim(), 'password': password},
    );
    if (res['requiresMfa'] == true) {
      return AdminMfaChallenge(
        mfaToken: res['mfaToken']?.toString() ?? '',
        message: res['message']?.toString() ??
            'Enter the 6-digit code from your authenticator app.',
      );
    }
    await startSession(role: UserRole.admin, response: res);
    return null;
  }

  /// Completes the admin sign-in with an authenticator code, a backup
  /// code, or the manual-entry TOTP secret.
  Future<void> verifyAdminMfa({
    required String mfaToken,
    String? code,
    String? backupCode,
    String? mfaSecret,
  }) async {
    final res = await _api.post(
      '/master-panel/mfa/verify-login',
      skipAuth: true,
      body: {
        'mfaToken': mfaToken,
        if (code != null && code.isNotEmpty) 'code': code,
        if (backupCode != null && backupCode.isNotEmpty)
          'backupCode': backupCode,
        if (mfaSecret != null && mfaSecret.isNotEmpty) 'mfaSecret': mfaSecret,
      },
    );
    await startSession(role: UserRole.admin, response: res);
  }

  Future<DeviceChallenge?> _login(
    UserRole role,
    String path,
    String email,
    String password,
  ) async {
    final res = await _api.post(
      path,
      skipAuth: true,
      body: {
        'email': email.trim(),
        'password': password,
        'deviceLabel': deviceLabel,
        'deviceId': await _storage.deviceId(),
      },
    );
    if (res['requiresDeviceVerification'] == true) {
      return DeviceChallenge(
        role: role,
        challengeId: res['challengeId']?.toString() ?? '',
        maskedEmail: res['maskedEmail']?.toString() ?? '',
        message: res['message']?.toString() ?? 'We sent a 6-digit code to your email.',
      );
    }
    await startSession(role: role, response: res);
    return null;
  }

  /// Finishes a new-device sign-in with the emailed code.
  Future<void> verifyDevice(DeviceChallenge challenge, String code) async {
    final res = await _api.post(
      '/auth/device/verify',
      skipAuth: true,
      body: {
        'challengeId': challenge.challengeId,
        'code': code.trim(),
        'deviceId': await _storage.deviceId(),
        'deviceLabel': deviceLabel,
      },
    );
    await startSession(role: challenge.role, response: res);
  }

  /// Asks for a fresh code; returns the server's message.
  Future<String> resendDeviceCode(DeviceChallenge challenge) async {
    final res = await _api.post(
      '/auth/device/resend',
      skipAuth: true,
      body: {'challengeId': challenge.challengeId},
    );
    return res['message']?.toString() ?? 'A new code was sent.';
  }

  /// Rolling session: the server issued a fresh token for this session.
  void adoptRefreshedToken(String token) {
    final role = state.role;
    if (!state.isSignedIn || role == null || token == state.token) return;
    _set(SessionState(status: SessionStatus.signedIn, role: role, token: token, user: state.user));
    unawaited(_storage.write(StoredSession(token: token, role: role.id, user: state.user)));
  }

  /// Starts a session from any auth response that carries `token` + `data`
  /// (login, signup, Google or phone sign-in).
  Future<void> startSession({
    required UserRole role,
    required Map<String, dynamic> response,
  }) async {
    final token = response['token']?.toString() ?? '';
    if (token.isEmpty) {
      throw const ApiException(
        kind: ApiErrorKind.server,
        message: ApiClient.genericError,
      );
    }
    final data = response['data'];
    final user =
        data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};

    await _storage.write(StoredSession(token: token, role: role.id, user: user));
    _set(SessionState(
      status: SessionStatus.signedIn,
      role: role,
      token: token,
      user: user,
    ));

    // The web does the same for patients: the login payload is partial.
    if (role == UserRole.patient || role == UserRole.admin) {
      unawaited(refreshProfile());
    }
  }

  /// Signs out. The local session is cleared even if the server call fails,
  /// exactly as the web does.
  Future<void> logout() async {
    final role = state.role;
    if (state.isSignedIn && role != null) {
      try {
        await _api.post(role.logoutPath);
      } on ApiException {
        // Local logout still proceeds.
      }
    }
    await GoogleAuth.signOut();
    await _clear();
  }

  /// Web parity: after 30 minutes without interaction the session ends.
  Future<void> signOutForInactivity() async {
    final role = state.role;
    if (!state.isSignedIn || role == null) return;
    try {
      await _api.post(role.logoutPath);
    } on ApiException {
      // The local session still ends.
    }
    await _clear(notice: 'Signed out due to inactivity', lastRole: role);
  }

  /// The backend refused our token: sign out and remember why.
  void handleSessionInvalid(ApiException error) {
    if (!state.isSignedIn) return;
    final String notice;
    if (error.isAccountRemoved) {
      notice = error.message.isNotEmpty
          ? error.message
          : 'Your account has been permanently removed by an administrator.';
    } else if (error.isAccountSuspended) {
      notice = error.message.isNotEmpty
          ? error.message
          : 'Your account has been suspended. Please contact support.';
    } else if (error.code == 'SESSION_IDLE') {
      notice = 'You were signed out after 1 hour of inactivity. Please sign in again.';
    } else {
      notice = 'Your session has expired. Please sign in again.';
    }
    final role = state.role;
    unawaited(_clear(notice: notice, lastRole: role));
  }

  /// Returns the pending sign-out notice and clears it.
  String? takeNotice() {
    final notice = state.notice;
    if (notice != null) {
      _set(SessionState(status: state.status, role: state.role));
    }
    return notice;
  }

  Future<void> _clear({String? notice, UserRole? lastRole}) async {
    // Keep the role on a forced sign-out so the router can send the user to
    // that role's login screen.
    _set(SessionState(
      status: SessionStatus.signedOut,
      role: notice != null ? lastRole : null,
      notice: notice,
    ));
    await _storage.clear();
  }
}
