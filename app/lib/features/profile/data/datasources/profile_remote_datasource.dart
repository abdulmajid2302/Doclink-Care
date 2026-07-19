import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/utils/api_response_parser.dart';

/// Patient profile returned by `/api/patient/profile`.
class PatientProfileModel {
  const PatientProfileModel({
    required this.id,
    required this.name,
    required this.email,
    this.phone,
    this.dateOfBirth,
    this.gender,
    this.bloodGroup,
    this.city,
    this.profileImage,
  });

  final String id;
  final String name;
  final String email;
  final String? phone;
  final String? dateOfBirth;
  final String? gender;
  final String? bloodGroup;
  final String? city;
  final String? profileImage;

  factory PatientProfileModel.fromJson(Map<String, dynamic> json) {
    return PatientProfileModel(
      id: json['_id']?.toString() ?? json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      phone: json['phone']?.toString(),
      dateOfBirth: json['dateOfBirth']?.toString(),
      gender: json['gender']?.toString(),
      bloodGroup: json['bloodGroup']?.toString(),
      city: json['city']?.toString(),
      profileImage: json['profileImage']?.toString(),
    );
  }

  Map<String, dynamic> toUpdateJson() {
    return {
      if (name.isNotEmpty) 'name': name,
      if (phone != null) 'phone': phone,
      if (city != null) 'city': city,
      if (gender != null) 'gender': gender,
      if (bloodGroup != null) 'bloodGroup': bloodGroup,
    };
  }

  PatientProfileModel copyWith({
    String? name,
    String? phone,
    String? city,
    String? gender,
    String? bloodGroup,
  }) {
    return PatientProfileModel(
      id: id,
      name: name ?? this.name,
      email: email,
      phone: phone ?? this.phone,
      dateOfBirth: dateOfBirth,
      gender: gender ?? this.gender,
      bloodGroup: bloodGroup ?? this.bloodGroup,
      city: city ?? this.city,
      profileImage: profileImage,
    );
  }
}

abstract class ProfileRemoteDataSource {
  Future<PatientProfileModel> getProfile();
  Future<PatientProfileModel> updateProfile(PatientProfileModel profile);
}

class ProfileRemoteDataSourceImpl implements ProfileRemoteDataSource {
  ProfileRemoteDataSourceImpl(this._client);

  final DioClient _client;

  @override
  Future<PatientProfileModel> getProfile() async {
    final response = await _client.get(ApiConfig.userProfile);
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    return PatientProfileModel.fromJson(data);
  }

  @override
  Future<PatientProfileModel> updateProfile(PatientProfileModel profile) async {
    final response = await _client.put(
      ApiConfig.userUpdate,
      data: profile.toUpdateJson(),
    );
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    return PatientProfileModel.fromJson(data);
  }
}
