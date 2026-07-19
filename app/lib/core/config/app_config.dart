import 'package:flutter/foundation.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';

import '../network/api_config.dart';

class AppConfig {
  AppConfig._();

  static const String appName = 'DocLink';
  static const String appTagline = 'Premium Medical Access';
  static const String appVersion = '1.0.0';
  static const String buildNumber = '1';

  static bool get isDebug =>
      kDebugMode || ApiConfig.isDebugMode;

  static bool get isRelease => kReleaseMode;

  static const bool enableAnalytics = false;
  static const bool enableCrashReporting = false;
  static const bool enableBiometricAuth = false;
  static const bool enablePushNotifications = true;

  static String get apiBaseUrl => ApiConfig.apiBaseUrl;

  static Duration get apiTimeout => ApiConfig.connectTimeout;

  static Future<void> loadEnvironment() async {
    await dotenv.load(fileName: '.env');
  }
}
