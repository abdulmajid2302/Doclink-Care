import '../constants/strings.dart';

class Validators {
  Validators._();

  static final RegExp _emailRegex = RegExp(
    r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$',
  );

  static final RegExp _passwordRegex = RegExp(
    r'^(?=.*[A-Za-z])(?=.*\d).{8,}$',
  );

  static final RegExp _pakistanPhoneRegex = RegExp(
    r'^(?:\+92|0092|92|0)?3[0-9]{9}$',
  );

  static final RegExp _nameRegex = RegExp(
    r"^[A-Za-z\s'.-]{2,}$",
  );

  static bool validateEmail(String email) {
    return _emailRegex.hasMatch(email.trim());
  }

  static bool validatePassword(String password) {
    return _passwordRegex.hasMatch(password);
  }

  static bool validatePhone(String phone) {
    final normalized = phone.replaceAll(RegExp(r'[\s-]'), '');
    return _pakistanPhoneRegex.hasMatch(normalized);
  }

  static bool validateName(String name) {
    return _nameRegex.hasMatch(name.trim());
  }

  static String? emailError(String email) {
    if (email.trim().isEmpty) {
      return AppStrings.requiredField;
    }
    if (!validateEmail(email)) {
      return AppStrings.invalidEmail;
    }
    return null;
  }

  static String? passwordError(String password) {
    if (password.isEmpty) {
      return AppStrings.requiredField;
    }
    if (!validatePassword(password)) {
      return AppStrings.invalidPassword;
    }
    return null;
  }

  static String? phoneError(String phone) {
    if (phone.trim().isEmpty) {
      return AppStrings.requiredField;
    }
    if (!validatePhone(phone)) {
      return AppStrings.invalidPhone;
    }
    return null;
  }

  static String? nameError(String name) {
    if (name.trim().isEmpty) {
      return AppStrings.requiredField;
    }
    if (!validateName(name)) {
      return AppStrings.invalidName;
    }
    return null;
  }

  static String? confirmPasswordError(String password, String confirmPassword) {
    if (confirmPassword.isEmpty) {
      return AppStrings.requiredField;
    }
    if (password != confirmPassword) {
      return AppStrings.passwordMismatch;
    }
    return null;
  }
}
