import 'package:get_it/get_it.dart';
import 'package:logger/logger.dart';

import 'core/navigation/auth_navigation.dart';
import 'core/network/dio_client.dart';
import 'core/network/network_info.dart';
import 'core/storage/secure_storage.dart';
import 'features/auth/data/datasources/auth_local_datasource.dart';
import 'features/auth/data/datasources/auth_remote_datasource.dart';
import 'features/auth/data/repositories/auth_repository_impl.dart';
import 'features/auth/domain/repositories/auth_repository.dart';
import 'features/auth/domain/usecases/get_current_user_usecase.dart';
import 'features/auth/domain/usecases/login_usecase.dart';
import 'features/auth/domain/usecases/logout_usecase.dart';
import 'features/auth/domain/usecases/reset_password_usecase.dart';
import 'features/auth/domain/usecases/signup_usecase.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';

final GetIt getIt = GetIt.instance;

/// Registers application-wide dependencies.
void setupServiceLocator() {
  if (getIt.isRegistered<SecureStorage>()) {
    return;
  }

  getIt.registerLazySingleton<Logger>(Logger.new);
  getIt.registerLazySingleton<SecureStorage>(SecureStorageImpl.new);
  getIt.registerLazySingleton<NetworkInfo>(NetworkInfoImpl.new);

  DioClient.init(
    secureStorage: getIt<SecureStorage>(),
    onAuthFailure: AuthNavigation.redirectToLogin,
    logger: getIt<Logger>(),
  );

  getIt.registerLazySingleton<DioClient>(() => DioClient.instance);

  getIt.registerLazySingleton<AuthRemoteDataSource>(
    () => AuthRemoteDataSourceImpl(getIt<DioClient>()),
  );

  getIt.registerLazySingleton<AuthLocalDataSource>(
    () => AuthLocalDataSourceImpl(getIt<SecureStorage>()),
  );

  getIt.registerLazySingleton<AuthRepository>(
    () => AuthRepositoryImpl(
      remoteDataSource: getIt<AuthRemoteDataSource>(),
      localDataSource: getIt<AuthLocalDataSource>(),
      networkInfo: getIt<NetworkInfo>(),
      logger: getIt<Logger>(),
    ),
  );

  getIt.registerLazySingleton(() => LoginUseCase(getIt<AuthRepository>(), logger: getIt<Logger>()));
  getIt.registerLazySingleton(() => SignUpUseCase(getIt<AuthRepository>(), logger: getIt<Logger>()));
  getIt.registerLazySingleton(() => LogoutUseCase(getIt<AuthRepository>(), logger: getIt<Logger>()));
  getIt.registerLazySingleton(() => ResetPasswordUseCase(getIt<AuthRepository>(), logger: getIt<Logger>()));
  getIt.registerLazySingleton(() => GetCurrentUserUseCase(getIt<AuthRepository>(), logger: getIt<Logger>()));

  getIt.registerFactory(
    () => AuthBloc(
      signUpUseCase: getIt<SignUpUseCase>(),
      loginUseCase: getIt<LoginUseCase>(),
      logoutUseCase: getIt<LogoutUseCase>(),
      resetPasswordUseCase: getIt<ResetPasswordUseCase>(),
      getCurrentUserUseCase: getIt<GetCurrentUserUseCase>(),
      logger: getIt<Logger>(),
    ),
  );
}
