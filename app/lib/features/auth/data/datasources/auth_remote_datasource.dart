import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/network/network_exception.dart' as dio_network;
import '../../../../core/utils/api_response_parser.dart';
import '../../../../core/utils/validators.dart';
import '../models/auth_response_model.dart';
import '../models/user_model.dart';

/// Contract for remote authentication API operations.
abstract class AuthRemoteDataSource {
  /// Registers a new patient account.
  Future<AuthResponseModel> signUp({
    required String email,
    required String password,
    required String fullName,
    required String phone,
  });

  /// Signs in an existing patient account.
  Future<AuthResponseModel> signIn({
    required String email,
    required String password,
  });

  /// Fetches the currently authenticated user profile.
  Future<UserModel> getCurrentUser();

  /// Logs out the current session on the server.
  Future<void> logout();

  /// Initiates a password reset flow for the given email.
  Future<void> resetPassword({required String email});
}

/// [AuthRemoteDataSource] implementation using [DioClient].
class AuthRemoteDataSourceImpl implements AuthRemoteDataSource {
  /// Creates an [AuthRemoteDataSourceImpl].
  AuthRemoteDataSourceImpl(this._client);

  final DioClient _client;

  @override
  Future<AuthResponseModel> signUp({
    required String email,
    required String password,
    required String fullName,
    required String phone,
  }) async {
    _validateSignUpInputs(
      email: email,
      password: password,
      fullName: fullName,
      phone: phone,
    );

    try {
      final response = await _client.post(
        ApiConfig.authSignUp,
        data: {
          'email': email.trim(),
          'password': password,
          'name': fullName.trim(),
          'phone': phone.trim(),
          'userType': ApiConfig.defaultUserType,
        },
      );

      if (response is! Map<String, dynamic>) {
        throw const ServerException(message: AppStrings.serverError);
      }

      final payload = ApiResponseParser.parseAuthPayload(response);
      return AuthResponseModel.fromJson(payload);
    } catch (error) {
      throw _mapError(
        error,
        validationMessage: AppStrings.signUpInvalidEmail,
        authMessage: AppStrings.emailAlreadyRegistered,
        notFoundMessage: AppStrings.noAccountFound,
      );
    }
  }

  @override
  Future<AuthResponseModel> signIn({
    required String email,
    required String password,
  }) async {
    if (!Validators.validateEmail(email)) {
      throw const ValidationException(message: AppStrings.signUpInvalidEmail);
    }
    if (password.isEmpty) {
      throw const ValidationException(message: AppStrings.requiredField);
    }

    try {
      final response = await _client.post(
        ApiConfig.authLogin,
        data: {
          'email': email.trim(),
          'password': password,
        },
      );

      if (response is! Map<String, dynamic>) {
        throw const ServerException(message: AppStrings.serverError);
      }

      final payload = ApiResponseParser.parseAuthPayload(response);
      return AuthResponseModel.fromJson(payload);
    } catch (error) {
      throw _mapError(
        error,
        validationMessage: AppStrings.emailOrPasswordIncorrect,
        authMessage: AppStrings.emailOrPasswordIncorrect,
        notFoundMessage: AppStrings.noAccountFound,
        forbiddenMessage: AppStrings.accountDisabled,
      );
    }
  }

  @override
  Future<UserModel> getCurrentUser() async {
    try {
      final response = await _client.get(ApiConfig.userProfile);

      if (response is! Map<String, dynamic>) {
        throw const ServerException(message: AppStrings.serverError);
      }

      final data = ApiResponseParser.parseData(response);
      if (data is! Map<String, dynamic>) {
        throw const ServerException(message: AppStrings.serverError);
      }

      return UserModel.fromJson(data);
    } catch (error) {
      throw _mapError(
        error,
        authMessage: AppStrings.sessionExpired,
      );
    }
  }

  @override
  Future<void> logout() async {
    try {
      final response = await _client.post(ApiConfig.authLogout);

      if (response is Map<String, dynamic>) {
        if (response['success'] == false) {
          throw CustomException(
            message: response['message']?.toString() ?? AppStrings.genericError,
            type: 'api',
          );
        }
      }
    } catch (error) {
      throw _mapError(error);
    }
  }

  @override
  Future<void> resetPassword({required String email}) async {
    if (!Validators.validateEmail(email)) {
      throw const ValidationException(message: AppStrings.signUpInvalidEmail);
    }

    try {
      final response = await _client.post(
        ApiConfig.authForgotPassword,
        data: {'email': email.trim()},
      );

      if (response is! Map<String, dynamic>) {
        throw const ServerException(message: AppStrings.serverError);
      }

      ApiResponseParser.parseData(response);
    } catch (error) {
      throw _mapError(error);
    }
  }

  void _validateSignUpInputs({
    required String email,
    required String password,
    required String fullName,
    required String phone,
  }) {
    if (!Validators.validateEmail(email)) {
      throw const ValidationException(message: AppStrings.signUpInvalidEmail);
    }
    if (password.length < 6) {
      throw const ValidationException(message: AppStrings.signUpPasswordTooShort);
    }
    if (!Validators.validateName(fullName)) {
      throw const ValidationException(message: AppStrings.invalidName);
    }
    if (!Validators.validatePhone(phone)) {
      throw const ValidationException(message: AppStrings.signUpInvalidPhone);
    }
  }

  Exception _mapError(
    Object error, {
    String? validationMessage,
    String? authMessage,
    String? notFoundMessage,
    String? forbiddenMessage,
  }) {
    if (error is ValidationException) {
      return error;
    }
    if (error is AuthException) {
      return error;
    }
    if (error is ServerException) {
      return error;
    }
    if (error is CustomException) {
      return error;
    }
    if (error is NetworkException) {
      return error;
    }

    if (error is dio_network.NetworkException) {
      final statusCode = error.statusCode;

      if (error.type == 'timeout' || error.type == 'connection') {
        return NetworkException(
          message: AppStrings.checkInternetConnection,
          statusCode: statusCode,
        );
      }

      switch (statusCode) {
        case 400:
          return ValidationException(
            message: validationMessage ?? _friendlyMessage(error.message),
            statusCode: statusCode,
          );
        case 401:
          return AuthException(
            message: authMessage ?? AppStrings.emailOrPasswordIncorrect,
            statusCode: statusCode,
          );
        case 403:
          return AuthException(
            message: forbiddenMessage ?? AppStrings.accountDisabled,
            statusCode: statusCode,
          );
        case 404:
          return AuthException(
            message: notFoundMessage ?? AppStrings.noAccountFound,
            statusCode: statusCode,
          );
        case 409:
          return ValidationException(
            message: AppStrings.emailAlreadyRegistered,
            statusCode: statusCode,
          );
        default:
          if (statusCode != null && statusCode >= 500) {
            return ServerException(
              message: AppStrings.serverError,
              statusCode: statusCode,
            );
          }
          return CustomException(
            message: _friendlyMessage(error.message),
            statusCode: statusCode,
            type: error.type,
          );
      }
    }

    return CustomException(
      message: AppStrings.genericError,
      type: 'unknown',
    );
  }

  String _friendlyMessage(String message) {
    final normalized = message.toLowerCase();
    if (normalized.contains('already')) {
      return AppStrings.emailAlreadyRegistered;
    }
    if (normalized.contains('password')) {
      return AppStrings.signUpPasswordTooShort;
    }
    if (normalized.contains('email')) {
      return AppStrings.signUpInvalidEmail;
    }
    if (normalized.contains('phone')) {
      return AppStrings.signUpInvalidPhone;
    }
    return message.isNotEmpty ? message : AppStrings.genericError;
  }
}
