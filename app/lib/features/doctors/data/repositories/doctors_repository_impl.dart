import 'package:dartz/dartz.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/errors/failures.dart';
import '../../../../core/network/network_info.dart';
import '../datasources/doctors_remote_datasource.dart';
import '../models/doctor_model.dart';

abstract class DoctorsRepository {
  Future<Either<Failure, List<DoctorModel>>> getDoctors({String? searchQuery});
  Future<Either<Failure, DoctorModel>> getDoctorById(String id);
  Future<Either<Failure, List<DoctorSlotModel>>> getDoctorSlots(String doctorId);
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
  Future<Either<Failure, List<DoctorModel>>> getDoctors({String? searchQuery}) {
    return _execute(() => _remoteDataSource.getDoctors(searchQuery: searchQuery));
  }

  @override
  Future<Either<Failure, DoctorModel>> getDoctorById(String id) {
    return _execute(() => _remoteDataSource.getDoctorById(id));
  }

  @override
  Future<Either<Failure, List<DoctorSlotModel>>> getDoctorSlots(String doctorId) {
    return _execute(() => _remoteDataSource.getDoctorSlots(doctorId));
  }

  Future<Either<Failure, T>> _execute<T>(Future<T> Function() action) async {
    if (!await _networkInfo.isConnected) {
      return const Left(NetworkFailure(AppStrings.checkInternetConnection));
    }
    try {
      return Right(await action());
    } on AuthException catch (error) {
      return Left(AuthFailure(error.message));
    } on ServerException catch (error) {
      return Left(ServerFailure(error.message));
    } on NetworkException catch (error) {
      return Left(NetworkFailure(error.message));
    } on Exception catch (error) {
      return Left(ServerFailure(error.toString()));
    }
  }
}
