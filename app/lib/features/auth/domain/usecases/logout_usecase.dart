import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../repositories/auth_repository.dart';

/// Logs out the current user through the [AuthRepository].
class LogoutUseCase implements UseCase<void, NoParams> {
  /// Creates a [LogoutUseCase].
  LogoutUseCase(this._repository, {Logger? logger}) : _logger = logger ?? Logger();

  final AuthRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, void>> call(NoParams params) async {
    _logger.i('Executing LogoutUseCase');
    return _repository.logout();
  }
}
