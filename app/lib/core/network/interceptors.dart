import 'dart:async';

import 'package:dio/dio.dart';
import 'package:logger/logger.dart';

import '../storage/secure_storage.dart';
import 'api_config.dart';

typedef OnAuthFailure = Future<void> Function();

class TokenInterceptor extends Interceptor {
  TokenInterceptor({
    required Dio dio,
    required SecureStorage secureStorage,
    required OnAuthFailure onAuthFailure,
    Logger? logger,
  })  : _dio = dio,
        _secureStorage = secureStorage,
        _onAuthFailure = onAuthFailure,
        _logger = logger ?? Logger();

  final Dio _dio;
  final SecureStorage _secureStorage;
  final OnAuthFailure _onAuthFailure;
  final Logger _logger;

  bool _isRefreshing = false;
  final List<_PendingRequest> _pendingRequests = [];

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    try {
      final token = await _secureStorage.getToken();
      if (token != null && token.isNotEmpty) {
        options.headers[ApiConfig.authTokenKey] = 'Bearer $token';
      }
      handler.next(options);
    } catch (error, stackTrace) {
      _logger.e('Failed to attach auth token', error: error, stackTrace: stackTrace);
      handler.next(options);
    }
  }

  @override
  Future<void> onResponse(
    Response<dynamic> response,
    ResponseInterceptorHandler handler,
  ) async {
    handler.next(response);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    if (_isTimeout(err)) {
      handler.reject(
        DioException(
          requestOptions: err.requestOptions,
          type: DioExceptionType.connectionTimeout,
          message: 'Request timed out. Please check your connection and try again.',
        ),
      );
      return;
    }

    if (err.response?.statusCode != 401) {
      handler.next(err);
      return;
    }

    if (err.requestOptions.path.contains(ApiConfig.authRefresh)) {
      await _handleRefreshFailure();
      handler.next(err);
      return;
    }

    try {
      final retriedResponse = await _handleUnauthorized(err.requestOptions);
      handler.resolve(retriedResponse);
    } catch (error) {
      handler.next(
        error is DioException
            ? error
            : DioException(
                requestOptions: err.requestOptions,
                message: error.toString(),
              ),
      );
    }
  }

  bool _isTimeout(DioException err) {
    return err.type == DioExceptionType.connectionTimeout ||
        err.type == DioExceptionType.sendTimeout ||
        err.type == DioExceptionType.receiveTimeout;
  }

  Future<Response<dynamic>> _handleUnauthorized(RequestOptions requestOptions) async {
    if (_isRefreshing) {
      final completer = Completer<Response<dynamic>>();
      _pendingRequests.add(_PendingRequest(requestOptions, completer));
      return completer.future;
    }

    _isRefreshing = true;

    try {
      final refreshToken = await _secureStorage.getRefreshToken();
      if (refreshToken == null || refreshToken.isEmpty) {
        await _handleRefreshFailure();
        throw DioException(
          requestOptions: requestOptions,
          response: Response<dynamic>(
            requestOptions: requestOptions,
            statusCode: 401,
            statusMessage: 'Missing refresh token',
          ),
          type: DioExceptionType.badResponse,
          message: 'Session expired. Please log in again.',
        );
      }

      final refreshResponse = await _dio.post<dynamic>(
        ApiConfig.authRefresh,
        data: {'refreshToken': refreshToken},
        options: Options(
          headers: ApiConfig.defaultHeaders,
          extra: {'skipAuthInterceptor': true},
        ),
      );

      final data = refreshResponse.data;
      if (data is! Map<String, dynamic>) {
        throw DioException(
          requestOptions: requestOptions,
          message: 'Invalid refresh token response',
        );
      }

      final newAccessToken = data['accessToken'] as String? ?? data['token'] as String?;
      final newRefreshToken = data['refreshToken'] as String?;

      if (newAccessToken == null || newAccessToken.isEmpty) {
        await _handleRefreshFailure();
        throw DioException(
          requestOptions: requestOptions,
          message: 'Unable to refresh session',
        );
      }

      await _secureStorage.setToken(newAccessToken);
      if (newRefreshToken != null && newRefreshToken.isNotEmpty) {
        await _secureStorage.setRefreshToken(newRefreshToken);
      }

      final retriedResponse = await _retryRequest(requestOptions, newAccessToken);
      _resolvePendingRequests(newAccessToken);
      return retriedResponse;
    } catch (error, stackTrace) {
      _logger.e('Token refresh failed', error: error, stackTrace: stackTrace);
      await _handleRefreshFailure();
      _rejectPendingRequests(error);
      rethrow;
    } finally {
      _isRefreshing = false;
    }
  }

  Future<Response<dynamic>> _retryRequest(
    RequestOptions requestOptions,
    String accessToken,
  ) {
    final options = Options(
      method: requestOptions.method,
      headers: {
        ...requestOptions.headers,
        ApiConfig.authTokenKey: 'Bearer $accessToken',
      },
      responseType: requestOptions.responseType,
      contentType: requestOptions.contentType,
      extra: requestOptions.extra,
    );

    return _dio.request<dynamic>(
      requestOptions.path,
      data: requestOptions.data,
      queryParameters: requestOptions.queryParameters,
      options: options,
    );
  }

  Future<void> _handleRefreshFailure() async {
    await _secureStorage.clearAll();
    await _onAuthFailure();
  }

  void _resolvePendingRequests(String accessToken) {
    for (final pending in _pendingRequests) {
      unawaited(
        _retryRequest(pending.requestOptions, accessToken).then(
          pending.completer.complete,
          onError: pending.completer.completeError,
        ),
      );
    }
    _pendingRequests.clear();
  }

  void _rejectPendingRequests(Object error) {
    for (final pending in _pendingRequests) {
      pending.completer.completeError(error);
    }
    _pendingRequests.clear();
  }
}

class _PendingRequest {
  _PendingRequest(this.requestOptions, this.completer);

  final RequestOptions requestOptions;
  final Completer<Response<dynamic>> completer;
}
