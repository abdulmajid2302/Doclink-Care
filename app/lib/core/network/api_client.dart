import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import 'api_exception.dart';

/// Called when a request that carried a token is refused because the session
/// is no longer valid (expired, revoked, account removed or suspended).
typedef SessionInvalidHandler = void Function(ApiException error);

/// Called when the server swapped the session token for a fresh one
/// (rolling session, `X-Auth-Token` response header).
typedef TokenRefreshedHandler = void Function(String token);

/// The single HTTP client for the DocLink REST API.
///
/// Every backend reply uses the envelope
/// `{ success, message, data?, token?, field?, code? }`; methods here return
/// that envelope as a map or throw an [ApiException].
class ApiClient {
  ApiClient({
    required String baseUrl,
    required Duration timeout,
    required String? Function() readToken,
    SessionInvalidHandler? onSessionInvalid,
    TokenRefreshedHandler? onTokenRefreshed,
    Dio? dio,
  })  : _readToken = readToken,
        _onSessionInvalid = onSessionInvalid,
        _onTokenRefreshed = onTokenRefreshed,
        _dio = dio ?? Dio() {
    _dio.options
      ..baseUrl = baseUrl
      ..connectTimeout = timeout
      ..sendTimeout = timeout
      ..receiveTimeout = timeout
      ..responseType = ResponseType.json
      ..headers['Accept'] = 'application/json';
    // Tells the backend this is the native app (it cannot show the web
    // CAPTCHA). Browsers always send an Origin, so this never applies there.
    if (!kIsWeb) _dio.options.headers['X-DocLink-Client'] = 'app';
    _dio.interceptors.add(
      InterceptorsWrapper(
        onResponse: (response, handler) {
          _pickUpToken(response.headers, response.requestOptions);
          handler.next(response);
        },
        onError: (error, handler) {
          final r = error.response;
          if (r != null) _pickUpToken(r.headers, r.requestOptions);
          handler.next(error);
        },
        onRequest: (options, handler) {
          final token = _readToken();
          final skipAuth = options.extra['skipAuth'] == true;
          if (!skipAuth && token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
      ),
    );
  }

  final Dio _dio;
  final String? Function() _readToken;
  final SessionInvalidHandler? _onSessionInvalid;
  final TokenRefreshedHandler? _onTokenRefreshed;

  /// Adopts a refreshed token, but only for a request that used the current
  /// token (a late reply from before a sign-out must not sign back in).
  void _pickUpToken(Headers headers, RequestOptions options) {
    final fresh = headers.value('x-auth-token');
    if (fresh == null || fresh.isEmpty) return;
    final sent = options.headers['Authorization']?.toString();
    final current = _readToken();
    if (current == null || sent != 'Bearer $current') return;
    _onTokenRefreshed?.call(fresh);
  }

  static const String genericError = 'Something went wrong. Please try again.';
  static const String offlineError =
      'No internet connection. Check your network and try again.';

  /// The server answered but is down, restarting or suspended (502/503/504,
  /// or a hosting error page instead of the JSON API).
  static const String serverUnavailableError =
      'The DocLink server is unavailable right now. Please try again in a few minutes.';
  static const String timeoutError =
      'The server is taking too long to respond. Please try again.';

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, dynamic>? query,
    bool skipAuth = false,
    CancelToken? cancelToken,
  }) =>
      _send('GET', path,
          query: query, skipAuth: skipAuth, cancelToken: cancelToken);

  Future<Map<String, dynamic>> post(
    String path, {
    Object? body,
    bool skipAuth = false,
    CancelToken? cancelToken,
  }) =>
      _send('POST', path,
          body: body, skipAuth: skipAuth, cancelToken: cancelToken);

  Future<Map<String, dynamic>> put(
    String path, {
    Object? body,
    CancelToken? cancelToken,
  }) =>
      _send('PUT', path, body: body, cancelToken: cancelToken);

  Future<Map<String, dynamic>> patch(
    String path, {
    Object? body,
    CancelToken? cancelToken,
  }) =>
      _send('PATCH', path, body: body, cancelToken: cancelToken);

  Future<Map<String, dynamic>> delete(
    String path, {
    Object? body,
    CancelToken? cancelToken,
  }) =>
      _send('DELETE', path, body: body, cancelToken: cancelToken);

