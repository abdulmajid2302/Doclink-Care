import 'core/l10n/app_lang.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app.dart';
import 'core/auth/session.dart';
import 'package:flutter/services.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Read the saved session before the first frame so the router knows whether
  // the user is signed in. The profile is re-validated in the background.
  final container = ProviderContainer();
  await container.read(sessionProvider.notifier).restore();
  await AppLanguage.restore();
  await SystemChrome.setPreferredOrientations(const [DeviceOrientation.portraitUp]);

  FlutterError.onError = (FlutterErrorDetails details) {
    FlutterError.dumpErrorToConsole(details, forceReport: true);
  };

  runApp(UncontrolledProviderScope(container: container, child: const DocLinkApp()));
}
