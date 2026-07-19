abstract class Failure {
  const Failure(this.message);

  final String message;

  @override
  String toString() => message;
}

class AuthFailure extends Failure {
  const AuthFailure([super.message = 'Authentication failed. Please log in again.']);
}

class ServerFailure extends Failure {
  const ServerFailure([super.message = 'Server error. Please try again later.']);
}

class NetworkFailure extends Failure {
  const NetworkFailure([super.message = 'Network error. Please check your connection.']);
}

class ValidationFailure extends Failure {
  const ValidationFailure([super.message = 'Please check your input and try again.']);
}

class CacheFailure extends Failure {
  const CacheFailure([super.message = 'Unable to access local data.']);
}