  /// Multipart upload (profile image, chat image, licence, audio).
  Future<Map<String, dynamic>> upload(
    String path,
    FormData form, {
    String method = 'POST',
    CancelToken? cancelToken,
  }) =>
      _send(method, path, body: form, cancelToken: cancelToken);

  /// POST that returns raw bytes (e.g. spoken audio from /patient/ai/speech).
  Future<Uint8List> postForBytes(String path, {Object? body}) async {
    try {
      final response = await _dio.request<List<int>>(
        path,
        data: body,
        options: Options(method: 'POST', responseType: ResponseType.bytes, extra: {'skipAuth': true}),
      );
      return Uint8List.fromList(response.data ?? const []);
    } on DioException catch (e) {
      throw _mapError(e);
    }
  }

  /// GET that returns raw bytes (e.g. a licence file behind Bearer auth).
  Future<Uint8List> getForBytes(String path) async {
    try {
      final response = await _dio.request<List<int>>(
        path,
        options: Options(method: 'GET', responseType: ResponseType.bytes),
      );
      return Uint8List.fromList(response.data ?? const []);
    } on DioException catch (e) {
      throw _mapError(e);
    }
  }

  Future<Map<String, dynamic>> _send(
    String method,
    String path, {
    Map<String, dynamic>? query,
    Object? body,
    bool skipAuth = false,
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dio.request<dynamic>(
        path,
        data: body,
        queryParameters: query,
        cancelToken: cancelToken,
        options: Options(method: method, extra: {'skipAuth': skipAuth}),
      );
      final data = response.data;
      if (data is Map) {
        return Map<String, dynamic>.from(data);
      }
      // A 2xx that is not the JSON envelope (e.g. an HTML challenge page).
      throw ApiException(
        kind: ApiErrorKind.server,
        message: genericError,
        statusCode: response.statusCode,
      );
    } on DioException catch (e) {
      final error = _mapError(e);
      final hadToken = e.requestOptions.headers.containsKey('Authorization');
      final sessionGone = error.kind == ApiErrorKind.unauthorized ||
          error.isAccountRemoved ||
          error.isAccountSuspended;
      if (hadToken && sessionGone) {
        _onSessionInvalid?.call(error);
      }
      throw error;
    }
  }

  ApiException _mapError(DioException e) {
    switch (e.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.transformTimeout:
        return const ApiException(
            kind: ApiErrorKind.timeout, message: timeoutError);
      case DioExceptionType.cancel:
        return const ApiException(
            kind: ApiErrorKind.cancelled, message: 'Request cancelled.');
      case DioExceptionType.connectionError:
      case DioExceptionType.badCertificate:
      case DioExceptionType.unknown:
        return const ApiException(
            kind: ApiErrorKind.network, message: offlineError);
      case DioExceptionType.badResponse:
        break;
    }

    final status = e.response?.statusCode;
    final raw = e.response?.data;
    final body =
        raw is Map ? Map<String, dynamic>.from(raw) : const <String, dynamic>{};
    final serverMessage = body['message']?.toString();

    // A hosting page (Render "Service Suspended", a gateway error, a
    // maintenance page) instead of the API's JSON: the server itself is down.
    if (raw is! Map && (status == null || status >= 500 || status == 404)) {
      return ApiException(kind: ApiErrorKind.server, message: serverUnavailableError, statusCode: status);
    }
    if (status == 502 || status == 503 || status == 504) {
      return ApiException(
        kind: ApiErrorKind.server,
        message: serverMessage != null && serverMessage.isNotEmpty ? serverMessage : serverUnavailableError,
        statusCode: status,
      );
    }

    ApiErrorKind kind;
    if (raw is! Map || (status != null && status >= 500)) {
      kind = ApiErrorKind.server;
    } else if (status == 401) {
      kind = ApiErrorKind.unauthorized;
    } else if (status == 403) {
      kind = ApiErrorKind.forbidden;
    } else {
      kind = ApiErrorKind.rejected;
    }

    return ApiException(
      kind: kind,
      message: (serverMessage != null && serverMessage.isNotEmpty)
          ? serverMessage
          : genericError,
      statusCode: status,
      code: body['code']?.toString(),
      field: body['field']?.toString(),
      data: body,
    );
  }
}
