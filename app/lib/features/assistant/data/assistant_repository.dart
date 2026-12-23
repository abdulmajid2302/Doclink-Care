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
  const DeskDay({
    required this.date,
    required this.day,
    required this.slots,
    this.isAvailable = true,
    this.availableSlotsCount,
    this.bookedSlotsCount,
    this.totalSlotsCount,
  });

  /// `YYYY-MM-DD` (clinic-local day).
  final String date;
  final String day;
  final List<DeskSlot> slots;

  /// The slot engine's flags for the slot desk (fall back to the slot list
  /// when the payload predates them).
  final bool isAvailable;
  final int? availableSlotsCount;
  final int? bookedSlotsCount;
  final int? totalSlotsCount;

  int get free => slots.where((s) => !s.isBooked).length;
  int get available => availableSlotsCount ?? free;
  int get booked => bookedSlotsCount ?? slots.length - free;
  int get total => totalSlotsCount ?? slots.length;

  factory DeskDay.fromJson(Map<String, dynamic> j) {
    final slots = [
      if (j['slots'] is List)
        for (final s in j['slots'] as List)
          if (s is Map) DeskSlot.fromJson(Map<String, dynamic>.from(s)),
    ];
    return DeskDay(
      date: _s(j['date']),
      day: _s(j['day']),
      slots: slots,
      isAvailable: j['isAvailable'] != false,
      availableSlotsCount: j['availableSlotsCount'] is num ? (j['availableSlotsCount'] as num).toInt() : null,
      bookedSlotsCount: j['bookedSlotsCount'] is num ? (j['bookedSlotsCount'] as num).toInt() : null,
      totalSlotsCount: j['totalSlotsCount'] is num ? (j['totalSlotsCount'] as num).toInt() : null,
    );
  }
}

/// One day of the doctor's weekly schedule template (slot desk preview).
class ScheduleDay {
  const ScheduleDay({
    required this.day,
    required this.label,
    required this.isAvailable,
    required this.start,
    required this.end,
    required this.slotsPerDay,
    required this.visitDuration,
  });

  final String day;
  final String label;
  final bool isAvailable;
  final String start;
  final String end;
  final int slotsPerDay;
  final int visitDuration;

  factory ScheduleDay.fromJson(Map<String, dynamic> j) => ScheduleDay(
        day: _s(j['day']),
        label: _s(j['label']),
        isAvailable: j['isAvailable'] == true,
        start: _s(j['start']),
        end: _s(j['end']),
        slotsPerDay: _i(j['slotsPerDay']),
        visitDuration: _i(j['visitDuration']),
      );
}

/// One clinic's weekly schedule (the `clinics` arrays of the slots response).
class DeskScheduleClinic {
  const DeskScheduleClinic({
    required this.clinicId,
    required this.clinicName,
    required this.visitDuration,
    required this.days,
  });

  final String clinicId;
  final String clinicName;
  final int visitDuration;
  final List<ScheduleDay> days;

  factory DeskScheduleClinic.fromJson(Map<String, dynamic> j) => DeskScheduleClinic(
        clinicId: _s(j['clinicId']),
        clinicName: _s(j['clinicName']).isEmpty ? 'Clinic' : _s(j['clinicName']),
        visitDuration: _i(j['visitDuration']),
        days: [
          if (j['days'] is List)
            for (final d in j['days'] as List)
              if (d is Map) ScheduleDay.fromJson(Map<String, dynamic>.from(d)),
        ],
      );
}

/// The top-level `schedule` object of the slots response (primary clinic
/// plus every clinic's week).
class SlotSchedule {
  const SlotSchedule({
    required this.clinicId,
    required this.clinicName,
    required this.visitDuration,
    required this.days,
    required this.clinics,
  });

  final String clinicId;
  final String clinicName;
  final int visitDuration;
  final List<ScheduleDay> days;
  final List<DeskScheduleClinic> clinics;

  factory SlotSchedule.fromJson(Map<String, dynamic> j) => SlotSchedule(
        clinicId: _s(j['clinicId']),
        clinicName: _s(j['clinicName']),
        visitDuration: _i(j['visitDuration']),
        days: [
          if (j['days'] is List)
            for (final d in j['days'] as List)
              if (d is Map) ScheduleDay.fromJson(Map<String, dynamic>.from(d)),
        ],
        clinics: [
          if (j['clinics'] is List)
            for (final c in j['clinics'] as List)
              if (c is Map) DeskScheduleClinic.fromJson(Map<String, dynamic>.from(c)),
        ],
      );
}

