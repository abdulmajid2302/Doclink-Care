import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../../data/models/user_model.dart';
import '../repositories/auth_repository.dart';

/// Retrieves the currently authenticated user from the [AuthRepository].
class GetCurrentUserUseCase implements UseCase<UserModel?, NoParams> {
  /// Creates a [GetCurrentUserUseCase].
  GetCurrentUserUseCase(this._repository, {Logger? logger})
      : _logger = logger ?? Logger();

  final AuthRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, UserModel?>> call(NoParams params) async {
    _logger.i('Executing GetCurrentUserUseCase');
    return _repository.getCurrentUser();
  }
}
