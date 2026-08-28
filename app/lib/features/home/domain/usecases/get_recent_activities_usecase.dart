import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/errors/failures.dart';
import '../../../../core/usecases/usecase.dart';
import '../../data/models/activity_model.dart';
import '../../domain/repositories/home_repository.dart';

/// Loads recent activities for the home dashboard.
class GetRecentActivitiesUseCase implements UseCase<List<ActivityModel>, NoParams> {
  /// Creates a [GetRecentActivitiesUseCase].
  GetRecentActivitiesUseCase(this._repository, {Logger? logger})
      : _logger = logger ?? Logger();

  final HomeRepository _repository;
  final Logger _logger;

  @override
  Future<Either<Failure, List<ActivityModel>>> call(NoParams params) async {
    _logger.i('Executing GetRecentActivitiesUseCase');
    return _repository.getRecentActivities();
  }
}
