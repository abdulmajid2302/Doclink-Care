import 'package:flutter_dotenv/flutter_dotenv.dart';

class ApiConfig {
  ApiConfig._();

  static const String baseUrl = 'http://your-backend-url.com/api';

  static const String authSignUp = '/auth/signup';
  static const String authLogin = '/auth/login';
  static const String authLogout = '/auth/logout';
  static const String authRefresh = '/auth/refresh';
  static const String authForgotPassword = '/auth/forgot-password';
  static const String userProfile = '/user/profile';
  static const String userUpdate = '/user/profile';
  static const String appointmentsList = '/appointments';
  static const String doctorsList = '/doctors';
  static const String doctorsSearch = '/doctors/search';

  static const String authTokenKey = 'Authorization';
  static const String contentTypeHeader = 'Content-Type';
  static const String acceptHeader = 'Accept';
  static const String applicationJson = 'application/json';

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
