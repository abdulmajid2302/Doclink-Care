import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/errors/failures.dart';
import '../../../../core/network/network_info.dart';
import '../../data/datasources/home_remote_datasource.dart';
import '../../data/models/activity_model.dart';
import '../../data/models/appointment_model.dart';
import '../../data/models/home_stats_model.dart';
import '../../domain/repositories/home_repository.dart';

/// [HomeRepository] implementation coordinating remote home data.
class HomeRepositoryImpl implements HomeRepository {
  /// Creates a [HomeRepositoryImpl].
  HomeRepositoryImpl({
    required HomeRemoteDataSource remoteDataSource,
    required NetworkInfo networkInfo,
    Logger? logger,
  })  : _remoteDataSource = remoteDataSource,
        _networkInfo = networkInfo,
        _logger = logger ?? Logger();

  final HomeRemoteDataSource _remoteDataSource;
  final NetworkInfo _networkInfo;
  final Logger _logger;

  @override
  Future<Either<Failure, List<AppointmentModel>>> getUpcomingAppointments() async {
    return _execute(() => _remoteDataSource.getUpcomingAppointments());
  }

  @override
  Future<Either<Failure, HomeStatsModel>> getUserStats() async {
    return _execute(() => _remoteDataSource.getUserStats());
  }

  @override
  Future<Either<Failure, List<ActivityModel>>> getRecentActivities() async {
    return _execute(() => _remoteDataSource.getRecentActivities());
  }

  /// Clears cached remote data before a manual refresh.
  void clearCache() {
    if (_remoteDataSource is HomeRemoteDataSourceImpl) {
      _remoteDataSource.clearCache();
    }
  }

  Future<Either<Failure, T>> _execute<T>(Future<T> Function() action) async {
    if (!await _networkInfo.isConnected) {
      return const Left(NetworkFailure(AppStrings.checkInternetConnection));
    }

    try {
      final result = await action();
      return Right(result);
    } on Exception catch (error, stackTrace) {
      _logger.e('Home repository error', error: error, stackTrace: stackTrace);
      return Left(_mapException(error));
    }
  }

  Failure _mapException(Exception error) {
    if (error is AuthException) {
      return AuthFailure(error.message);
    }
    if (error is NetworkException) {
      return NetworkFailure(error.message);
    }
    if (error is ServerException) {
      return ServerFailure(error.message);
    }
    if (error is CustomException) {
      return ServerFailure(error.message);
    }
    return const ServerFailure(AppStrings.failedToLoadHome);
  }
}
