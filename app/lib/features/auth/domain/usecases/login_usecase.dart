import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../../../../core/utils/validators.dart';
import '../../data/models/auth_response_model.dart';
import '../repositories/auth_repository.dart';

/// Parameters required to sign in a user.
class LoginParams {
  /// Creates [LoginParams].
  const LoginParams({
    required this.email,
    required this.password,
  });

  /// User email address.
  final String email;

  /// User password.
  final String password;
}

/// Signs in a user through the [AuthRepository].
class LoginUseCase implements UseCase<AuthResponseModel, LoginParams> {
  /// Creates a [LoginUseCase].
  LoginUseCase(this._repository, {Logger? logger}) : _logger = logger ?? Logger();

  final AuthRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, AuthResponseModel>> call(LoginParams params) async {
    _logger.i('Executing LoginUseCase');

    if (!Validators.validateEmail(params.email)) {
      return const Left(ValidationFailure(AppStrings.signUpInvalidEmail));
    }
    if (params.password.isEmpty) {
      return const Left(ValidationFailure(AppStrings.requiredField));
    }

    return _repository.signIn(params);
  }
}
