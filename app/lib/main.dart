import 'dart:async';
import 'dart:js_interop';
import 'dart:ui' show PlatformDispatcher;

import 'core/l10n/app_lang.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app.dart';
import 'core/auth/session.dart';
import 'package:flutter/services.dart';

/// TEMP crash beacon (debug aid): mirrors the first uncaught error of each
/// page load into the tab title so the exact stack can be read from the
/// browser's CDP target list without needing the DevTools console.
final _beaconSeen = <String>{};
var _beaconLog = '';

@JS('document.title')
external set _tabTitle(String value);

void _beacon(Object error, StackTrace? stack) {
  try {
    final msg = error.toString().replaceAll(RegExp(r'\s+'), ' ');
    if (!_beaconSeen.add(msg)) return; // one report per unique message
    final frames = (stack?.toString() ?? '')
        .split('\n')
        .map((l) => l.trim())
        .where((l) => l.isNotEmpty)
        .take(4)
        .join(' @ ');
    final entry = 'CRASH: $msg${frames.isEmpty ? '' : ' << $frames'}';
    _beaconLog = _beaconLog.isEmpty ? entry : ' ||| $entry';
    void write() {
      var t = _beaconLog;
      if (t.length > 700) t = '${t.substring(0, 700)}…';
      _tabTitle = t;
    }

    write();
    // The engine may overwrite the title during startup — re-assert a few times.
    Timer(const Duration(milliseconds: 500), write);
    Timer(const Duration(milliseconds: 2500), write);
  } catch (_) {
    // Never let the reporter itself break the app.
  }
}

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
    _beacon(details.exception, details.stack);
  };
  PlatformDispatcher.instance.onError = (Object error, StackTrace stack) {
    _beacon(error, stack);
    debugPrint('Unhandled error: $error\n$stack');
    return true;
  };

  runApp(UncontrolledProviderScope(container: container, child: const DocLinkApp()));
}
