import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/api_client.dart';
import '../api/api_exception.dart';
import '../../models/user_role.dart';

class AuthProvider extends ChangeNotifier {
  AuthProvider(this._api);

  final ApiClient _api;
  static const _tokenKey = 'doclink_token';
  static const _roleKey = 'doclink_role';
  static const _userKey = 'doclink_user';

  AuthUser? _user;
  bool _loading = true;

  AuthUser? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get isLoading => _loading;
  UserRole? get role => _user?.role;

  Future<void> bootstrap() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(_tokenKey);
    final roleName = prefs.getString(_roleKey);
    final userJson = prefs.getString(_userKey);

    if (token != null && roleName != null && userJson != null) {
      _api.setToken(token);
      _user = AuthUser.fromJson(
        UserRole.values.byName(roleName),
        Map<String, dynamic>.from(jsonDecode(userJson) as Map),
      );
    }

    _loading = false;
    notifyListeners();
  }

  Future<void> login({
    required UserRole role,
    required String email,
    required String password,
  }) async {
    final response = await _api.post(
      role.loginPath,
      body: {'email': email.trim(), 'password': password},
      auth: false,
    );

    final token = response['token']?.toString();
    final data = response['data'];
    if (token == null || data is! Map) {
      throw ApiException('Login succeeded but no session was returned.');
    }

    _api.setToken(token);
    _user = AuthUser.fromJson(role, Map<String, dynamic>.from(data));

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    await prefs.setString(_roleKey, role.name);
    await prefs.setString(_userKey, jsonEncode(data));
    notifyListeners();
  }

  Future<void> logout() async {
    _api.setToken(null);
    _user = null;

    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    await prefs.remove(_roleKey);
    await prefs.remove(_userKey);
    notifyListeners();
  }
}
