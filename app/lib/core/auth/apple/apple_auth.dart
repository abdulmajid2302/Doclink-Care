import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';

import '../../l10n/app_lang.dart';
import '../../network/api_exception.dart';
import '../session.dart';

/// Sign in with Apple (iPhone and iPad only).
///
/// Apple requires it in any app that offers Google sign-in (App Store
/// guideline 4.8). The backend checks Apple's token at
/// `POST /patient/apple-login`.
///
/// Switched on with `--dart-define=APPLE_SIGN_IN=true` once the Apple
/// Developer account has the "Sign in with Apple" capability for the bundle
/// ID and the backend has `APPLE_CLIENT_IDS`. Until then the button is hidden.
class AppleAuth {
  AppleAuth._();

  static const bool _enabled = bool.fromEnvironment('APPLE_SIGN_IN');

  static bool get isAvailable => _enabled && !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;

  /// A one-time random value. Apple puts its SHA-256 inside the token and the
  /// backend checks it, so a stolen token cannot be replayed.
  static String _newNonce() {
    final r = Random.secure();
    return base64UrlEncode(List<int>.generate(32, (_) => r.nextInt(256))).replaceAll('=', '');
  }

  /// Shows Apple's sheet. Returns null when the person cancels.
  static Future<({AuthorizationCredentialAppleID credential, String nonce})?> _ask({bool withScopes = true}) async {
    final nonce = _newNonce();
    try {
      final credential = await SignInWithApple.getAppleIDCredential(
        scopes: withScopes ? const [AppleIDAuthorizationScopes.email, AppleIDAuthorizationScopes.fullName] : const [],
        nonce: sha256.convert(utf8.encode(nonce)).toString(),
      );
      return (credential: credential, nonce: nonce);
    } on SignInWithAppleAuthorizationException catch (e) {
      if (e.code == AuthorizationErrorCode.canceled) return null;
      throw ApiException(kind: ApiErrorKind.rejected, message: 'Apple sign-in did not finish. Please try again.'.tr);
    }
  }

  /// Signs in (or up). Returns false when the person cancelled.
  static Future<bool> signIn(WidgetRef ref) async {
    final result = await _ask();
    if (result == null) return false;
    final token = result.credential.identityToken;
    if (token == null || token.isEmpty) {
      throw ApiException(kind: ApiErrorKind.rejected, message: 'Apple sign-in did not finish. Please try again.'.tr);
    }
    await ref.read(sessionProvider.notifier).loginPatientWithApple(
          identityToken: token,
          nonce: result.nonce,
          givenName: result.credential.givenName,
          familyName: result.credential.familyName,
        );
    return true;
  }

  /// Before deleting an account: the person confirms with Apple again, and
  /// the fresh code lets the backend revoke DocLink's Apple access.
  /// Returns null when cancelled.
  static Future<String?> authorizationCodeForDeletion() async {
    final result = await _ask(withScopes: false);
    return result?.credential.authorizationCode;
  }
}

/// Apple's own black "Sign in with Apple" button (Apple's design rules ask
/// for this look). Handles the whole flow and reports back.
class AppleSignInButton extends ConsumerStatefulWidget {
  const AppleSignInButton({super.key, required this.onSignedIn, required this.onError});

  final VoidCallback onSignedIn;
  final ValueChanged<String> onError;

  @override
  ConsumerState<AppleSignInButton> createState() => _AppleSignInButtonState();
}

class _AppleSignInButtonState extends ConsumerState<AppleSignInButton> {
  bool _busy = false;

  Future<void> _go() async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      if (await AppleAuth.signIn(ref) && mounted) widget.onSignedIn();
    } on ApiException catch (e) {
      if (mounted) widget.onError(e.message);
    } catch (_) {
      if (mounted) widget.onError('Apple sign-in did not finish. Please try again.'.tr);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_busy) {
      return const SizedBox(
        height: 48,
        child: Center(child: SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2))),
      );
    }
    return SignInWithAppleButton(
      key: const Key('apple-sign-in'),
      text: 'Sign in with Apple'.tr,
      height: 48,
      borderRadius: const BorderRadius.all(Radius.circular(12)),
      onPressed: _go,
    );
  }
}
