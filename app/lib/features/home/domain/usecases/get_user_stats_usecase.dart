import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../../data/models/home_stats_model.dart';
import '../../domain/repositories/home_repository.dart';

/// Loads dashboard stats for the home screen.
class GetUserStatsUseCase implements UseCase<HomeStatsModel, NoParams> {
  /// Creates a [GetUserStatsUseCase].
  GetUserStatsUseCase(this._repository, {Logger? logger}) : _logger = logger ?? Logger();

  final HomeRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, HomeStatsModel>> call(NoParams params) async {
    _logger.i('Executing GetUserStatsUseCase');
    return _repository.getUserStats();
  }
}
