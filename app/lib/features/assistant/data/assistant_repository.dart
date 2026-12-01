import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/auth/session.dart';
import '../../../core/network/api_client.dart';
import '../../doctor/data/doctor_models.dart';

final assistantRepositoryProvider = Provider<AssistantRepository>(
  (ref) => AssistantRepository(ref.watch(apiClientProvider)),
);

String _s(Object? v) => v == null || v.toString() == 'null' ? '' : v.toString().trim();
int _i(Object? v) => v is num ? v.toInt() : num.tryParse(_s(v))?.toInt() ?? 0;

/// One bookable fixed slot (from the backend's slot engine).
class DeskSlot {
  const DeskSlot({
    required this.time,
    required this.displayTime,
    required this.clinicId,
    required this.clinicName,
    required this.isBooked,
    required this.bookedCount,
    required this.maxLimit,
    required this.fee,
  });

  /// 24-hour `HH:mm`, what the booking endpoints expect.
  final String time;
  final String displayTime;
  final String clinicId;
  final String clinicName;
  final bool isBooked;
  final int bookedCount;
  final int maxLimit;
  final int fee;

  factory DeskSlot.fromJson(Map<String, dynamic> j) => DeskSlot(
        time: _s(j['time']),
        displayTime: _s(j['displayTime']).isEmpty ? _s(j['time']) : _s(j['displayTime']),
        clinicId: _s(j['clinicId']),
        clinicName: _s(j['clinicName']),
        isBooked: j['isBooked'] == true,
        bookedCount: _i(j['bookedCount']),
        maxLimit: _i(j['maxLimit']),
        fee: _i(j['consultationFee']),
      );
}

class DeskDay {
  const DeskDay({required this.date, required this.day, required this.slots});

  /// `YYYY-MM-DD` (clinic-local day).
  final String date;
  final String day;
  final List<DeskSlot> slots;

  int get free => slots.where((s) => !s.isBooked).length;

  factory DeskDay.fromJson(Map<String, dynamic> j) => DeskDay(
        date: _s(j['date']),
        day: _s(j['day']),
        slots: [
          if (j['slots'] is List)
            for (final s in j['slots'] as List)
              if (s is Map) DeskSlot.fromJson(Map<String, dynamic>.from(s)),
        ],
      );
}

class DeskClinic {
  const DeskClinic(this.id, this.name, this.city);
  final String id;
  final String name;
  final String city;
}

/// A patient registered at this doctor's clinic.
class ClinicPatient {
  const ClinicPatient({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.gender,
    required this.dateOfBirth,
    required this.createdAt,
  });

  final String id;
  final String name;
  final String email;
  final String phone;
  final String gender;
  final DateTime? dateOfBirth;
  final DateTime? createdAt;

  int? get age => ageFrom(dateOfBirth);

  factory ClinicPatient.fromJson(Map<String, dynamic> j) => ClinicPatient(
        id: _s(j['_id'] ?? j['id']),
        name: _s(j['name']).isEmpty ? 'Patient' : _s(j['name']),
        email: _s(j['email']),
        phone: _s(j['phone']),
        gender: _s(j['gender']),
        dateOfBirth: DateTime.tryParse(_s(j['dateOfBirth'])),
        createdAt: DateTime.tryParse(_s(j['createdAt']))?.toLocal(),
      );
}

/// What the backend reports after a walk-in booking. A new patient gets a
/// temporary password the desk hands over (as the web shows it).
class WalkInResult {
  const WalkInResult({
    required this.message,
    required this.isExisting,
    required this.patientName,
    required this.phone,
    required this.time,
    required this.clinicName,
    required this.duration,
    required this.tempPassword,
  });

  final String message;
  final bool isExisting;
  final String patientName;
  final String phone;
  final String time;
  final String clinicName;
  final int duration;
  final String tempPassword;
}

/// The clinic assistant's desk: appointments, fixed slots, walk-ins and the
/// clinic's patient register. Throws `ApiException`; no offline data.
class AssistantRepository {
  AssistantRepository(this._api);

  final ApiClient _api;

  static List<Map<String, dynamic>> _list(Object? raw) => [
        if (raw is List)
          for (final item in raw)
            if (item is Map) Map<String, dynamic>.from(item),
      ];

  /// GET /clinic/assistant/appointments
  Future<List<DoctorAppointment>> fetchAppointments() async {
    final res = await _api.get('/clinic/assistant/appointments');
    return _list(res['data']).map(DoctorAppointment.fromJson).toList();
  }

  /// PUT /clinic/assistant/appointments/:id/status — `confirmed` or
  /// `cancelled` (with a reason).
  Future<String> updateAppointment(String id, String status, {String? reason}) async {
    final res = await _api.put('/clinic/assistant/appointments/$id/status', body: {
      'status': status,
      if (reason != null && reason.trim().isNotEmpty) 'cancellationReason': reason.trim(),
    });
    return (res['message'] ?? 'Appointment updated.').toString();
  }

  /// GET /clinic/assistant/slots — the next 14 days of fixed slots and the
  /// doctor's clinics.
  Future<(List<DeskDay>, List<DeskClinic>)> fetchSlots({String? clinicId}) async {
    final res = await _api.get('/clinic/assistant/slots',
        query: clinicId == null || clinicId.isEmpty ? null : {'clinicId': clinicId});
    final clinics = [
      for (final c in _list(res['clinics']))
        DeskClinic(_s(c['clinicId']), _s(c['clinicName']).isEmpty ? 'Clinic' : _s(c['clinicName']), _s(c['city'])),
    ];
    return (_list(res['data']).map(DeskDay.fromJson).toList(), clinics);
  }

  /// POST /clinic/assistant/walk-in — registers (or reuses) the patient by
  /// phone and books the chosen slot as a confirmed appointment.
  Future<WalkInResult> registerWalkIn({
    required String name,
    required String phone,
    required String date,
    required String time,
    String? clinicId,
    String? email,
    String? gender,
    String? dateOfBirth,
    String? notes,
  }) async {
    final res = await _api.post('/clinic/assistant/walk-in', body: {
      'name': name.trim(),
      'phone': phone.trim(),
      'date': date,
      'time': time,
      if (clinicId != null && clinicId.isNotEmpty && clinicId != 'primary') 'clinicId': clinicId,
      if (email != null && email.trim().isNotEmpty) 'email': email.trim(),
      if (gender != null && gender.isNotEmpty) 'gender': gender,
      if (dateOfBirth != null && dateOfBirth.isNotEmpty) 'dateOfBirth': dateOfBirth,
      if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
    });
    final data = res['data'] is Map ? Map<String, dynamic>.from(res['data'] as Map) : <String, dynamic>{};
    final patient = data['patient'] is Map ? data['patient'] as Map : const {};
    final appt = data['appointment'] is Map ? data['appointment'] as Map : const {};
    return WalkInResult(
      message: _s(res['message']).isEmpty ? 'Walk-in booked.' : _s(res['message']),
      isExisting: res['isExisting'] == true,
      patientName: _s(patient['name']),
      phone: _s(patient['phone']),
      time: _s(appt['time']),
      clinicName: _s(appt['clinicName']),
      duration: _i(appt['duration']),
      tempPassword: _s(patient['tempPassword']),
    );
  }

  /// GET /clinic/assistant/patients
  Future<List<ClinicPatient>> fetchPatients() async {
    final res = await _api.get('/clinic/assistant/patients');
    return _list(res['data']).map(ClinicPatient.fromJson).toList();
  }
}
