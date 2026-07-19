import 'package:shared_preferences/shared_preferences.dart';

import 'storage_keys.dart';
import '../enums/user_role.dart';

/// Persists onboarding and role selection state locally.
class AppPreferences {
  AppPreferences(this._preferences);

  final SharedPreferences _preferences;

  /// Loads preferences from device storage.
  static Future<AppPreferences> create() async {
    return AppPreferences(await SharedPreferences.getInstance());
  }

  /// Whether the marketing onboarding carousel has been completed.
  bool get hasSeenOnboarding =>
      _preferences.getBool(StorageKeys.hasSeenOnboarding) ?? false;

  /// Marks onboarding as completed.
  Future<void> setOnboardingSeen() {
    return _preferences.setBool(StorageKeys.hasSeenOnboarding, true);
  }

  /// Selected user role for the current install session.
  UserRole get selectedRole =>
      UserRoleX.fromString(_preferences.getString(StorageKeys.selectedRole));

  /// Persists the selected [role].
  Future<void> setSelectedRole(UserRole role) {
    return _preferences.setString(StorageKeys.selectedRole, role.value);
  }
}
