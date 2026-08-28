import '../../data/models/auth_response_model.dart';
import '../../data/models/user_model.dart';

/// Base class for authentication states.
abstract class AuthState {
  /// Creates an [AuthState].
  const AuthState();
}

/// Initial authentication state before any action is taken.
class AuthInitial extends AuthState {
  /// Creates an [AuthInitial] state.
  const AuthInitial();
}

/// State emitted while an authentication operation is in progress.
class AuthLoading extends AuthState {
  /// Creates an [AuthLoading] state.
  const AuthLoading();
}

/// State emitted after a successful sign-up operation.
class AuthSignUpSuccess extends AuthState {
  /// Creates an [AuthSignUpSuccess] state.
  const AuthSignUpSuccess(this.response);

  /// Authentication response returned by the API.
  final AuthResponseModel response;
}

/// State emitted after a successful sign-in operation.
class AuthSignInSuccess extends AuthState {
  /// Creates an [AuthSignInSuccess] state.
  const AuthSignInSuccess(this.response);

  /// Authentication response returned by the API.
  final AuthResponseModel response;
}

/// State emitted after a successful logout operation.
class AuthSignOutSuccess extends AuthState {
  /// Creates an [AuthSignOutSuccess] state.
  const AuthSignOutSuccess();
}

/// State emitted after a successful password reset request.
class AuthResetPasswordSuccess extends AuthState {
  /// Creates an [AuthResetPasswordSuccess] state.
  const AuthResetPasswordSuccess(this.message);

  /// User-facing success message.
  final String message;
}

/// State emitted when an authentication operation fails.
class AuthError extends AuthState {
  /// Creates an [AuthError] state.
  const AuthError(this.message);

  /// User-friendly error message.
  final String message;
}

/// State emitted when no authenticated user is available.
class AuthUnauthenticated extends AuthState {
  /// Creates an [AuthUnauthenticated] state.
  const AuthUnauthenticated();
}

/// State emitted when a valid authenticated user is available.
class AuthAuthenticated extends AuthState {
  /// Creates an [AuthAuthenticated] state.
  const AuthAuthenticated(this.user);

  /// Currently authenticated user.
  final UserModel user;
}
