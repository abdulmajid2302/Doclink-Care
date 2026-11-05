import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'app.dart';
import 'services/auth_service.dart';
import 'services/patient_api_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final authService = AuthService();
  await authService.bootstrap();
  await PatientApiService.initialize();

  FlutterError.onError = (FlutterErrorDetails details) {
    FlutterError.dumpErrorToConsole(details, forceReport: true);
  };

  runApp(
    ChangeNotifierProvider<AuthService>.value(
      value: authService,
      child: const DocLinkApp(),
    ),
  );
}