/// A patient row of the slot-desk booking picker
/// (GET /clinic/assistant/patient-history).
class DeskPatient {
  const DeskPatient({required this.id, required this.name, required this.phone});

  final String id;
  final String name;
  final String phone;

  factory DeskPatient.fromJson(Map<String, dynamic> j) => DeskPatient(
        id: _s(j['patientId'] ?? j['_id'] ?? j['id']),
        name: _s(j['patientName'] ?? j['name']).isEmpty ? 'Patient' : _s(j['patientName'] ?? j['name']),
        phone: _s(j['patientPhone'] ?? j['phone']),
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

  // ------------------------------------------------------------- my tasks

  /// GET /clinic/assistant/tasks — the work the doctor delegated to this
  /// assistant, with the header counters.
  Future<(List<DoctorTask>, TaskCounts)> fetchMyTasks() async {
    final res = await _api.get('/clinic/assistant/tasks');
    final data = res['data'] is Map ? Map<String, dynamic>.from(res['data'] as Map) : <String, dynamic>{};
    return (
      _list(data['tasks']).map(DoctorTask.fromJson).toList(),
      TaskCounts.fromJson(data['counts']),
    );
  }

  /// PUT /clinic/assistant/tasks/:id/status — open → in_progress → done.
  Future<void> updateMyTaskStatus(String id, String status) =>
      _api.put('/clinic/assistant/tasks/$id/status', body: {'status': status});

  // ----------------------------------------------------------- slot desk

  /// GET /clinic/assistant/slots with the weekly schedule — everything the
  /// Fixed Slot Desk renders (days, clinic chips, schedule template).
  Future<(List<DeskDay>, List<DeskScheduleClinic>, SlotSchedule?)> fetchSlotDesk({String? clinicId}) async {
    final res = await _api.get('/clinic/assistant/slots',
        query: clinicId == null || clinicId.isEmpty ? null : {'clinicId': clinicId});
    final clinics = [
      for (final c in _list(res['clinics'])) DeskScheduleClinic.fromJson(c),
    ];
    final schedule =
        res['schedule'] is Map ? SlotSchedule.fromJson(Map<String, dynamic>.from(res['schedule'] as Map)) : null;
    return (_list(res['data']).map(DeskDay.fromJson).toList(), clinics, schedule);
  }

  /// GET /clinic/assistant/patient-history — patients the desk can book.
  Future<List<DeskPatient>> fetchPatientHistory() async {
    final res = await _api.get('/clinic/assistant/patient-history');
    return _list(res['data']).map(DeskPatient.fromJson).toList();
  }

  /// POST /clinic/assistant/appointments/book-slot — books one fixed slot for
  /// an existing patient. Returns the server's message.
  Future<String> bookSlot({
    required String patientId,
    required String date,
    required String time,
    String? clinicId,
  }) async {
    final res = await _api.post('/clinic/assistant/appointments/book-slot', body: {
      'patientId': patientId,
      'date': date,
      'time': time,
      if (clinicId != null && clinicId.isNotEmpty) 'clinicId': clinicId,
    });
    return (res['message'] ?? 'Slot booked.').toString();
  }

  // ------------------------------------------------- change password (OTP)

  /// POST /clinic/assistant/change-password/send-otp — emails the 6-digit
  /// code. Returns the server's message.
  Future<String> sendChangePasswordOtp({required String currentPassword}) async {
    final res =
        await _api.post('/clinic/assistant/change-password/send-otp', body: {'currentPassword': currentPassword});
    return (res['message'] ?? '').toString();
  }

  /// PUT /clinic/assistant/change-password — verifies the emailed code.
  Future<String> changePassword({
    required String currentPassword,
    required String newPassword,
    required String otp,
  }) async {
    final res = await _api.put('/clinic/assistant/change-password', body: {
      'currentPassword': currentPassword,
      'newPassword': newPassword,
      'otp': otp,
    });
    return (res['message'] ?? 'Password updated successfully').toString();
  }
}
