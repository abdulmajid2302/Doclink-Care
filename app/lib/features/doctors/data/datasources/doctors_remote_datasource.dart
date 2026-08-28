import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/utils/api_response_parser.dart';
import '../models/doctor_model.dart';

/// Remote doctor discovery API operations.
abstract class DoctorsRemoteDataSource {
  Future<List<DoctorModel>> getDoctors({String? searchQuery});

  Future<List<DoctorModel>> getEliteDoctors();

  Future<DoctorModel> getDoctorById(String id);

  Future<List<DoctorDayModel>> getDoctorSlotDays(String doctorId);
}

class DoctorsRemoteDataSourceImpl implements DoctorsRemoteDataSource {
  DoctorsRemoteDataSourceImpl(this._client);

  final DioClient _client;

  @override
  Future<List<DoctorModel>> getDoctors({String? searchQuery}) async {
    return _parseDoctorList(
      await _client.get(
        ApiConfig.doctorsList,
        queryParameters: searchQuery == null || searchQuery.isEmpty
            ? null
            : {'search': searchQuery},
      ),
    );
  }

  @override
  Future<List<DoctorModel>> getEliteDoctors() async {
    return _parseDoctorList(await _client.get(ApiConfig.doctorsTopRated));
  }

  List<DoctorModel> _parseDoctorList(dynamic response) {
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! List) {
      return const [];
    }
    return data
        .whereType<Map<String, dynamic>>()
        .map(DoctorModel.fromJson)
        .toList();
  }

  @override
  Future<DoctorModel> getDoctorById(String id) async {
    final response = await _client.get(ApiConfig.doctorById(id));
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    return DoctorModel.fromJson(data);
  }

  @override
  Future<List<DoctorDayModel>> getDoctorSlotDays(String doctorId) async {
    final response = await _client.get(ApiConfig.doctorSlotsById(doctorId));
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! List) {
      return const [];
    }
    return data
        .whereType<Map<String, dynamic>>()
        .map(DoctorDayModel.fromJson)
        .toList();
  }
}
