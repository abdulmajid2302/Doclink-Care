import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/utils/api_response_parser.dart';
import '../models/doctor_model.dart';

/// Remote doctor discovery API operations.
abstract class DoctorsRemoteDataSource {
  Future<List<DoctorModel>> getDoctors({String? searchQuery});

  Future<DoctorModel> getDoctorById(String id);

  Future<List<DoctorSlotModel>> getDoctorSlots(String doctorId);
}

class DoctorsRemoteDataSourceImpl implements DoctorsRemoteDataSource {
  DoctorsRemoteDataSourceImpl(this._client);

  final DioClient _client;

  @override
  Future<List<DoctorModel>> getDoctors({String? searchQuery}) async {
    final response = await _client.get(
      ApiConfig.doctorsList,
      queryParameters: searchQuery == null || searchQuery.isEmpty
          ? null
          : {'search': searchQuery},
    );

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
  Future<List<DoctorSlotModel>> getDoctorSlots(String doctorId) async {
    final response = await _client.get(ApiConfig.doctorSlotsById(doctorId));
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! List) {
      return const [];
    }

    final slots = <DoctorSlotModel>[];
    for (final day in data.whereType<Map<String, dynamic>>()) {
      final date = day['date']?.toString() ?? '';
      final daySlots = day['slots'];
      if (daySlots is List) {
        for (final slot in daySlots.whereType<Map<String, dynamic>>()) {
          slots.add(DoctorSlotModel.fromJson(slot, date));
        }
      }
    }
    return slots.where((slot) => !slot.isBooked).toList();
  }
}
