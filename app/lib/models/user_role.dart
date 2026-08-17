enum UserRole { patient, doctor, assistant }

extension UserRoleX on UserRole {
  String get label {
    switch (this) {
      case UserRole.patient:
        return 'Patient';
      case UserRole.doctor:
        return 'Doctor';
      case UserRole.assistant:
        return 'Assistant';
    }
  }

  String get storageKey => name;

  String get loginPath {
    switch (this) {
      case UserRole.patient:
        return '/patient/login';
      case UserRole.doctor:
        return '/doctor/login';
      case UserRole.assistant:
        return '/clinic/assistant/login';
    }
  }

  String get homePath {
    switch (this) {
      case UserRole.patient:
        return '/patient';
      case UserRole.doctor:
        return '/doctor';
      case UserRole.assistant:
        return '/assistant';
    }
  }
}

class AuthUser {
  AuthUser({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.extra = const {},
  });

  final String id;
  final String name;
  final String email;
  final UserRole role;
  final Map<String, dynamic> extra;

  factory AuthUser.fromJson(UserRole role, Map<String, dynamic> json) {
    return AuthUser(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: json['name']?.toString() ?? 'User',
      email: json['email']?.toString() ?? '',
      role: role,
      extra: Map<String, dynamic>.from(json),
    );
  }
}
