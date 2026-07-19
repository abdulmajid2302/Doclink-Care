import 'package:flutter_dotenv/flutter_dotenv.dart';

/// Central API endpoint and header configuration.
class ApiConfig {
  ApiConfig._();

  static const String baseUrl = 'http://your-backend-url.com/api';

  static const String authSignUp = '/patient/signup';
  static const String authLogin = '/patient/login';
  static const String authLogout = '/patient/logout';
  static const String authRefresh = '/patient/refresh';
  static const String authForgotPassword = '/patient/find-account';
  static const String userProfile = '/patient/profile';
  static const String userUpdate = '/patient/profile';
  static const String appointmentsList = '/patient/appointments';
  static const String activitiesList = '/patient/activities';
  static const String doctorsList = '/doctor/approved';

  static const String authTokenKey = 'Authorization';
  static const String contentTypeHeader = 'Content-Type';
  static const String acceptHeader = 'Accept';
  static const String applicationJson = 'application/json';
  static const String defaultUserType = 'patient';

  static String get apiBaseUrl =>
      dotenv.env['API_BASE_URL']?.trim().isNotEmpty == true
          ? dotenv.env['API_BASE_URL']!.trim()
          : baseUrl;

  static Duration get connectTimeout => Duration(
        seconds: int.tryParse(dotenv.env['API_TIMEOUT'] ?? '') ?? 30,
      );

  static Duration get receiveTimeout => connectTimeout;

  static Map<String, String> get defaultHeaders => {
        contentTypeHeader: applicationJson,
        acceptHeader: applicationJson,
      };

  static bool get isDebugMode =>
      (dotenv.env['DEBUG_MODE'] ?? 'false').toLowerCase() == 'true';
}
