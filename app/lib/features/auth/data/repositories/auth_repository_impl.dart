import 'package:dartz/dartz.dart';
import 'package:logger/logger.dart';

import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/errors/failures.dart';
import '../../../../core/network/network_info.dart';
import '../../data/datasources/auth_local_datasource.dart';
import '../../data/datasources/auth_remote_datasource.dart';
import '../../data/models/auth_response_model.dart';
import '../../data/models/user_model.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../domain/usecases/login_usecase.dart';
import '../../domain/usecases/reset_password_usecase.dart';
import '../../domain/usecases/signup_usecase.dart';

/// [AuthRepository] implementation coordinating remote and local sources.
class AuthRepositoryImpl implements AuthRepository {
  /// Creates an [AuthRepositoryImpl].
  AuthRepositoryImpl({
    required AuthRemoteDataSource remoteDataSource,
    required AuthLocalDataSource localDataSource,
    required NetworkInfo networkInfo,
    Logger? logger,
  })  : _remoteDataSource = remoteDataSource,
        _localDataSource = localDataSource,
        _networkInfo = networkInfo,
        _logger = logger ?? Logger();

  final AuthRemoteDataSource _remoteDataSource;
  final AuthLocalDataSource _localDataSource;
  final NetworkInfo _networkInfo;
  final Logger _logger;

  @override
  Future<Either<Failure, AuthResponseModel>> signUp(SignUpParams params) async {
    if (!await _networkInfo.isConnected) {
      return const Left(NetworkFailure(AppStrings.checkInternetConnection));
    }

    try {
      final response = await _remoteDataSource.signUp(
        email: params.email,
        password: params.password,
        fullName: params.fullName,
        phone: params.phone,
      );

      await _persistAuthResponse(response);
      return Right(response);
    } on Exception catch (error, stackTrace) {
      _logger.e('Sign up failed', error: error, stackTrace: stackTrace);
      return Left(_mapException(error));
    }
  }

  @override
  Future<Either<Failure, AuthResponseModel>> signIn(LoginParams params) async {
    if (!await _networkInfo.isConnected) {
      return const Left(NetworkFailure(AppStrings.checkInternetConnection));
    }

    try {
      final response = await _remoteDataSource.signIn(
        email: params.email,
        password: params.password,
      );

      await _persistAuthResponse(response);
      return Right(response);
    } on Exception catch (error, stackTrace) {
      _logger.e('Sign in failed', error: error, stackTrace: stackTrace);
      return Left(_mapException(error));
    }
  }

  @override
  Future<Either<Failure, void>> logout() async {
    try {
      if (await _networkInfo.isConnected) {
        await _remoteDataSource.logout();
      }
    } on Exception catch (error, stackTrace) {
      _logger.w('Remote logout failed', error: error, stackTrace: stackTrace);
    } finally {
      await _localDataSource.clearAuthData();
    }

    return const Right(null);
  }

  @override
  Future<Either<Failure, void>> resetPassword(
    ResetPasswordParams params,
  ) async {
    if (!await _networkInfo.isConnected) {
      return const Left(NetworkFailure(AppStrings.checkInternetConnection));
    }

    try {
      await _remoteDataSource.resetPassword(email: params.email);
      return const Right(null);
    } on Exception catch (error, stackTrace) {
      _logger.e('Reset password failed', error: error, stackTrace: stackTrace);
      return Left(_mapException(error));
    }
  }

  @override
  Future<Either<Failure, UserModel?>> getCurrentUser() async {
    try {
      final token = await _localDataSource.getToken();
      if (token == null || token.isEmpty) {
        return const Right(null);
      }

      if (!await _networkInfo.isConnected) {
        final cachedUser = await _localDataSource.getUser();
        return Right(cachedUser);
      }

      final user = await _remoteDataSource.getCurrentUser();
      await _localDataSource.saveAuthData(
        token: token,
        user: user,
      );
      return Right(user);
    } on AuthException {
      await _localDataSource.clearAuthData();
      return const Left(AuthFailure(AppStrings.sessionExpired));
    } on Exception catch (error, stackTrace) {
      _logger.e('Get current user failed', error: error, stackTrace: stackTrace);
      final cachedUser = await _localDataSource.getUser();
      if (cachedUser != null) {
        return Right(cachedUser);
      }
      return Left(_mapException(error));
    }
  }

  Future<void> _persistAuthResponse(AuthResponseModel response) {
    return _localDataSource.saveAuthData(
      token: response.token,
      refreshToken: response.refreshToken.isNotEmpty ? response.refreshToken : null,
      user: response.user,
    );
  }

  Failure _mapException(Exception error) {
    if (error is AuthException) {
      return AuthFailure(error.message);
    }
    if (error is ValidationException) {
      return ValidationFailure(error.message);
    }
    if (error is NetworkException) {
      return NetworkFailure(error.message);
    }
    if (error is ServerException) {
      return ServerFailure(error.message);
    }
    if (error is CacheException) {
      return CacheFailure(error.message);
    }
    if (error is CustomException) {
      return ServerFailure(error.message);
    }
    return const ServerFailure(AppStrings.genericError);
  }
}
