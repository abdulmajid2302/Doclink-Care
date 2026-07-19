import 'package:flutter/material.dart';

import '../constants/app_constants.dart';

/// Shared page transition helpers for authentication flows.
class AppRoutes {
  AppRoutes._();

  static const String login = '/login';
  static const String signup = '/signup';
  static const String forgotPassword = '/forgot-password';
  static const String home = '/home';

  /// Builds a route that slides in from the right.
  static Route<T> slideRoute<T>(Widget page) {
    return PageRouteBuilder<T>(
      transitionDuration: AppConstants.pageTransition,
      reverseTransitionDuration: AppConstants.pageTransition,
      pageBuilder: (context, animation, secondaryAnimation) => page,
      transitionsBuilder: (context, animation, secondaryAnimation, child) {
        final offsetAnimation = Tween<Offset>(
          begin: const Offset(1, 0),
          end: Offset.zero,
        ).animate(CurvedAnimation(
          parent: animation,
          curve: Curves.easeOutCubic,
        ));

        return SlideTransition(
          position: offsetAnimation,
          child: child,
        );
      },
    );
  }
}
