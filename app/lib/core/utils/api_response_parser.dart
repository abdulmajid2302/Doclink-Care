import '../constants/strings.dart';
import '../errors/exceptions.dart';

/// Helpers for parsing standard DocLink API envelopes.
class ApiResponseParser {
  ApiResponseParser._();

  /// Validates the API envelope and returns the `data` payload when present.
  static dynamic parseData(Map<String, dynamic> json) {
    final success = json['success'];
    if (success == false) {
      throw CustomException(
        message: _readMessage(json) ?? AppStrings.genericError,
        type: 'api',
      );
    }
    return json['data'];
  }

  /// Parses auth responses that may place token fields at the root or inside `data`.
  static Map<String, dynamic> parseAuthPayload(Map<String, dynamic> json) {
    final success = json['success'];
    if (success == false) {
      throw CustomException(
        message: _readMessage(json) ?? AppStrings.genericError,
        type: 'api',
      );
    }

    final data = json['data'];
    if (data is Map<String, dynamic>) {
      return {
        'token': json['token'] ?? data['token'],
        'refreshToken': json['refreshToken'] ?? data['refreshToken'],
        'user': data['user'] ?? data,
        'message': json['message']?.toString(),
      };
    }

    return {
      'token': json['token'],
      'refreshToken': json['refreshToken'],
      'user': data,
      'message': json['message']?.toString(),
    };
  }

  static String? _readMessage(Map<String, dynamic> json) {
    final error = json['error'];
    if (error is String && error.isNotEmpty) {
      return error;
    }
    final message = json['message'];
    if (message is String && message.isNotEmpty) {
      return message;
    }
    return null;
  }
}
