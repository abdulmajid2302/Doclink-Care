import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/utils/api_response_parser.dart';
import '../../../home/data/models/appointment_model.dart';

abstract class AppointmentsRemoteDataSource {
  Future<List<AppointmentModel>> getAppointments();
  Future<void> cancelAppointment(String id, {String? reason});
  Future<void> submitReview({
    required String appointmentId,
    required int rating,
    String? comment,
  });
}

class AppointmentsRemoteDataSourceImpl implements AppointmentsRemoteDataSource {
  AppointmentsRemoteDataSourceImpl(this._client);

  final DioClient _client;

  @override
  Future<List<AppointmentModel>> getAppointments() async {
    final response = await _client.get(ApiConfig.appointmentsList);
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
    final data = ApiResponseParser.parseData(response);
    if (data is! List) {
      return const [];
    }
    return data
        .whereType<Map<String, dynamic>>()
        .map(AppointmentModel.fromJson)
        .toList();
  }

  @override
  Future<void> cancelAppointment(String id, {String? reason}) async {
    final response = await _client.put(
      ApiConfig.cancelAppointment(id),
      data: reason == null ? null : {'cancellationReason': reason},
    );
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
  }

  @override
  Future<void> submitReview({
    required String appointmentId,
    required int rating,
    String? comment,
  }) async {
    final response = await _client.post(
      ApiConfig.appointmentsReview,
      data: {
        'appointmentId': appointmentId,
        'rating': rating,
        if (comment != null) 'comment': comment,
      },
    );
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }
  }
}
