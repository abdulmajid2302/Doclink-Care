import 'package:flutter/material.dart';

class AuthNavigation {
  AuthNavigation._();

  static final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

  static Future<void> redirectToLogin() async {
    final context = navigatorKey.currentContext;
    if (context == null || !context.mounted) {
      return;
    }

    Navigator.of(context).pushNamedAndRemoveUntil('/', (route) => false);
  }
}
