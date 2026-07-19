import 'package:dartz/dartz.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/errors/failures.dart';
import '../../../../core/network/network_info.dart';
import '../../../../core/utils/doctor_filter.dart';
import '../datasources/doctors_remote_datasource.dart';
import '../models/doctor_model.dart';

abstract class DoctorsRepository {
  Future<Either<Failure, List<DoctorModel>>> getDoctors({
    String? searchQuery,
    DoctorFilter? filter,
  });

  Future<Either<Failure, List<DoctorModel>>> getEliteDoctors({
    DoctorFilter? filter,
  });

  Future<Either<Failure, DoctorModel>> getDoctorById(String id);

  Future<Either<Failure, List<DoctorDayModel>>> getDoctorSlotDays(String doctorId);
}

class DoctorsRepositoryImpl implements DoctorsRepository {
  DoctorsRepositoryImpl({
    required DoctorsRemoteDataSource remoteDataSource,
    required NetworkInfo networkInfo,
  })  : _remoteDataSource = remoteDataSource,
        _networkInfo = networkInfo;

  final DoctorsRemoteDataSource _remoteDataSource;
  final NetworkInfo _networkInfo;

  @override
  Future<Either<Failure, List<DoctorModel>>> getDoctors({
    String? searchQuery,
    DoctorFilter? filter,
  }) {
    return _execute(() async {
      final doctors = await _remoteDataSource.getDoctors(searchQuery: searchQuery);
      return filter?.apply(doctors) ?? doctors;
    });
  }

  @override
  Future<Either<Failure, List<DoctorModel>>> getEliteDoctors({
    DoctorFilter? filter,
  }) {
    return _execute(() async {
      final doctors = await _remoteDataSource.getEliteDoctors();
      return filter?.apply(doctors) ?? doctors;
    });
  }

  @override
  Future<Either<Failure, DoctorModel>> getDoctorById(String id) {
    return _execute(() => _remoteDataSource.getDoctorById(id));
  }

  @override
  Future<Either<Failure, List<DoctorDayModel>>> getDoctorSlotDays(String doctorId) {
    return _execute(() => _remoteDataSource.getDoctorSlotDays(doctorId));
  }

  Future<Either<Failure, T>> _execute<T>(Future<T> Function() action) async {
    if (!await _networkInfo.isConnected) {
      return const Left(NetworkFailure(AppStrings.networkError));
    }
    try {
      return Right(await action());
    } on ServerException catch (error) {
      return Left(ServerFailure(error.message));
    } on NetworkException catch (error) {
      return Left(NetworkFailure(error.message));
    } catch (_) {
      return const Left(ServerFailure(AppStrings.genericError));
    }
  }
}
