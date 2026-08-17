/// Backend base URL. Override at build/run time:
/// `flutter run --dart-define=API_URL=http://10.0.2.2:5000`
class ApiConfig {
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'https://doclink-iwpl.onrender.com',
  );

  static String get apiRoot => '$baseUrl/api';
}
