import 'package:flutter/material.dart';
<<<<<<< HEAD
import 'package:provider/provider.dart';

import 'core/api/api_client.dart';
import 'core/auth/auth_provider.dart';
import 'router/app_router.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final apiClient = ApiClient();
  final auth = AuthProvider(apiClient);
  await auth.bootstrap();

  final router = createAppRouter(auth);

  runApp(
    MultiProvider(
      providers: [
        Provider<ApiClient>.value(value: apiClient),
        ChangeNotifierProvider<AuthProvider>.value(value: auth),
      ],
      child: DocLinkApp(router: router),
    ),
  );
=======
import 'package:flutter_dotenv/flutter_dotenv.dart';

import 'app.dart';
import 'service_locator.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await dotenv.load(fileName: '.env');
  } catch (_) {
    // Falls back to ApiConfig.baseUrl when .env is missing.
  }
  setupServiceLocator();
  runApp(const MyApp());
>>>>>>> d1bd6b1e3c8405dc75ea1290634beb4313df6f4a
}
