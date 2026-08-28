/// Application user roles supported by DocLink.
enum UserRole {
  /// Patient mobile experience.
  patient,

  /// Doctor mobile experience.
  doctor,
}

extension UserRoleX on UserRole {
  /// Serializes the role for storage and API calls.
  String get value => name;

  /// Parses a stored role string safely.
  static UserRole fromString(String? raw) {
    switch (raw?.toLowerCase()) {
      case 'doctor':
        return UserRole.doctor;
      case 'patient':
      default:
        return UserRole.patient;
    }
  }
}
