import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

/// Flutter port of the web's `utils/firebasePhone.js` — Firebase Phone Auth
/// for the SMS password-reset flow.
///
/// The options are the same public web config the web build ships (client
/// API keys are meant to be public; verification happens on the backend
/// with `FIREBASE_PROJECT_ID`). Firebase is initialised lazily on first
/// use, exactly like the web's dynamic import, so nothing else in the app
/// depends on it.
const _firebaseOptions = FirebaseOptions(
  apiKey: 'AIzaSyAaRHPDsPxIbSyqAjRBTwlveUCD2s2jXgQ',
  appId: '1:871641333404:web:82e0aa3f0001c95d96b759',
  messagingSenderId: '871641333404',
  projectId: 'doclink-cebc6',
  authDomain: 'doclink-cebc6.firebaseapp.com',
);

Future<void> _ensureFirebase() async {
  if (Firebase.apps.isEmpty) {
    await Firebase.initializeApp(options: _firebaseOptions);
  }
}

/// `03001234567` / `923001234567` / `+92 300 1234567` → `+923001234567`,
/// or null when the number is not a valid Pakistani mobile — same rules as
/// the web's `toE164Pakistan`.
String? toE164Pakistan(String raw) {
  var p = raw.replaceAll(RegExp(r'\D'), '');
  if (p.isEmpty) return null;
  if (p.startsWith('92')) {
    p = p.substring(2);
  } else if (p.startsWith('0')) {
    p = p.substring(1);
  }
  if (p.length != 10 || !p.startsWith('3')) return null;
  return '+92$p';
}

/// Friendly text for Firebase phone-auth errors (web:
/// `getPhoneAuthErrorMessage`).
String phoneAuthErrorMessage(Object error) {
  final code = error is FirebaseAuthException ? error.code : '';
  return switch (code) {
    'auth/invalid-phone-number' =>
      'Enter a valid Pakistani mobile number, e.g. 03001234567.',
    'auth/invalid-verification-code' => 'Wrong code. Check the SMS and try again.',
    'auth/code-expired' => 'This code has expired. Request a new one.',
    'auth/too-many-requests' =>
      'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed' => 'Network error. Check your connection and try again.',
    'auth/quota-exceeded' => 'SMS quota reached for today. Please try again later.',
    'auth/captcha-check-failed' =>
      'Security check failed. Please try again in a moment.',
    _ => (error.toString().isNotEmpty ? error.toString() : 'Something went wrong. Please try again.'),
  };
}

/// One SMS reset session: send the code, then confirm it for an idToken.
class PhoneResetSession {
  ConfirmationResult? _webConfirmation;
  String? _verificationId;

  /// Sends the 6-digit SMS code. Throws on failure with a message from
  /// [phoneAuthErrorMessage].
  Future<void> sendCode(String phone) async {
    await _ensureFirebase();
    final auth = FirebaseAuth.instance;
    final e164 = toE164Pakistan(phone);
    if (e164 == null) {
      throw FirebaseAuthException(code: 'auth/invalid-phone-number');
    }
    _webConfirmation = null;
    _verificationId = null;

    if (kIsWeb) {
      // Invisible reCAPTCHA is created by the Flutter web plugin itself.
      _webConfirmation = await auth.signInWithPhoneNumber(e164);
      return;
    }

    // Native: manual code entry (no SMS auto-read in tests / desktop).
    final completer = Completer<void>();
    await auth.verifyPhoneNumber(
      phoneNumber: e164,
      verificationCompleted: (_) {}, // the user types the code in the UI
      verificationFailed: (e) {
        if (!completer.isCompleted) completer.completeError(e);
      },
      codeSent: (verificationId, _) {
        _verificationId = verificationId;
        if (!completer.isCompleted) completer.complete();
      },
      codeAutoRetrievalTimeout: (verificationId) {
        _verificationId ??= verificationId;
        if (!completer.isCompleted) completer.complete();
      },
    );
    await completer.future;
  }

  /// Confirms the code and returns the Firebase idToken for the backend.
  Future<String> confirmCode(String code) async {
    await _ensureFirebase();
    final auth = FirebaseAuth.instance;
    final trimmed = code.trim();

    if (kIsWeb) {
      final confirmation = _webConfirmation;
      if (confirmation == null) {
        throw FirebaseAuthException(code: 'auth/code-expired');
      }
      final credential = await confirmation.confirm(trimmed);
      final user = credential.user;
      if (user == null) throw FirebaseAuthException(code: 'auth/invalid-verification-code');
      return await user.getIdToken() ?? '';
    }

    final verificationId = _verificationId;
    if (verificationId == null) {
      throw FirebaseAuthException(code: 'auth/code-expired');
    }
    final credential = PhoneAuthProvider.credential(
      verificationId: verificationId,
      smsCode: trimmed,
    );
    final result = await auth.signInWithCredential(credential);
    final user = result.user;
    if (user == null) throw FirebaseAuthException(code: 'auth/invalid-verification-code');
    return await user.getIdToken() ?? '';
  }

  /// Back to square one (wrong number, expired code…).
  void reset() {
    _webConfirmation = null;
    _verificationId = null;
    try {
      FirebaseAuth.instance.signOut();
    } catch (_) {
      // Nothing to sign out of.
    }
  }
}
