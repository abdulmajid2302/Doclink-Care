class ApiException implements Exception {
  ApiException(this.message, {this.statusCode, this.field});

  final String message;
  final int? statusCode;
  final String? field;

  @override
  String toString() => message;
}
