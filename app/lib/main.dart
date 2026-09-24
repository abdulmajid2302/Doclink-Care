import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'app.dart';
import 'services/auth_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final authService = AuthService();
  await authService.bootstrap();

  runApp(
    ChangeNotifierProvider<AuthService>.value(
      value: authService,
      child: const DocLinkApp(),
    ),
  );
}
