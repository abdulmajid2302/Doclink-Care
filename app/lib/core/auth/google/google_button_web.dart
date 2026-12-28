import 'dart:async';

import 'package:flutter/material.dart';
import 'package:google_sign_in_web/web_only.dart' as web;

import 'google_auth.dart';

/// Web: Google's own button (Google Identity Services). A completed sign-in
/// arrives on [GoogleAuth.idTokens].
Widget buildGoogleButton({required ValueChanged<String> onIdToken, required ValueChanged<String> onError}) {
  return _WebGoogleButton(onIdToken: onIdToken, onError: onError);
}

class _WebGoogleButton extends StatefulWidget {
  const _WebGoogleButton({required this.onIdToken, required this.onError});

  final ValueChanged<String> onIdToken;
  final ValueChanged<String> onError;

  @override
  State<_WebGoogleButton> createState() => _WebGoogleButtonState();
}

class _WebGoogleButtonState extends State<_WebGoogleButton> {
  StreamSubscription<String>? _sub;
  late final Future<void> _ready = GoogleAuth.ensureInitialized();

  @override
  void initState() {
    super.initState();
    _sub = GoogleAuth.idTokens.listen(
      widget.onIdToken,
      onError: (Object _) => widget.onError('Google sign-in failed. Please try again.'),
    );
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<void>(
      future: _ready,
      builder: (context, snap) {
        if (snap.hasError) {
          return const Text(
            'Google sign-in is unavailable right now.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 12, color: Color(0xFF94A3B8)),
          );
        }
        if (snap.connectionState != ConnectionState.done) return const SizedBox(height: 44);
        return LayoutBuilder(
          builder: (context, constraints) {
            final maxW = constraints.maxWidth.isFinite ? constraints.maxWidth : 280.0;
            final minW = maxW < 280 ? maxW.clamp(180.0, 280.0) : 280.0;
            return Center(
              child: SizedBox(
                height: 44,
                child: web.renderButton(
                  configuration: web.GSIButtonConfiguration(
                    theme: web.GSIButtonTheme.outline,
                    size: web.GSIButtonSize.large,
                    text: web.GSIButtonText.continueWith,
                    shape: web.GSIButtonShape.pill,
                    minimumWidth: minW,
                  ),
                ),
              ),
            );
          },
        );
      },
    );
  }
}

