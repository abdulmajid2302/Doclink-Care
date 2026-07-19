import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../../../../core/utils/validators.dart';
import '../../data/models/auth_response_model.dart';
import '../repositories/auth_repository.dart';

/// Parameters required to register a new user.
class SignUpParams {
  /// Creates [SignUpParams].
  const SignUpParams({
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

/// Registers a new user through the [AuthRepository].
class SignUpUseCase implements UseCase<AuthResponseModel, SignUpParams> {
  /// Creates a [SignUpUseCase].
  SignUpUseCase(this._repository, {Logger? logger}) : _logger = logger ?? Logger();

  final AuthRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, AuthResponseModel>> call(SignUpParams params) async {
    _logger.i('Executing SignUpUseCase');

    if (!Validators.validateEmail(params.email)) {
      return const Left(ValidationFailure(AppStrings.signUpInvalidEmail));
    }
    if (params.password.length < 6) {
      return const Left(ValidationFailure(AppStrings.signUpPasswordTooShort));
    }
    if (!Validators.validateName(params.fullName)) {
      return const Left(ValidationFailure(AppStrings.invalidName));
    }
    if (!Validators.validatePhone(params.phone)) {
      return const Left(ValidationFailure(AppStrings.signUpInvalidPhone));
    }

    return _repository.signUp(params);
  }
}
