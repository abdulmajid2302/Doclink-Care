import '../../domain/entities/user_entity.dart';

/// Data model for authenticated user payloads returned by the API.
class UserModel extends UserEntity {
  /// Creates a [UserModel].
  const UserModel({
    required super.userId,
    required super.email,
    required super.fullName,
    required super.phone,
    super.profileImage,
    required super.userType,
    super.dateOfBirth,
    super.gender,
    super.bloodType,
    required super.isVerified,
    required super.createdAt,
    required super.updatedAt,
  });

  /// Builds a [UserModel] from API JSON.
  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      userId: _readId(json),
      email: json['email']?.toString() ?? '',
      fullName: json['fullName']?.toString() ??
          json['name']?.toString() ??
          '',
      phone: json['phone']?.toString() ?? '',
      profileImage: json['profileImage']?.toString(),
      userType: json['userType']?.toString() ??
          json['role']?.toString() ??
          'patient',
      dateOfBirth: _parseDate(json['dateOfBirth']),
      gender: json['gender']?.toString(),
      bloodType: json['bloodType']?.toString() ?? json['bloodGroup']?.toString(),
      isVerified: json['isVerified'] == true || json['isAuthenticated'] == true,
      createdAt: _parseDate(json['createdAt']) ?? DateTime.now(),
      updatedAt: _parseDate(json['updatedAt']) ??
          _parseDate(json['lastLogin']) ??
          DateTime.now(),
    );
  }

  /// Converts this model to JSON for local persistence and requests.
  Map<String, dynamic> toJson() {
    return {
      'id': userId,
      '_id': userId,
      'email': email,
      'fullName': fullName,
      'name': fullName,
      'phone': phone,
      'profileImage': profileImage,
      'userType': userType,
      'role': userType,
      'dateOfBirth': dateOfBirth?.toIso8601String(),
      'gender': gender,
      'bloodType': bloodType,
      'bloodGroup': bloodType,
      'isVerified': isVerified,
      'createdAt': createdAt.toIso8601String(),
      'updatedAt': updatedAt.toIso8601String(),
    };
  }

  /// Returns a copy of this model with overridden fields.
  @override
  UserModel copyWith({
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
    return UserModel(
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

  static String _readId(Map<String, dynamic> json) {
    final id = json['userId'] ?? json['id'] ?? json['_id'];
    return id?.toString() ?? '';
  }

  static DateTime? _parseDate(dynamic value) {
    if (value == null) {
      return null;
    }
    if (value is DateTime) {
      return value;
    }
    return DateTime.tryParse(value.toString());
  }
}
