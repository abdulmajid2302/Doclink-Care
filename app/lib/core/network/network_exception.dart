import 'package:equatable/equatable.dart';

class NetworkException extends Equatable {
  const NetworkException({
    required this.message,
    this.statusCode,
    required this.type,
  });

  final String message;
  final int? statusCode;
  final String type;

  @override
  List<Object?> get props => [message, statusCode, type];

  @override
  String toString() =>
      'NetworkException(message: $message, statusCode: $statusCode, type: $type)';
}
