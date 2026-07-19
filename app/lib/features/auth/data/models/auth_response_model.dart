import '../models/user_model.dart';

/// Authentication payload returned by sign-in and sign-up endpoints.
class AuthResponseModel {
  /// Creates an [AuthResponseModel].
  const AuthResponseModel({
    required this.token,
    required this.refreshToken,
    required this.user,
    required this.message,
  });

  /// JWT access token.
  final String token;

  /// Refresh token when provided by the backend.
  final String refreshToken;

  /// Authenticated user details.
  final UserModel user;

  /// API response message.
  final String message;

  /// Builds an [AuthResponseModel] from API JSON.
  factory AuthResponseModel.fromJson(Map<String, dynamic> json) {
    final userJson = json['user'];
    return AuthResponseModel(
      token: json['token']?.toString() ?? '',
      refreshToken: json['refreshToken']?.toString() ?? '',
      user: userJson is Map<String, dynamic>
          ? UserModel.fromJson(userJson)
          : UserModel.fromJson(const {}),
      message: json['message']?.toString() ?? '',
    );
  }

  /// Converts this model to JSON.
  Map<String, dynamic> toJson() {
    return {
      'token': token,
      'refreshToken': refreshToken,
      'user': user.toJson(),
      'message': message,
    };
  }
}
