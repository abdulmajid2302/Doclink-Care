import '../../../../core/constants/strings.dart';
import '../../../../core/errors/exceptions.dart';
import '../../../../core/network/api_config.dart';
import '../../../../core/network/dio_client.dart';
import '../../../../core/network/network_exception.dart' as dio_network;
import '../../../../core/utils/api_response_parser.dart';
import '../models/activity_model.dart';
import '../models/appointment_model.dart';
import '../models/home_stats_model.dart';

/// Contract for home dashboard remote API operations.
abstract class HomeRemoteDataSource {
  /// Returns upcoming appointments for the authenticated patient.
  Future<List<AppointmentModel>> getUpcomingAppointments();

  /// Returns dashboard stats for the authenticated patient.
  Future<HomeStatsModel> getUserStats();

  /// Returns recent activities for the authenticated patient.
  Future<List<ActivityModel>> getRecentActivities();
}

/// [HomeRemoteDataSource] implementation backed by [DioClient].
class HomeRemoteDataSourceImpl implements HomeRemoteDataSource {
  /// Creates a [HomeRemoteDataSourceImpl].
  HomeRemoteDataSourceImpl(this._client);

  final DioClient _client;
  List<AppointmentModel>? _cachedAppointments;

  /// Clears cached appointment data to force a fresh API fetch.
  void clearCache() {
    _cachedAppointments = null;
  }

  Future<List<AppointmentModel>> _fetchAppointments() async {
    if (_cachedAppointments != null) {
      return _cachedAppointments!;
    }

    final response = await _client.get(ApiConfig.appointmentsList);
    if (response is! Map<String, dynamic>) {
      throw const ServerException(message: AppStrings.serverError);
    }

    final data = ApiResponseParser.parseData(response);
    final appointments = _parseAppointmentList(data);
    _cachedAppointments = appointments;
    return appointments;
  }

  @override
  Future<List<AppointmentModel>> getUpcomingAppointments() async {
    try {
      final appointments = await _fetchAppointments();
      final upcoming = appointments.where((item) => item.isUpcoming).toList()
        ..sort((a, b) {
          final aDate = a.appointmentDate ?? DateTime.now();
          final bDate = b.appointmentDate ?? DateTime.now();
          return aDate.compareTo(bDate);
        });
      return upcoming;
    } catch (error) {
      throw _mapError(error);
    }
  }

  @override
  Future<HomeStatsModel> getUserStats() async {
    try {
      final appointments = await _fetchAppointments();
      return HomeStatsModel.fromAppointments(appointments);
    } catch (error) {
      throw _mapError(error);
    }
  }

  @override
  Future<List<ActivityModel>> getRecentActivities() async {
    try {
      try {
        final response = await _client.get(ApiConfig.activitiesList);
        if (response is Map<String, dynamic>) {
          final data = ApiResponseParser.parseData(response);
          if (data is List) {
            return data
                .whereType<Map<String, dynamic>>()
                .map(ActivityModel.fromJson)
                .take(3)
                .toList();
          }
        }
      } on Exception {
        // Fall back to appointment-derived activities when endpoint is unavailable.
      }

      final appointments = await _fetchAppointments();
      final sorted = [...appointments]
        ..sort((a, b) {
          final aTime = a.createdAt ?? a.appointmentDate ?? DateTime.fromMillisecondsSinceEpoch(0);
          final bTime = b.createdAt ?? b.appointmentDate ?? DateTime.fromMillisecondsSinceEpoch(0);
          return bTime.compareTo(aTime);
        });

      return sorted.take(3).map(ActivityModel.fromAppointment).toList();
    } catch (error) {
      throw _mapError(error);
    }
  }

  List<AppointmentModel> _parseAppointmentList(dynamic data) {
    if (data is! List) {
      return const [];
    }

    return data
        .whereType<Map<String, dynamic>>()
        .map(AppointmentModel.fromJson)
        .toList();
  }

  Exception _mapError(Object error) {
    if (error is AuthException) {
      return error;
    }
    if (error is ServerException) {
      return error;
    }
    if (error is NetworkException) {
      return error;
    }
    if (error is CustomException) {
      return error;
    }

    if (error is dio_network.NetworkException) {
      if (error.type == 'timeout' || error.type == 'connection') {
        return NetworkException(
          message: AppStrings.checkInternetConnection,
          statusCode: error.statusCode,
        );
      }

      if (error.statusCode == 401 || error.statusCode == 403) {
        return AuthException(
          message: AppStrings.sessionExpired,
          statusCode: error.statusCode,
        );
      }

      return ServerException(
        message: error.message,
        statusCode: error.statusCode,
      );
    }

    return const ServerException(message: AppStrings.serverError);
  }
}
