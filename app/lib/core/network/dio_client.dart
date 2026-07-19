import 'package:dio/dio.dart';
import 'package:logger/logger.dart';

import '../config/app_config.dart';
import 'api_config.dart';
import 'interceptors.dart';
import 'network_exception.dart';
import '../storage/secure_storage.dart';

class DioClient {
  DioClient._({
    required SecureStorage secureStorage,
    required OnAuthFailure onAuthFailure,
    Logger? logger,
  }) : _logger = logger ?? Logger() {
    _dio = Dio(
      BaseOptions(
        baseUrl: ApiConfig.apiBaseUrl,
        connectTimeout: ApiConfig.connectTimeout,
        receiveTimeout: ApiConfig.receiveTimeout,
        responseType: ResponseType.json,
        headers: ApiConfig.defaultHeaders,
      ),
    );

    _dio.interceptors.add(
      TokenInterceptor(
        dio: _dio,
        secureStorage: secureStorage,
        onAuthFailure: onAuthFailure,
        logger: _logger,
      ),
    );

    if (AppConfig.isDebug) {
      _dio.interceptors.add(
        LogInterceptor(
          requestBody: true,
          responseBody: true,
          logPrint: (object) => _logger.d(object),
        ),
      );
    }
  }

  static DioClient? _instance;

  late final Dio _dio;
  final Logger _logger;

  static DioClient get instance {
    final client = _instance;
    if (client == null) {
      throw StateError('DioClient is not initialized. Call DioClient.init() first.');
    }
    return client;
  }

  static void init({
    required SecureStorage secureStorage,
    required OnAuthFailure onAuthFailure,
    Logger? logger,
  }) {
    _instance = DioClient._(
      secureStorage: secureStorage,
      onAuthFailure: onAuthFailure,
      logger: logger,
    );
  }

  Future<dynamic> get(
    String endpoint, {
    Map<String, dynamic>? queryParameters,
  }) async {
    try {
      final response = await _dio.get<dynamic>(
        endpoint,
        queryParameters: queryParameters,
      );
      return response.data;
    } on DioException catch (error) {
      throw _mapDioException(error);
    }
  }

  Future<dynamic> post(
    String endpoint, {
    Map<String, dynamic>? data,
  }) async {
    try {
      final response = await _dio.post<dynamic>(endpoint, data: data);
      return response.data;
    } on DioException catch (error) {
      throw _mapDioException(error);
    }
  }

  Future<dynamic> put(
    String endpoint, {
    Map<String, dynamic>? data,
  }) async {
    try {
      final response = await _dio.put<dynamic>(endpoint, data: data);
      return response.data;
    } on DioException catch (error) {
      throw _mapDioException(error);
    }
  }

  Future<dynamic> delete(String endpoint) async {
    try {
      final response = await _dio.delete<dynamic>(endpoint);
      return response.data;
    } on DioException catch (error) {
      throw _mapDioException(error);
    }
  }

  NetworkException _mapDioException(DioException error) {
    _logger.e(
      'Network error on ${error.requestOptions.method} ${error.requestOptions.path}',
      error: error,
      stackTrace: error.stackTrace,
    );

    switch (error.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.transformTimeout:
        return const NetworkException(
          message: 'Request timed out. Please try again.',
          type: 'timeout',
        );
      case DioExceptionType.connectionError:
        return const NetworkException(
          message: 'Unable to connect. Please check your internet connection.',
          type: 'connection',
        );
      case DioExceptionType.badResponse:
        final statusCode = error.response?.statusCode;
        final responseMessage = _extractErrorMessage(error.response?.data);

        if (statusCode == 401 || statusCode == 403) {
          return NetworkException(
            message: responseMessage ?? 'Authentication failed. Please log in again.',
            statusCode: statusCode,
            type: 'auth',
          );
        }

        if (statusCode != null && statusCode >= 500) {
          return NetworkException(
            message: responseMessage ?? 'Server error. Please try again later.',
            statusCode: statusCode,
            type: 'server',
          );
        }

        return NetworkException(
          message: responseMessage ?? 'Something went wrong. Please try again.',
          statusCode: statusCode,
          type: 'server',
        );
      case DioExceptionType.cancel:
        return const NetworkException(
          message: 'Request was cancelled.',
          type: 'connection',
        );
      case DioExceptionType.badCertificate:
      case DioExceptionType.unknown:
        return NetworkException(
          message: error.message ?? 'An unexpected network error occurred.',
          type: 'connection',
        );
    }
  }

  String? _extractErrorMessage(dynamic data) {
    if (data is Map<String, dynamic>) {
      final message = data['message'] ?? data['error'];
      if (message is String && message.isNotEmpty) {
        return message;
      }
    }
    return null;
  }
}
