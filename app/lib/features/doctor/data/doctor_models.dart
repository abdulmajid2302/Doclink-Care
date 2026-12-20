// Doctor-portal data, exactly as the backend returns it. Nothing is invented:
// a missing field is empty or zero and the screens decide how to show it.

import '../../patient/models/appointment_model.dart';
import '../../../core/l10n/app_lang.dart';

String _s(Object? v) => v == null || v.toString() == 'null' ? '' : v.toString().trim();
int _i(Object? v) => v is num ? v.toInt() : num.tryParse(_s(v))?.toInt() ?? 0;
DateTime? _d(Object? v) => DateTime.tryParse(_s(v))?.toLocal();
Map<String, dynamic> _m(Object? v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

/// Age in whole years from a date of birth, or null.
int? ageFrom(DateTime? dob) {
  if (dob == null) return null;
  final now = DateTime.now();
  var age = now.year - dob.year;
  if (now.month < dob.month || (now.month == dob.month && now.day < dob.day)) age--;
  return age < 0 || age > 130 ? null : age;
}

/// The patient attached to an appointment (populated `patientId`).
class AppointmentPatient {
  const AppointmentPatient({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.gender,
    required this.dateOfBirth,
    required this.bloodGroup,
  });

  final String id;
  final String name;
  final String email;
  final String phone;
  final String gender;
  final DateTime? dateOfBirth;
  final String bloodGroup;

  int? get age => ageFrom(dateOfBirth);

  static AppointmentPatient? fromJson(Object? raw) {
    if (raw is! Map) return null;
    return AppointmentPatient(
      id: _s(raw['_id'] ?? raw['id']),
      name: _s(raw['name']),
      email: _s(raw['email']),
      phone: _s(raw['phone']),
      gender: _s(raw['gender']),
      dateOfBirth: _d(raw['dateOfBirth']),
      bloodGroup: _s(raw['bloodGroup']),
    );
  }
}

/// An appointment on the doctor's desk.
class DoctorAppointment {
  const DoctorAppointment({required this.appointment, required this.patient, required this.patientEmail});

  final AppointmentModel appointment;
  final AppointmentPatient? patient;
  final String patientEmail;

  String get id => appointment.id;
  String get status => appointment.status;
  String get patientName {
    final n = appointment.patientName.isNotEmpty ? appointment.patientName : (patient?.name ?? '');
    return n.isEmpty ? 'Patient' : n;
  }

  String get patientPhone => appointment.patientPhone.isNotEmpty ? appointment.patientPhone : (patient?.phone ?? '');

  /// True when the appointment is for today (local calendar day).
  bool get isToday {
    final d = DateTime.tryParse(appointment.date);
    if (d == null) return false;
    final now = DateTime.now();
    return d.year == now.year && d.month == now.month && d.day == now.day;
  }

  factory DoctorAppointment.fromJson(Map<String, dynamic> j) {
    final patientRaw = j['patientId'];
    final flat = Map<String, dynamic>.from(j);
    if (patientRaw is Map) flat['patientId'] = _s(patientRaw['_id']);
    return DoctorAppointment(
      appointment: AppointmentModel.fromJson(flat),
      patient: AppointmentPatient.fromJson(patientRaw),
      patientEmail: _s(j['patientEmail']),
    );
  }
}

class MonthlyPoint {
  const MonthlyPoint(this.month, this.visits, this.revenue);
  final String month;
  final int visits;
  final int revenue;
}

class DoctorStats {
  const DoctorStats({
    required this.total,
    required this.pending,
    required this.confirmed,
    required this.completed,
    required this.patients,
    required this.earnings,
    required this.monthly,
    required this.popularSlots,
  });

  final int total;
  final int pending;
  final int confirmed;
  final int completed;
  final int patients;
  final int earnings;
  final List<MonthlyPoint> monthly;
  final List<(String, int)> popularSlots;

  factory DoctorStats.fromJson(Map<String, dynamic> data) {
    final s = _m(data['stats']);
    return DoctorStats(
      total: _i(s['totalAppointments']),
      pending: _i(s['pendingAppointments']),
      confirmed: _i(s['confirmedAppointments']),
      completed: _i(s['completedAppointments']),
      patients: _i(s['totalPatients']),
      earnings: _i(s['totalEarnings']),
      monthly: [
        if (s['monthlyAnalytics'] is List)
          for (final m in s['monthlyAnalytics'] as List)
            if (m is Map) MonthlyPoint(_s(m['month']), _i(m['visits']), _i(m['revenue'])),
      ],
      popularSlots: [
        if (s['popularSlots'] is List)
          for (final p in s['popularSlots'] as List)
            if (p is Map && _s(p['slot']).isNotEmpty && _s(p['slot']) != 'TBD') (_s(p['slot']), _i(p['count'])),
      ],
    );
  }
}

/// A patient the doctor has seen (or registered at the clinic).
class DoctorPatient {
  const DoctorPatient({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.gender,
    required this.dateOfBirth,
    required this.bloodGroup,
    required this.lastVisit,
    required this.totalVisits,
    required this.visits,
    this.heightCm,
    this.weightKg,
    this.medicalConditions = const [],
    this.allergies = const [],
    this.currentMedicines = const [],
    this.basicsCompleted = false,
  });

  final String id;
  final String name;
  final String email;
  final String phone;
  final String gender;
  final DateTime? dateOfBirth;
  final String bloodGroup;
  final DateTime? lastVisit;
  final int totalVisits;

  /// Completed visits, newest first.
  final List<DoctorAppointment> visits;

  // Health Passport facts the patient saved in their questionnaire — the
  // web's "Health Passport" block on the patient detail sheet.
  final double? heightCm;
  final double? weightKg;
  final List<String> medicalConditions;
  final List<String> allergies;
  final List<String> currentMedicines;
  final bool basicsCompleted;

  int? get age => ageFrom(dateOfBirth);

  factory DoctorPatient.fromJson(Map<String, dynamic> j) {
    final visits = [
      if (j['appointments'] is List)
        for (final a in j['appointments'] as List)
          if (a is Map) DoctorAppointment.fromJson(Map<String, dynamic>.from(a)),
    ]..sort((a, b) => b.appointment.date.compareTo(a.appointment.date));
    List<String> strings(Object? v) => v is List
        ? v.map((e) => e.toString()).where((s) => s.isNotEmpty).toList()
        : <String>[];
    double? numOrNull(Object? v) =>
        v is num ? v.toDouble() : double.tryParse(v?.toString() ?? '');
    return DoctorPatient(
      id: _s(j['patientId']),
      name: _s(j['patientName']).isEmpty ? 'Patient' : _s(j['patientName']),
      email: _s(j['patientEmail']),
      phone: _s(j['patientPhone']),
      gender: _s(j['gender']),
      dateOfBirth: _d(j['dateOfBirth']),
      bloodGroup: _s(j['bloodGroup']),
      lastVisit: _d(j['lastVisit']),
      totalVisits: _i(j['totalVisits']),
      visits: visits,
      heightCm: numOrNull(j['heightCm']),
      weightKg: numOrNull(j['weightKg']),
      medicalConditions: strings(j['medicalConditions']),
      allergies: strings(j['allergies']),
      currentMedicines: strings(j['currentMedicines']),
      basicsCompleted: j['basicsCompleted'] == true,
    );
  }
}

class DoctorReview {
  const DoctorReview({
    required this.id,
    required this.patientName,
    required this.rating,
    required this.comment,
    required this.createdAt,
  });

  final String id;
  final String patientName;
  final int rating;
  final String comment;
  final DateTime? createdAt;

  factory DoctorReview.fromJson(Map<String, dynamic> j) {
    final p = j['patientId'];
    final name = p is Map ? _s(p['name']) : _s(j['patientName']);
    return DoctorReview(
      id: _s(j['_id']),
      patientName: name.isEmpty ? 'Patient' : name,
      rating: _i(j['rating']).clamp(0, 5),
      comment: _s(j['comment'] ?? j['review']),
      createdAt: _d(j['createdAt']),
    );
  }
}

/// Doctors see only a patient's age and gender in chats and on the board.
class PatientMask {
  const PatientMask(this.age, this.gender);
  final int? age;
  final String gender;

  String get label {
    final g = switch (gender) { 'male' => 'Male', 'female' => 'Female', _ => '' };
    final a = age == null ? '' : '{n} yrs'.trf({'n': age});
    final parts = [a, g].where((p) => p.isNotEmpty);
    return parts.isEmpty ? 'Anonymous patient' : parts.join(' · ');
  }

  factory PatientMask.fromJson(Object? raw) {
    final m = _m(raw);
    final age = m['age'] == null ? null : _i(m['age']);
    return PatientMask(age, _s(m['gender']));
  }
}

class DoctorThreadSummary {
  const DoctorThreadSummary({
    required this.threadId,
    required this.mask,
    required this.status,
    required this.urgent,
    required this.unreadCount,
    required this.lastMessagePreview,
    required this.lastMessageAt,
  });

  final String threadId;
  final PatientMask mask;
  final String status;
  final bool urgent;
  final int unreadCount;
  final String lastMessagePreview;
  final DateTime? lastMessageAt;

  bool get isClosed => status == 'closed';

  factory DoctorThreadSummary.fromJson(Map<String, dynamic> j) => DoctorThreadSummary(
        threadId: _s(j['threadId']),
        mask: PatientMask.fromJson(j['patientMask']),
        status: _s(j['status']),
        urgent: j['urgent'] == true,
        unreadCount: _i(j['unreadCount']),
        lastMessagePreview: _s(j['lastMessagePreview']),
        lastMessageAt: _d(j['lastMessageAt']),
      );
}

class BoardQuestion {
  const BoardQuestion({
    required this.questionId,
    required this.mask,
    required this.lastDisease,
    required this.title,
    required this.body,
    required this.category,
    required this.isUrgent,
    required this.status,
    required this.answerCount,
    required this.createdAt,
  });

  final String questionId;
  final PatientMask mask;
  final String lastDisease;
  final String title;
  final String body;
  final String category;
  final bool isUrgent;
  final String status;
  final int answerCount;
  final DateTime? createdAt;

  bool get isOpen => status == 'open';

  factory BoardQuestion.fromJson(Map<String, dynamic> j) => BoardQuestion(
        questionId: _s(j['questionId']),
        mask: PatientMask.fromJson(j['patientMask']),
        lastDisease: _s(j['lastDisease']),
        title: _s(j['title']),
        body: _s(j['body']),
        category: _s(j['category']),
        isUrgent: j['isUrgent'] == true,
        status: _s(j['status']),
        answerCount: _i(j['answerCount']),
        createdAt: _d(j['createdAt']),
      );
}

/// One of the doctor's answers on the board, with its question.
class MyBoardAnswer {
  const MyBoardAnswer({
    required this.answerId,
    required this.body,
    required this.isHelpful,
    required this.createdAt,
    required this.question,
  });

  final String answerId;
  final String body;
  final bool isHelpful;
  final DateTime? createdAt;
  final BoardQuestion? question;

  factory MyBoardAnswer.fromJson(Map<String, dynamic> j) => MyBoardAnswer(
        answerId: _s(j['answerId']),
        body: _s(j['body']),
        isHelpful: j['isHelpful'] == true,
        createdAt: _d(j['createdAt']),
        question: j['question'] is Map ? BoardQuestion.fromJson(_m(j['question'])) : null,
      );
}

class ClinicAssistant {
  const ClinicAssistant({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.isActive,
    required this.createdAt,
  });

  final String id;
  final String name;
  final String email;
  final String phone;
  final bool isActive;
  final DateTime? createdAt;

  factory ClinicAssistant.fromJson(Map<String, dynamic> j) => ClinicAssistant(
        id: _s(j['_id'] ?? j['id']),
        name: _s(j['name']).isEmpty ? 'Assistant' : _s(j['name']),
        email: _s(j['email']),
        phone: _s(j['phone']),
        isActive: j['isActive'] != false,
        createdAt: _d(j['createdAt']),
      );
}

/// The signed-in doctor's own profile (the bits the portal shows).
class DoctorSelf {
  const DoctorSelf({
    required this.id,
    required this.name,
    required this.specialization,
    required this.profileImage,
    required this.emergencyAvailableNow,
    required this.raw,
  });

  final String id;
  final String name;
  final String specialization;
  final String profileImage;
  final bool emergencyAvailableNow;
  final Map<String, dynamic> raw;

  String get displayName {
    final base = name.replaceFirst(RegExp(r'^(dr\.?\s*|doctor\s+)+', caseSensitive: false), '').trim();
    return base.isEmpty ? 'Doctor' : 'Dr. $base';
  }

  factory DoctorSelf.fromJson(Map<String, dynamic> j) => DoctorSelf(
        id: _s(j['_id'] ?? j['id']),
        name: _s(j['name']),
        specialization: _s(j['specialization']),
        profileImage: _s(j['profileImage']),
        emergencyAvailableNow: j['emergencyAvailableNow'] == true,
        raw: j,
      );
}
