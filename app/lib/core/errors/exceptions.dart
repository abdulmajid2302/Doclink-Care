class CustomException implements Exception {
  const CustomException({
    required this.message,
    this.statusCode,
    required this.type,
  });

  final String message;
  final int? statusCode;
  final String type;

  @override
  String toString() =>
      '$runtimeType(message: $message, statusCode: $statusCode, type: $type)';
}

class AuthException extends CustomException {
  const AuthException({
    required super.message,
    super.statusCode,
    super.type = 'auth',
  });
}

class ValidationException extends CustomException {
  const ValidationException({
    required super.message,
    super.statusCode,
    super.type = 'validation',
  });
}

class NetworkException extends CustomException {
  const NetworkException({
    required super.message,
    super.statusCode,
    super.type = 'network',
  });
}

class ServerException extends CustomException {
  const ServerException({
    required super.message,
    super.statusCode,
    super.type = 'server',
  });
}

class CacheException extends CustomException {
  const CacheException({
    required super.message,
    super.statusCode,
    super.type = 'cache',
  });
}
