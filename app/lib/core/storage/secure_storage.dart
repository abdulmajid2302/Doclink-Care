import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:logger/logger.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'storage_keys.dart';

abstract class SecureStorage {
  Future<void> setToken(String token);
  Future<String?> getToken();
  Future<void> setRefreshToken(String token);
  Future<String?> getRefreshToken();
  Future<void> saveUserData(Map<String, dynamic> userData);
  Future<Map<String, dynamic>?> getUserData();
  Future<void> clearAll();
}

class SecureStorageImpl implements SecureStorage {
  SecureStorageImpl({
    FlutterSecureStorage? secureStorage,
    SharedPreferences? preferences,
    Logger? logger,
  })  : _secureStorage = secureStorage ??
            const FlutterSecureStorage(
              aOptions: AndroidOptions(encryptedSharedPreferences: true),
              iOptions: IOSOptions(accessibility: KeychainAccessibility.first_unlock),
            ),
        _preferences = preferences,
        _logger = logger ?? Logger();

  final FlutterSecureStorage _secureStorage;
  SharedPreferences? _preferences;
  final Logger _logger;

  Future<SharedPreferences> get _prefs async {
    return _preferences ??= await SharedPreferences.getInstance();
  }

  @override
  Future<void> setToken(String token) async {
    try {
      await _secureStorage.write(key: StorageKeys.authToken, value: token);
    } catch (error, stackTrace) {
      _logger.e('Failed to save auth token', error: error, stackTrace: stackTrace);
      rethrow;
    }
  }

  @override
  Future<String?> getToken() async {
    try {
      return _secureStorage.read(key: StorageKeys.authToken);
    } catch (error, stackTrace) {
      _logger.e('Failed to read auth token', error: error, stackTrace: stackTrace);
      return null;
    }
  }

  @override
  Future<void> setRefreshToken(String token) async {
    try {
      await _secureStorage.write(key: StorageKeys.refreshToken, value: token);
    } catch (error, stackTrace) {
      _logger.e('Failed to save refresh token', error: error, stackTrace: stackTrace);
      rethrow;
    }
  }

  @override
  Future<String?> getRefreshToken() async {
    try {
      return _secureStorage.read(key: StorageKeys.refreshToken);
    } catch (error, stackTrace) {
      _logger.e('Failed to read refresh token', error: error, stackTrace: stackTrace);
      return null;
    }
  }

  @override
  Future<void> saveUserData(Map<String, dynamic> userData) async {
    try {
      final prefs = await _prefs;

      if (userData['email'] != null) {
        await prefs.setString(StorageKeys.userEmail, userData['email'].toString());
      }
      if (userData['id'] != null) {
        await prefs.setString(StorageKeys.userId, userData['id'].toString());
      } else if (userData['_id'] != null) {
        await prefs.setString(StorageKeys.userId, userData['_id'].toString());
      } else if (userData['userId'] != null) {
        await prefs.setString(StorageKeys.userId, userData['userId'].toString());
      }

      await prefs.setString(StorageKeys.userData, jsonEncode(userData));
      await prefs.setString(
        StorageKeys.lastLoginTime,
        DateTime.now().toIso8601String(),
      );
    } catch (error, stackTrace) {
      _logger.e('Failed to save user data', error: error, stackTrace: stackTrace);
      rethrow;
    }
  }

  @override
  Future<Map<String, dynamic>?> getUserData() async {
    try {
      final prefs = await _prefs;
      final rawData = prefs.getString(StorageKeys.userData);
      if (rawData == null || rawData.isEmpty) {
        return null;
      }
      final decoded = jsonDecode(rawData);
      if (decoded is Map<String, dynamic>) {
        return decoded;
      }
      return null;
    } catch (error, stackTrace) {
      _logger.e('Failed to read user data', error: error, stackTrace: stackTrace);
      return null;
    }
  }

  @override
  Future<void> clearAll() async {
    try {
      await _secureStorage.delete(key: StorageKeys.authToken);
      await _secureStorage.delete(key: StorageKeys.refreshToken);

      final prefs = await _prefs;
      await prefs.remove(StorageKeys.userEmail);
      await prefs.remove(StorageKeys.userId);
      await prefs.remove(StorageKeys.lastLoginTime);
      await prefs.remove(StorageKeys.userData);
    } catch (error, stackTrace) {
      _logger.e('Failed to clear storage', error: error, stackTrace: stackTrace);
      rethrow;
    }
  }
}
