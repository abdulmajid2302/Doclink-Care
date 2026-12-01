import 'package:flutter/foundation.dart';

/// Build-time configuration.
///
/// Values come from `--dart-define-from-file=.env` (see `.env.example`), so no
/// URL or key is committed in source. Example:
///
///     flutter run --dart-define-from-file=.env
class Env {
  Env._();

  static const String _apiBaseUrl = String.fromEnvironment('API_BASE_URL');
  static const int _apiTimeoutSeconds =
      int.fromEnvironment('API_TIMEOUT', defaultValue: 45);

  /// REST base URL including the `/api` prefix, without a trailing slash.
  static String get apiBaseUrl {
    final configured = _apiBaseUrl.trim();
    if (configured.isNotEmpty) {
      // Patient data and the session token must never travel unencrypted.
      if (kReleaseMode && !configured.toLowerCase().startsWith('https://')) {
        throw StateError('API_BASE_URL must use https:// in release builds.');
      }
      return _stripTrailingSlashes(configured);
    }
    if (kReleaseMode) {
      throw StateError(
        'API_BASE_URL is not set. Build with --dart-define-from-file=.env',
      );
    }
    // Debug-only convenience: a backend started locally with `npm run dev`.
    // The Android emulator reaches the host machine through 10.0.2.2.
    final isAndroid =
        !kIsWeb && defaultTargetPlatform == TargetPlatform.android;
    return isAndroid ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api';
  }

  /// Server origin (no `/api`), used for Socket.IO and relative upload paths.
  static String get serverOrigin {
    final base = apiBaseUrl;
    return base.endsWith('/api') ? base.substring(0, base.length - 4) : base;
  }

  /// The public website (legal pages, help center). Override with
  /// `--dart-define=WEB_URL=https://…` for another deployment.
  static String get webOrigin {
    const configured = String.fromEnvironment('WEB_URL');
    return _stripTrailingSlashes(configured.trim().isEmpty ? 'https://doclink.life' : configured.trim());
  }

  static Duration get apiTimeout => Duration(seconds: _apiTimeoutSeconds);

  static String _stripTrailingSlashes(String value) {
    var out = value;
    while (out.endsWith('/')) {
      out = out.substring(0, out.length - 1);
    }
    return out;
  }
}
