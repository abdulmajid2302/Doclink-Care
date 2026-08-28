import 'package:dartz/dartz.dart';

import '../../../../core/errors/failures.dart';
import '../../data/models/auth_response_model.dart';
import '../../data/models/user_model.dart';
import '../usecases/login_usecase.dart';
import '../usecases/reset_password_usecase.dart';
import '../usecases/signup_usecase.dart';

/// Contract for authentication operations exposed to the domain layer.
abstract class AuthRepository {
  /// Registers a new user account.
  Future<Either<Failure, AuthResponseModel>> signUp(SignUpParams params);

  /// Signs in an existing user.
  Future<Either<Failure, AuthResponseModel>> signIn(LoginParams params);

  /// Logs out the current user.
  Future<Either<Failure, void>> logout();

  /// Sends a password reset request for the given email.
  Future<Either<Failure, void>> resetPassword(ResetPasswordParams params);

  /// Returns the current authenticated user, if available.
  Future<Either<Failure, UserModel?>> getCurrentUser();
}
