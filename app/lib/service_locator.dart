import 'package:get_it/get_it.dart';
import 'package:logger/logger.dart';

import 'core/navigation/auth_navigation.dart';
import 'core/network/dio_client.dart';
import 'core/network/network_info.dart';
import 'core/storage/secure_storage.dart';
import 'features/ai_health/data/datasources/ai_health_remote_datasource.dart';
import 'features/ai_health/presentation/bloc/ai_health_bloc.dart';
import 'features/appointments/data/datasources/appointments_remote_datasource.dart';
import 'features/appointments/presentation/bloc/appointments_bloc.dart';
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
import 'features/doctors/data/datasources/doctors_remote_datasource.dart';
import 'features/doctors/data/repositories/doctors_repository_impl.dart';
import 'features/doctors/presentation/bloc/doctors_bloc.dart';
import 'features/home/data/datasources/home_remote_datasource.dart';
import 'features/home/data/repositories/home_repository_impl.dart';
import 'features/home/domain/repositories/home_repository.dart';
import 'features/home/domain/usecases/get_appointments_usecase.dart';
import 'features/home/domain/usecases/get_recent_activities_usecase.dart';
import 'features/home/domain/usecases/get_user_stats_usecase.dart';
import 'features/home/presentation/bloc/home_bloc.dart';
import 'features/profile/data/datasources/profile_remote_datasource.dart';
import 'features/profile/presentation/bloc/profile_bloc.dart';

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

  getIt.registerLazySingleton<HomeRemoteDataSource>(
    () => HomeRemoteDataSourceImpl(getIt<DioClient>()),
  );
  getIt.registerLazySingleton<HomeRepository>(
    () => HomeRepositoryImpl(
      remoteDataSource: getIt<HomeRemoteDataSource>(),
      networkInfo: getIt<NetworkInfo>(),
      logger: getIt<Logger>(),
    ),
  );
  getIt.registerLazySingleton(
    () => GetAppointmentsUseCase(getIt<HomeRepository>(), logger: getIt<Logger>()),
  );
  getIt.registerLazySingleton(
    () => GetUserStatsUseCase(getIt<HomeRepository>(), logger: getIt<Logger>()),
  );
  getIt.registerLazySingleton(
    () => GetRecentActivitiesUseCase(getIt<HomeRepository>(), logger: getIt<Logger>()),
  );
  getIt.registerFactory(
    () => HomeBloc(
      getAppointmentsUseCase: getIt<GetAppointmentsUseCase>(),
      getUserStatsUseCase: getIt<GetUserStatsUseCase>(),
      getRecentActivitiesUseCase: getIt<GetRecentActivitiesUseCase>(),
      homeRepository: getIt<HomeRepository>(),
      logger: getIt<Logger>(),
    ),
  );

  getIt.registerLazySingleton<DoctorsRemoteDataSource>(
    () => DoctorsRemoteDataSourceImpl(getIt<DioClient>()),
  );
  getIt.registerLazySingleton<DoctorsRepository>(
    () => DoctorsRepositoryImpl(
      remoteDataSource: getIt<DoctorsRemoteDataSource>(),
      networkInfo: getIt<NetworkInfo>(),
    ),
  );
  getIt.registerFactory(() => DoctorsBloc(getIt<DoctorsRepository>()));

  getIt.registerLazySingleton<AppointmentsRemoteDataSource>(
    () => AppointmentsRemoteDataSourceImpl(getIt<DioClient>()),
  );
  getIt.registerFactory(() => AppointmentsBloc(getIt<AppointmentsRemoteDataSource>()));

  getIt.registerLazySingleton<ProfileRemoteDataSource>(
    () => ProfileRemoteDataSourceImpl(getIt<DioClient>()),
  );
  getIt.registerFactory(() => ProfileBloc(getIt<ProfileRemoteDataSource>()));

  getIt.registerLazySingleton<AiHealthRemoteDataSource>(
    () => AiHealthRemoteDataSourceImpl(getIt<DioClient>()),
  );
  getIt.registerFactory(() => AiHealthBloc(getIt<AiHealthRemoteDataSource>()));
}
