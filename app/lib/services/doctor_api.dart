import '../../core/api/api_client.dart';
import '../../models/appointment.dart';

class DoctorApi {
  DoctorApi(this._api);

  final ApiClient _api;

  Future<Map<String, dynamic>> getDashboardStats() async {
    final response = await _api.get('/doctor/dashboard-stats');
    return Map<String, dynamic>.from(response['data'] as Map? ?? {});
  }

  Future<List<AppointmentItem>> getAppointments({String? status}) async {
    final response = await _api.get(
      '/doctor/appointments',
      query: status != null && status != 'all' ? {'status': status} : null,
    );
    final data = response['data'];
    if (data is! List) return [];
    return data.map((e) => AppointmentItem.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<void> updateAppointmentStatus(String id, String status) async {
    await _api.put('/doctor/appointments/$id/status', body: {'status': status});
  }
}
