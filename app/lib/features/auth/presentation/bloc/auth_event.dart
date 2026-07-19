/// Base class for authentication events.
abstract class AuthEvent {
  /// Creates an [AuthEvent].
  const AuthEvent();
}

/// Event fired when a user submits the sign-up form.
class SignUpEvent extends AuthEvent {
  /// Creates a [SignUpEvent].
  const SignUpEvent({
    required this.email,
    required this.password,
    required this.fullName,
    required this.phone,
  });

  /// User email address.
  final String email;

  /// User password.
  final String password;

  /// User full name.
  final String fullName;

  /// User phone number.
  final String phone;
}

/// Event fired when a user submits the sign-in form.
class SignInEvent extends AuthEvent {
  /// Creates a [SignInEvent].
  const SignInEvent({
    required this.email,
    required this.password,
  });

  /// User email address.
  final String email;

  /// User password.
  final String password;
}

/// Event fired when the user requests logout.
class SignOutEvent extends AuthEvent {
  /// Creates a [SignOutEvent].
  const SignOutEvent();
}

/// Event fired when the user requests a password reset email.
class ResetPasswordEvent extends AuthEvent {
  /// Creates a [ResetPasswordEvent].
  const ResetPasswordEvent({required this.email});

  /// Account email address.
  final String email;
}

/// Event fired to determine whether a user is already authenticated.
class CheckAuthStatusEvent extends AuthEvent {
  /// Creates a [CheckAuthStatusEvent].
  const CheckAuthStatusEvent();
}
