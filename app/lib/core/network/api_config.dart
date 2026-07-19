import 'package:flutter_dotenv/flutter_dotenv.dart';

/// Central API endpoint and header configuration mapped to DocLink backend.
class ApiConfig {
  ApiConfig._();

  static const String baseUrl = 'https://doclink-iwpl.onrender.com/api';

  // Patient auth
  static const String authSignUp = '/patient/signup';
  static const String authLogin = '/patient/login';
  static const String authLogout = '/patient/logout';
  static const String authRefresh = '/patient/refresh';
  static const String authForgotPassword = '/patient/find-account';
  static const String authSendOtp = '/patient/send-otp';
  static const String authVerifyOtp = '/patient/verify-otp';
  static const String authResetPassword = '/patient/reset-password';
  static const String authGoogleLogin = '/patient/google-login';

  // Profile
  static const String userProfile = '/patient/profile';
  static const String userUpdate = '/patient/profile';
  static const String profileUploadImage = '/patient/profile/upload-image';
  static const String profileDeleteImage = '/patient/profile/delete-image';

  // Appointments
  static const String appointmentsList = '/patient/appointments';
  static const String appointmentsCheck = '/patient/appointments/check';
  static const String appointmentsBook = '/patient/appointments/book';
  static const String appointmentsReview = '/patient/appointments/review';

  // Doctors (public)
  static const String doctorsList = '/doctor/approved';
  static const String doctorsTopRated = '/doctor/top-rated';
  static const String doctorDetail = '/doctor';
  static const String doctorReviews = '/patient/doctors';
  static const String doctorSlots = '/patient/doctors';

  // Public content
  static const String announcements = '/patient/announcements';
  static const String aiHelp = '/patient/ai/help';
  static const String aiRecommend = '/patient/ai-recommend';

  // Health
  static const String healthCheck = '/health';

  static const String authTokenKey = 'Authorization';
  static const String contentTypeHeader = 'Content-Type';
  static const String acceptHeader = 'Accept';
  static const String applicationJson = 'application/json';
  static const String defaultUserType = 'patient';

  static const String supportEmail = 'contact@doclink.life';
  static const String supportPhone = '+923001234567';
  static const String companyAddress = 'Pakistan';

  static String get apiBaseUrl {
    final envUrl = dotenv.env['API_BASE_URL']?.trim();
    if (envUrl != null &&
        envUrl.isNotEmpty &&
        !_isPlaceholderApiUrl(envUrl)) {
      return envUrl.endsWith('/') ? envUrl.substring(0, envUrl.length - 1) : envUrl;
    }
    return baseUrl;
  }

  static bool _isPlaceholderApiUrl(String url) {
    final lower = url.toLowerCase();
    return lower.contains('your-backend') ||
        lower.contains('your_api') ||
        lower.contains('example.com') ||
        lower == 'http://localhost/api';
  }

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

  static String doctorById(String id) => '$doctorDetail/$id';

  static String doctorReviewsById(String id) => '$doctorReviews/$id/reviews';

  static String doctorSlotsById(String id) => '$doctorSlots/$id/slots';

  static String cancelAppointment(String id) => '$appointmentsList/$id/cancel';

  static String deleteAppointment(String id) => '$appointmentsList/$id';
}
