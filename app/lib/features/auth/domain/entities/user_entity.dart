/// Domain representation of an authenticated DocLink user.
class UserEntity {
  /// Creates a [UserEntity].
  const UserEntity({
    required this.userId,
    required this.email,
    required this.fullName,
    required this.phone,
    this.profileImage,
    required this.userType,
    this.dateOfBirth,
    this.gender,
    this.bloodType,
    required this.isVerified,
    required this.createdAt,
    required this.updatedAt,
  });

  /// Unique user identifier.
  final String userId;

  /// User email address.
  final String email;

  /// Full display name.
  final String fullName;

  /// Contact phone number.
  final String phone;

  /// Optional profile image URL.
  final String? profileImage;

  /// Application role such as `patient`.
  final String userType;

  /// Optional date of birth.
  final DateTime? dateOfBirth;

  /// Optional gender value.
  final String? gender;

  /// Optional blood type.
  final String? bloodType;

  /// Whether the account has been verified.
  final bool isVerified;

  /// Account creation timestamp.
  final DateTime createdAt;

  /// Last update timestamp.
  final DateTime updatedAt;

  /// Returns a copy of this entity with overridden fields.
  UserEntity copyWith({
    String? userId,
    String? email,
    String? fullName,
    String? phone,
    String? profileImage,
    String? userType,
    DateTime? dateOfBirth,
    String? gender,
    String? bloodType,
    bool? isVerified,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return UserEntity(
      userId: userId ?? this.userId,
      email: email ?? this.email,
      fullName: fullName ?? this.fullName,
      phone: phone ?? this.phone,
      profileImage: profileImage ?? this.profileImage,
      userType: userType ?? this.userType,
      dateOfBirth: dateOfBirth ?? this.dateOfBirth,
      gender: gender ?? this.gender,
      bloodType: bloodType ?? this.bloodType,
      isVerified: isVerified ?? this.isVerified,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  @override
  String toString() {
    return 'UserEntity(userId: $userId, email: $email, fullName: $fullName, '
        'phone: $phone, userType: $userType, isVerified: $isVerified)';
  }
}
