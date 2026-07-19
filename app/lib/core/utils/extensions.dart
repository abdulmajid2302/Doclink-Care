import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../constants/app_constants.dart';
import '../constants/colors.dart';
import 'validators.dart';

/// String validation and formatting helpers used across the app.
extension StringExtensions on String {
  /// Returns `true` when this string is a valid email address.
  bool isValidEmail() => Validators.validateEmail(this);

  /// Returns `true` when this string is a valid Pakistani phone number.
  bool isValidPhone() => Validators.validatePhone(this);

  /// Returns `true` when this string meets the app password rules.
  bool isValidPassword() => Validators.validatePassword(this);
}

/// Date and time helpers for display and comparison.
extension DateTimeExtensions on DateTime {
  /// Formats this [DateTime] using [AppConstants.displayDateFormat] by default.
  String formattedDate([String? pattern]) {
    return DateFormat(pattern ?? AppConstants.displayDateFormat).format(this);
  }

  /// Returns `true` when this [DateTime] falls on the current local calendar day.
  bool isToday() {
    final now = DateTime.now();
    return year == now.year && month == now.month && day == now.day;
  }

  /// Returns `true` when this [DateTime] falls on the next local calendar day.
  bool isTomorrow() {
    final tomorrow = DateTime.now().add(const Duration(days: 1));
    return year == tomorrow.year &&
        month == tomorrow.month &&
        day == tomorrow.day;
  }
}

/// Convenience accessors and UI helpers for [BuildContext].
extension BuildContextExtensions on BuildContext {
  /// Returns the active [ThemeData] for this context.
  ThemeData get theme => Theme.of(this);

  /// Returns the active [TextTheme] for this context.
  TextTheme get textTheme => Theme.of(this).textTheme;

  /// Returns the active [ColorScheme] for this context.
  ColorScheme get colorScheme => Theme.of(this).colorScheme;

  /// Returns the active [MediaQueryData] for this context.
  MediaQueryData get mediaQuery => MediaQuery.of(this);

  /// Returns the total screen size from [MediaQuery].
  Size get screenSize => mediaQuery.size;

  /// Returns the screen width in logical pixels.
  double get screenWidth => screenSize.width;

  /// Returns the screen height in logical pixels.
  double get screenHeight => screenSize.height;

  /// Dismisses the current keyboard focus, if any.
  void hideKeyboard() => FocusManager.instance.primaryFocus?.unfocus();

  /// Shows a short success [SnackBar] with the given [message].
  void showSuccessSnackBar(String message) {
    _showSnackBar(
      message: message,
      backgroundColor: AppColors.successGreen,
    );
  }

  /// Shows a short error [SnackBar] with the given [message].
  void showErrorSnackBar(String message) {
    _showSnackBar(
      message: message,
      backgroundColor: AppColors.errorRed,
    );
  }

  /// Shows a neutral [SnackBar] with the given [message].
  void showInfoSnackBar(String message) {
    _showSnackBar(
      message: message,
      backgroundColor: AppColors.primaryDarkNavy,
    );
  }

  /// Pushes [page] onto the navigation stack.
  Future<T?> pushPage<T>(Widget page) {
    return Navigator.of(this).push<T>(
      MaterialPageRoute<T>(builder: (_) => page),
    );
  }

  /// Replaces the current route with [page].
  Future<T?> pushReplacementPage<T extends Object?, TO extends Object?>(
    Widget page, {
    TO? result,
  }) {
    return Navigator.of(this).pushReplacement<T, TO>(
      MaterialPageRoute<T>(builder: (_) => page),
      result: result,
    );
  }

  /// Pops the current route if possible.
  void popPage<T extends Object?>([T? result]) {
    if (Navigator.of(this).canPop()) {
      Navigator.of(this).pop<T>(result);
    }
  }

  void _showSnackBar({
    required String message,
    required Color backgroundColor,
  }) {
    ScaffoldMessenger.of(this)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(
            message,
            style: textTheme.labelLarge,
          ),
          backgroundColor: backgroundColor,
          behavior: SnackBarBehavior.floating,
        ),
      );
  }
}
