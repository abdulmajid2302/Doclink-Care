import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../../../../core/utils/validators.dart';
import '../repositories/auth_repository.dart';

/// Parameters required to initiate password reset.
class ResetPasswordParams {
  /// Creates [ResetPasswordParams].
  const ResetPasswordParams({required this.email});

  /// Account email address.
  final String email;
}

/// Sends a password reset request through the [AuthRepository].
class ResetPasswordUseCase implements UseCase<void, ResetPasswordParams> {
  /// Creates a [ResetPasswordUseCase].
  ResetPasswordUseCase(this._repository, {Logger? logger})
      : _logger = logger ?? Logger();

  final AuthRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, void>> call(ResetPasswordParams params) async {
    _logger.i('Executing ResetPasswordUseCase');

    if (!Validators.validateEmail(params.email)) {
      return const Left(ValidationFailure(AppStrings.signUpInvalidEmail));
    }

    return _repository.resetPassword(params);
  }
}
