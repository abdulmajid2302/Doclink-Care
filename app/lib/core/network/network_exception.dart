/// Represents a failure that occurred during a network request.
class NetworkException {
  /// Creates a [NetworkException] with a [message], optional [statusCode], and [type].
  const NetworkException({
    required this.message,
    this.statusCode,
    required this.type,
  });

  /// Human-readable error message.
  final String message;

  /// HTTP status code when available.
  final int? statusCode;

  /// Error category such as `timeout`, `connection`, `auth`, `server`, or `parse`.
  final String type;

  @override
  bool operator ==(Object other) {
    return identical(this, other) ||
        other is NetworkException &&
            message == other.message &&
            statusCode == other.statusCode &&
            type == other.type;
  }

  @override
  int get hashCode => Object.hash(message, statusCode, type);

  @override
  String toString() =>
      'NetworkException(message: $message, statusCode: $statusCode, type: $type)';
}
