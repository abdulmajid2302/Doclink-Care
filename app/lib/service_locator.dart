import 'package:get_it/get_it.dart';

import 'core/navigation/auth_navigation.dart';
import 'core/network/dio_client.dart';
import 'core/storage/secure_storage.dart';

final GetIt getIt = GetIt.instance;

void setupServiceLocator() {
  if (getIt.isRegistered<SecureStorage>()) {
    return;
  }

  getIt.registerLazySingleton<SecureStorage>(SecureStorageImpl.new);

  DioClient.init(
    secureStorage: getIt<SecureStorage>(),
    onAuthFailure: AuthNavigation.redirectToLogin,
  );

  getIt.registerLazySingleton<DioClient>(() => DioClient.instance);

  // Register repositories here as they are implemented.
  // getIt.registerLazySingleton<AuthRepository>(() => AuthRepositoryImpl(getIt()));

  // Register use cases here as they are implemented.
  // getIt.registerLazySingleton(() => LoginUseCase(getIt()));

  // Register BLoCs here as they are implemented.
  // getIt.registerFactory(() => AuthBloc(getIt()));
}
