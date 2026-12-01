/// Why a request failed, so screens can pick the right message and action.
enum ApiErrorKind {
  /// No connection, DNS failure, connection refused.
  network,

  /// The server did not answer within the configured timeout.
  timeout,

  /// 401: the session is missing, expired or revoked.
  unauthorized,

  /// 403: the account or role is not allowed to do this.
  forbidden,

  /// Any other 4xx: the server rejected the request (validation, conflict…).
  rejected,

  /// 5xx, or a reply that is not the JSON envelope the API always sends.
  server,

  cancelled,
}

/// A failed API call. [message] is safe to show to the user: it is the
/// backend's own `message` when there is one, otherwise the same wording the
/// web app uses.
class ApiException implements Exception {
  const ApiException({
    required this.kind,
    required this.message,
    this.statusCode,
    this.code,
    this.field,
    this.data = const {},
  });

  final ApiErrorKind kind;
  final String message;
  final int? statusCode;

  /// Backend `code`, e.g. `SESSION_REVOKED`.
  final String? code;

  /// Backend `field`, naming the form field the error belongs to.
  final String? field;

  /// The full error body (e.g. `verificationStatus`, `deleted`, `suspended`).
  final Map<String, dynamic> data;

  /// True when retrying the same request might succeed.
  bool get isRetryable =>
      kind == ApiErrorKind.network ||
      kind == ApiErrorKind.timeout ||
      kind == ApiErrorKind.server;

  bool get isAccountRemoved => data['deleted'] == true;
  bool get isAccountSuspended => data['suspended'] == true;

  @override
  String toString() => message;
}
