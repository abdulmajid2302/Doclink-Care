import '../../../../core/errors/exceptions.dart';
import '../../../../core/storage/secure_storage.dart';
import '../models/user_model.dart';

/// Contract for local authentication persistence.
abstract class AuthLocalDataSource {
  /// Persists auth token and user details locally.
  Future<void> saveAuthData({
    required String token,
    required UserModel user,
    String? refreshToken,
  });

  /// Returns the stored JWT token, if any.
  Future<String?> getToken();

  /// Returns cached user details, if any.
  Future<UserModel?> getUser();

  /// Clears all locally stored auth data.
  Future<void> clearAuthData();
}

/// [AuthLocalDataSource] backed by [SecureStorage].
class AuthLocalDataSourceImpl implements AuthLocalDataSource {
  /// Creates an [AuthLocalDataSourceImpl].
  AuthLocalDataSourceImpl(this._secureStorage);

  final SecureStorage _secureStorage;

  @override
  Future<void> saveAuthData({
    required String token,
    required UserModel user,
    String? refreshToken,
  }) async {
    try {
      await _secureStorage.setToken(token);
      if (refreshToken != null && refreshToken.isNotEmpty) {
        await _secureStorage.setRefreshToken(refreshToken);
      }
      await _secureStorage.saveUserData(user.toJson());
    } catch (error) {
      throw CacheException(
        message: error.toString(),
      );
    }
  }

  @override
  Future<String?> getToken() {
    return _secureStorage.getToken();
  }

  @override
  Future<UserModel?> getUser() async {
    try {
      final userData = await _secureStorage.getUserData();
      if (userData == null) {
        return null;
      }
      return UserModel.fromJson(userData);
    } catch (error) {
      throw CacheException(
        message: error.toString(),
      );
    }
  }

  @override
  Future<void> clearAuthData() {
    return _secureStorage.clearAll();
  }
}
