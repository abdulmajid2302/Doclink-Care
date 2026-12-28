import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';

/// Google sign-in, using the same Google web client as the website and the
/// backend (`GOOGLE_CLIENT_ID`). The app gets a Google ID token and the
/// backend verifies it at `POST /patient/google-login`, exactly as for the web.
///
/// The client ID comes from `--dart-define=GOOGLE_CLIENT_ID=...` (a public
/// identifier, not a secret). Without it the Google button is hidden.
class GoogleAuth {
  GoogleAuth._();

  static const String clientId = String.fromEnvironment(
    'GOOGLE_CLIENT_ID',
    defaultValue: '823882294834-gn3h40b991ch1o6vgqkns78gu9bmlb50.apps.googleusercontent.com',
  );

  /// iPhone needs its own "iOS" OAuth client from Google Cloud
  /// (`--dart-define=GOOGLE_IOS_CLIENT_ID=...`) plus its reversed ID as a URL
  /// scheme in ios/Runner/Info.plist. Without it the button stays hidden on
  /// iPhone instead of failing when tapped.
  static const String iosClientId = String.fromEnvironment('GOOGLE_IOS_CLIENT_ID');

  static bool get _isIos => !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;

  static bool get isConfigured => clientId.trim().isNotEmpty && (!_isIos || iosClientId.trim().isNotEmpty);

  static Future<void>? _init;

  /// Initialises the plugin once.
  static Future<void> ensureInitialized() {
    return _init ??= GoogleSignIn.instance.initialize(
      // The web plugin needs the client ID; Android/iOS need it as the
      // server client ID so the ID token is issued for the backend.
      clientId: kIsWeb ? clientId : (_isIos ? iosClientId : null),
      serverClientId: kIsWeb ? null : clientId,
    );
  }

  /// ID tokens from completed sign-ins (the web button reports here).
  static Stream<String> get idTokens => GoogleSignIn.instance.authenticationEvents
      .where((e) => e is GoogleSignInAuthenticationEventSignIn)
      .map((e) => (e as GoogleSignInAuthenticationEventSignIn).user.authentication.idToken ?? '')
      .where((t) => t.isNotEmpty);

  /// Native flow (Android/iOS). Returns the ID token, or null if cancelled.
  static Future<String?> signInNative() async {
    await ensureInitialized();
    try {
      final account = await GoogleSignIn.instance.authenticate();
      return account.authentication.idToken;
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) return null;
      rethrow;
    }
  }

  /// Forgets the Google account on this device (called on app sign-out).
  static Future<void> signOut() async {
    if (!isConfigured || _init == null) return;
    try {
      await GoogleSignIn.instance.signOut();
    } catch (_) {}
  }
}
