import 'package:flutter/material.dart';

import 'google_auth.dart';
import 'google_button_native.dart' if (dart.library.js_interop) 'google_button_web.dart' as impl;

/// "Continue with Google" for the current platform, or nothing when the
/// Google client ID was not provided at build time.
class GoogleSignInButton extends StatelessWidget {
  const GoogleSignInButton({super.key, required this.onIdToken, required this.onError});

  final ValueChanged<String> onIdToken;
  final ValueChanged<String> onError;

  @override
  Widget build(BuildContext context) {
    if (!GoogleAuth.isConfigured) return const SizedBox.shrink();
    return impl.buildGoogleButton(onIdToken: onIdToken, onError: onError);
  }
}
