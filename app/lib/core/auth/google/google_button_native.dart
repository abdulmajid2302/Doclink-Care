import 'package:flutter/material.dart';

import 'google_auth.dart';

/// Android/iOS: our own "Continue with Google" button that opens the native
/// account picker.
Widget buildGoogleButton({required ValueChanged<String> onIdToken, required ValueChanged<String> onError}) {
  return _NativeGoogleButton(onIdToken: onIdToken, onError: onError);
}

class _NativeGoogleButton extends StatefulWidget {
  const _NativeGoogleButton({required this.onIdToken, required this.onError});

  final ValueChanged<String> onIdToken;
  final ValueChanged<String> onError;

  @override
  State<_NativeGoogleButton> createState() => _NativeGoogleButtonState();
}

class _NativeGoogleButtonState extends State<_NativeGoogleButton> {
  bool _busy = false;

  Future<void> _tap() async {
    setState(() => _busy = true);
    try {
      final token = await GoogleAuth.signInNative();
      if (token != null && token.isNotEmpty) widget.onIdToken(token);
    } catch (_) {
      widget.onError('Google sign-in failed. Please try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 48,
      child: OutlinedButton(
        key: const Key('google-sign-in'),
        style: OutlinedButton.styleFrom(
          shape: const StadiumBorder(),
          side: const BorderSide(color: Color(0xFFDADCE0)),
          foregroundColor: const Color(0xFF3C4043),
          backgroundColor: Colors.white,
        ),
        onPressed: _busy ? null : _tap,
        child: _busy
            ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
            : const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text('G', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF4285F4))),
                  SizedBox(width: 10),
                  Flexible(
                    child: Text(
                      'Continue with Google',
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontFamily: 'Inter', fontWeight: FontWeight.w600, fontSize: 14),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}
