import '../../core/api/api_client.dart';
import '../../models/appointment.dart';
import '../../models/doctor.dart';
import '../../models/slot_day.dart';

class PatientApi {
  PatientApi(this._api);

  final ApiClient _api;

  Future<List<DoctorSummary>> getApprovedDoctors({String? search}) async {
    final response = await _api.get(
      '/doctor/approved',
      query: search != null && search.isNotEmpty ? {'search': search} : null,
      auth: false,
    );
    final data = response['data'];
    if (data is! List) return [];
    return data.map((e) => DoctorSummary.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<List<SlotDay>> getDoctorSlots(String doctorId, {String? clinicId}) async {
    final response = await _api.get(
      '/patient/doctors/$doctorId/slots',
      query: clinicId != null ? {'clinicId': clinicId} : null,
    );
    final data = response['data'];
    if (data is! List) return [];
    return data.map((e) => SlotDay.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<Map<String, dynamic>> bookAppointment({
    required String doctorId,
    required String doctorName,
    required String specialization,
    required num consultationFee,
    required String preferredDate,
    required String preferredTime,
  }) async {
    return _api.post('/patient/appointments/book', body: {
      'doctorId': doctorId,
      'doctorName': doctorName,
      'specialization': specialization,
      'consultationFee': consultationFee,
      'preferredDate': preferredDate,
      'preferredTime': preferredTime,
    });
  }

  Future<List<AppointmentItem>> getAppointments() async {
    final response = await _api.get('/patient/appointments');
    final data = response['data'];
    if (data is! List) return [];
    return data.map((e) => AppointmentItem.fromJson(Map<String, dynamic>.from(e as Map))).toList();
  }

  Future<void> cancelAppointment(String id) async {
    await _api.put('/patient/appointments/$id/cancel', body: {
      'cancellationReason': 'Cancelled from mobile app',
    });
  }
}
