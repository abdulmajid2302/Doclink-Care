import 'dart:convert';
import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// What is persisted between app launches for a signed-in user.
class StoredSession {
  const StoredSession({
    required this.token,
    required this.role,
    required this.user,
  });

  final String token;
  final String role;
  final Map<String, dynamic> user;
}

/// Persists the session. The token never goes to SharedPreferences.
abstract class TokenStorage {
  Future<StoredSession?> read();
  Future<void> write(StoredSession session);
  Future<void> clear();

  /// A random ID for this installation, created once and kept across
  /// sign-outs. The backend uses it to recognise devices that already passed
  /// the emailed new-device check.
  Future<String> deviceId();
}

/// 32 random bytes, URL-safe, no padding (43 characters).
String newDeviceId() {
  final rnd = Random.secure();
  final bytes = List<int>.generate(32, (_) => rnd.nextInt(256));
  return base64Url.encode(bytes).replaceAll('=', '');
}

class SecureTokenStorage implements TokenStorage {
  const SecureTokenStorage([this._storage = const FlutterSecureStorage()]);

  final FlutterSecureStorage _storage;

  static const _tokenKey = 'doclink_token';
  static const _roleKey = 'doclink_role';
  static const _userKey = 'doclink_user';
  static const _deviceKey = 'doclink_device_id';

  @override
  Future<String> deviceId() async {
    try {
      final existing = await _storage.read(key: _deviceKey);
      if (existing != null && RegExp(r'^[A-Za-z0-9_-]{16,128}$').hasMatch(existing)) return existing;
      final id = newDeviceId();
      await _storage.write(key: _deviceKey, value: id);
      return id;
    } catch (_) {
      return newDeviceId();
    }
  }

  @override
  Future<StoredSession?> read() async {
    try {
      final token = await _storage.read(key: _tokenKey);
      final role = await _storage.read(key: _roleKey);
      if (token == null || token.isEmpty || role == null || role.isEmpty) {
        return null;
      }
      Map<String, dynamic> user = const {};
      final rawUser = await _storage.read(key: _userKey);
      if (rawUser != null && rawUser.isNotEmpty) {
        final decoded = jsonDecode(rawUser);
        if (decoded is Map) user = Map<String, dynamic>.from(decoded);
      }
      return StoredSession(token: token, role: role, user: user);
    } catch (_) {
      // Unreadable keystore entry (e.g. after a device restore): start clean.
      await clear();
      return null;
    }
  }

  @override
  Future<void> write(StoredSession session) async {
    await _storage.write(key: _tokenKey, value: session.token);
    await _storage.write(key: _roleKey, value: session.role);
    await _storage.write(key: _userKey, value: jsonEncode(session.user));
  }

  @override
  Future<void> clear() async {
    try {
      await _storage.delete(key: _tokenKey);
      await _storage.delete(key: _roleKey);
      await _storage.delete(key: _userKey);
    } catch (_) {}
  }
}
