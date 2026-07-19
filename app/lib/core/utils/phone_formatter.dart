import 'package:flutter/services.dart';

/// Formats Pakistani phone numbers while the user types.
class PhoneInputFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final raw = newValue.text.replaceAll(RegExp(r'[\s-]'), '');
    if (raw.isEmpty) {
      return newValue.copyWith(text: '');
    }

    if (raw.startsWith('+')) {
      final digits = raw.replaceAll(RegExp(r'[^\d+]'), '');
      return newValue.copyWith(
        text: digits,
        selection: TextSelection.collapsed(offset: digits.length),
      );
    }

    final digitsOnly = raw.replaceAll(RegExp(r'\D'), '');
    final limited = digitsOnly.length > 11 ? digitsOnly.substring(0, 11) : digitsOnly;

    return newValue.copyWith(
      text: limited,
      selection: TextSelection.collapsed(offset: limited.length),
    );
  }
}

/// Calculates password strength for the sign-up form.
enum PasswordStrength {
  /// Password does not meet minimum requirements.
  weak,

  /// Password meets basic mixed-character requirements.
  medium,

  /// Password meets strong length and complexity requirements.
  strong,
}

/// Utility helpers for password strength evaluation.
class PasswordStrengthHelper {
  PasswordStrengthHelper._();

  /// Returns the strength level for the given [password].
  static PasswordStrength evaluate(String password) {
    if (password.length < 6 || !password.contains(RegExp(r'[A-Z]'))) {
      return PasswordStrength.weak;
    }

    final hasUppercase = password.contains(RegExp(r'[A-Z]'));
    final hasNumber = password.contains(RegExp(r'\d'));

    if (password.length >= 8 && hasUppercase && hasNumber) {
      return PasswordStrength.strong;
    }

    if (hasUppercase && hasNumber) {
      return PasswordStrength.medium;
    }

    return PasswordStrength.weak;
  }
}
