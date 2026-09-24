import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AuthService extends ChangeNotifier {
  bool _isLoggedIn = false;
  String _userRole = '';
  String _userName = '';
  String _userEmail = '';
  String _token = '';
  String _userId = '';

  bool get isLoggedIn => _isLoggedIn;
  String get userRole => _userRole;
  String get userName => _userName;
  String get userEmail => _userEmail;
  String get token => _token;
  String get userId => _userId;

  Future<void> bootstrap() async {
    final prefs = await SharedPreferences.getInstance();
    _isLoggedIn = prefs.getBool('isLoggedIn') ?? false;
    _userRole = prefs.getString('userRole') ?? '';
    _userName = prefs.getString('userName') ?? '';
    _userEmail = prefs.getString('userEmail') ?? '';
    _token = prefs.getString('token') ?? '';
    _userId = prefs.getString('userId') ?? '';
    notifyListeners();
  }

  Future<void> login({
    required String role,
    required String name,
    required String email,
    required String token,
    required String id,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    _isLoggedIn = true;
    _userRole = role;
    _userName = name;
    _userEmail = email;
    _token = token;
    _userId = id;

    await prefs.setBool('isLoggedIn', true);
    await prefs.setString('userRole', role);
    await prefs.setString('userName', name);
    await prefs.setString('userEmail', email);
    await prefs.setString('token', token);
    await prefs.setString('userId', id);
    notifyListeners();
  }

  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    _isLoggedIn = false;
    _userRole = '';
    _userName = '';
    _userEmail = '';
    _token = '';
    _userId = '';

    await prefs.clear();
    notifyListeners();
  }

  bool hasRole(String role) => _userRole == role;
}
