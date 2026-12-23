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

// ------------------------------------------------------------------ tasks

/// One item from Smart Task Delegation (GET /doctor/tasks).
class DoctorTask {
  const DoctorTask({
    required this.id,
    required this.title,
    required this.description,
    required this.assignedTo,
    required this.assignedToName,
    required this.priority,
    required this.dueDate,
    required this.status,
    required this.completedAt,
    required this.createdAt,
  });

  final String id;
  final String title;
  final String description;
  final String assignedTo;
  final String assignedToName;
  final String priority;
  final DateTime? dueDate;
  final String status;
  final DateTime? completedAt;
  final DateTime? createdAt;

  bool get isDelegated => assignedTo.isNotEmpty;

  /// A non-done task whose due day has passed (the web's `isOverdue`).
  bool get isOverdue {
    if (dueDate == null || status == 'done') return false;
    final end = DateTime(dueDate!.year, dueDate!.month, dueDate!.day, 23, 59, 59, 999);
    return end.isBefore(DateTime.now());
  }

  factory DoctorTask.fromJson(Map<String, dynamic> j) => DoctorTask(
        id: _s(j['_id'] ?? j['id']),
        title: _s(j['title']),
        description: _s(j['description']),
        assignedTo: _s(j['assignedTo']),
        assignedToName: _s(j['assignedToName']),
        priority: _s(j['priority']).isEmpty ? 'normal' : _s(j['priority']),
        dueDate: _d(j['dueDate']),
        status: _s(j['status']).isEmpty ? 'open' : _s(j['status']),
        completedAt: _d(j['completedAt']),
        createdAt: _d(j['createdAt']),
      );
}

/// The header's Open / In progress / Done / Total counters.
class TaskCounts {
  const TaskCounts({
    required this.open,
    required this.inProgress,
    required this.done,
    required this.total,
  });

  final int open;
  final int inProgress;
  final int done;
  final int total;

  factory TaskCounts.fromJson(Object? raw) {
    final j = _m(raw);
    return TaskCounts(
      open: _i(j['open']),
      inProgress: _i(j['in_progress']),
      done: _i(j['done']),
      total: _i(j['total']),
    );
  }
}

// ------------------------------------------------------------------ inbox

/// One prioritized row of the Intelligent Inbox (GET /doctor/inbox).
class InboxItem {
  const InboxItem({
    required this.id,
    required this.kind,
    required this.refId,
    required this.title,
    required this.detail,
    required this.mask,
    required this.at,
    required this.urgent,
    required this.unread,
    required this.route,
    required this.action,
  });

  final String id;

  /// `chat`, `question`, `appointment` or `access`.
  final String kind;
  final String refId;
  final String title;
  final String detail;
  final PatientMask? mask;
  final DateTime? at;
  final bool urgent;
  final int unread;
  final String route;
  final String action;

  factory InboxItem.fromJson(Map<String, dynamic> j) => InboxItem(
        id: _s(j['id']),
        kind: _s(j['kind']),
        refId: _s(j['refId']),
        title: _s(j['title']),
        detail: _s(j['detail']),
        mask: j['mask'] is Map ? PatientMask.fromJson(j['mask']) : null,
        at: _d(j['at']),
        urgent: j['urgent'] == true,
        unread: _i(j['unread']),
        route: _s(j['route']),
        action: _s(j['action']),
      );
}

/// The header + chip counters of the inbox.
class InboxCounts {
  const InboxCounts({
    required this.chats,
    required this.questions,
    required this.appointments,
    required this.access,
    required this.total,
  });

  final int chats;
  final int questions;
  final int appointments;
  final int access;
  final int total;

  factory InboxCounts.fromJson(Object? raw) {
    final j = _m(raw);
    return InboxCounts(
      chats: _i(j['chats']),
      questions: _i(j['questions']),
      appointments: _i(j['appointments']),
      access: _i(j['access']),
      total: _i(j['total']),
    );
  }
}

/// A record-access request the doctor sent — the patient decides
/// (GET /doctor/access-requests).
class DoctorAccessRequest {
  const DoctorAccessRequest({
    required this.id,
    required this.status,
    required this.scopes,
    required this.reason,
    required this.createdAt,
    required this.decidedAt,
    required this.patientName,
  });

  final String id;
  final String status;
  final List<String> scopes;
  final String reason;
  final DateTime? createdAt;
  final DateTime? decidedAt;
  final String patientName;

  /// The row's timestamp: when the patient decided, else when asked.
  DateTime? get shownAt => decidedAt ?? createdAt;

  bool get wantsAll => scopes.contains('all');

  factory DoctorAccessRequest.fromJson(Map<String, dynamic> j) => DoctorAccessRequest(
        id: _s(j['_id'] ?? j['id']),
        status: _s(j['status']),
        scopes: [
          if (j['scopes'] is List)
            for (final s in j['scopes'] as List) s.toString(),
        ],
        reason: _s(j['reason']),
        createdAt: _d(j['createdAt']),
        decidedAt: _d(j['decidedAt']),
        patientName: _s(j['patient'] is Map ? _m(j['patient'])['name'] : null),
      );
}

// ---------------------------------------------------------- clinical memory

/// One search hit from Clinical Memory (GET /doctor/case-search).
class CaseSearchResult {
  const CaseSearchResult({
    required this.kind,
    required this.refId,
    required this.title,
    required this.patientName,
    required this.date,
    required this.snippet,
    required this.matchedTerms,
    required this.status,
  });

  /// `encounter`, `chat` or `answer`.
  final String kind;
  final String refId;
  final String title;
  final String patientName;
  final DateTime? date;
  final String snippet;
  final List<String> matchedTerms;
  final String status;

  factory CaseSearchResult.fromJson(Map<String, dynamic> j) => CaseSearchResult(
        kind: _s(j['kind']),
        refId: _s(j['refId']),
        title: _s(j['title']),
        patientName: _s(j['patientName']),
        date: _d(j['date']),
        snippet: _s(j['snippet']),
        matchedTerms: [
          if (j['matchedTerms'] is List)
            for (final t in j['matchedTerms'] as List) t.toString(),
        ],
        status: _s(j['status']),
      );
}

/// The whole case-search payload: hits, the terms the backend extracted,
/// per-kind counters and whether it is a search or the recent list.
class CaseSearchResponse {
  const CaseSearchResponse({
    required this.results,
    required this.terms,
    required this.encounters,
    required this.chats,
    required this.answers,
    required this.mode,
  });

  final List<CaseSearchResult> results;
  final List<String> terms;
  final int encounters;
  final int chats;
  final int answers;
  final String mode;

  int get total => encounters + chats + answers;

  factory CaseSearchResponse.fromJson(Map<String, dynamic> data) {
    final counts = _m(data['counts']);
    return CaseSearchResponse(
      results: [
        if (data['results'] is List)
          for (final r in data['results'] as List)
            if (r is Map) CaseSearchResult.fromJson(Map<String, dynamic>.from(r)),
      ],
      terms: [
        if (data['terms'] is List)
          for (final t in data['terms'] as List) t.toString(),
      ],
      encounters: _i(counts['encounters']),
      chats: _i(counts['chats']),
      answers: _i(counts['answers']),
      mode: _s(data['mode']).isEmpty ? 'search' : _s(data['mode']),
    );
  }
}

// ---------------------------------------------------------------- emergency

/// A doctor as the Emergency Response Network shows them: name, specialty
/// and city only.
class EmergencyDoctor {
  const EmergencyDoctor({
    required this.id,
    required this.name,
    required this.specialization,
    required this.city,
    required this.clinicName,
  });

  final String id;
  final String name;
  final String specialization;
  final String city;
  final String clinicName;

  factory EmergencyDoctor.fromJson(Object? raw) {
    final j = _m(raw);
    return EmergencyDoctor(
      id: _s(j['id'] ?? j['_id']),
      name: _s(j['name']),
      specialization: _s(j['specialization']),
      city: _s(j['city']),
      clinicName: _s(j['clinicName']),
    );
  }
}

/// A specialist's bid on an emergency case.
class EmergencyBid {
  const EmergencyBid({
    required this.id,
    required this.doctor,
    required this.fee,
    required this.message,
    required this.status,
    required this.createdAt,
  });

  final String id;
  final EmergencyDoctor? doctor;
  final num fee;
  final String message;
  final String status;
  final DateTime? createdAt;

  /// `Rs 1500` without a stray `.0` for whole numbers.
  String get feeLabel => 'Rs ${fee == fee.roundToDouble() ? fee.toInt() : fee}';

  factory EmergencyBid.fromJson(Map<String, dynamic> j) => EmergencyBid(
        id: _s(j['id'] ?? j['_id']),
        doctor: j['doctor'] is Map ? EmergencyDoctor.fromJson(j['doctor']) : null,
        fee: j['fee'] is num ? j['fee'] as num : 0,
        message: _s(j['message']),
        status: _s(j['status']),
        createdAt: _d(j['createdAt']),
      );
}

/// An anonymized urgent case on the marketplace (GET /doctor/emergency/*).
class EmergencyCase {
  const EmergencyCase({
    required this.caseId,
    required this.postedBy,
    required this.patientMask,
    required this.complaint,
    required this.symptoms,
    required this.vitals,
    required this.priorHistory,
    required this.region,
    required this.urgency,
    required this.status,
    required this.acceptedSpecialist,
    required this.bidsCount,
    required this.bids,
    required this.callLog,
    required this.outcome,
    required this.canManage,
    required this.canDocument,
    required this.createdAt,
    required this.updatedAt,
  });

  final String caseId;
  final EmergencyDoctor? postedBy;
  final PatientMask patientMask;
  final String complaint;
  final String symptoms;
  final Map<String, String> vitals;
  final String priorHistory;
  final String region;
  final String urgency;
  final String status;
  final EmergencyDoctor? acceptedSpecialist;
  final int bidsCount;
  final List<EmergencyBid> bids;
  final Map<String, dynamic> callLog;
  final Map<String, dynamic> outcome;
  final bool canManage;
  final bool canDocument;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  /// Vitals with a value, labelled the way the web labels them
  /// (`bloodPressure` → `Blood Pressure`).
  List<MapEntry<String, String>> get filledVitals => [
        for (final e in vitals.entries)
          if (e.value.trim().isNotEmpty)
            MapEntry(
              e.key.replaceAllMapped(RegExp(r'([A-Z])'), (m) => ' ${m[1]}').trim(),
              e.value.trim(),
            ),
      ];

  int? get callMinutes {
    final sec = callLog['durationSec'];
    if (sec is! num || sec <= 0) return null;
    return (sec / 60).round();
  }

  factory EmergencyCase.fromJson(Map<String, dynamic> j) {
    final mask = _m(j['patientMask']);
    final vitals = <String, String>{};
    final rawVitals = _m(j['vitals']);
    for (final e in rawVitals.entries) {
      vitals[e.key] = e.value?.toString() ?? '';
    }
    return EmergencyCase(
      caseId: _s(j['caseId'] ?? j['_id'] ?? j['id']),
      postedBy: j['postedBy'] is Map ? EmergencyDoctor.fromJson(j['postedBy']) : null,
      patientMask: PatientMask(
        mask['age'] == null ? null : _i(mask['age']),
        _s(mask['gender']),
      ),
      complaint: _s(j['complaint']),
      symptoms: _s(j['symptoms']),
      vitals: vitals,
      priorHistory: _s(j['priorHistory']),
      region: _s(j['region']),
      urgency: _s(j['urgency']).isEmpty ? 'medium' : _s(j['urgency']),
      status: _s(j['status']),
      acceptedSpecialist:
          j['acceptedSpecialist'] is Map ? EmergencyDoctor.fromJson(j['acceptedSpecialist']) : null,
      bidsCount: _i(j['bidsCount']),
      bids: [
        if (j['bids'] is List)
          for (final b in j['bids'] as List)
            if (b is Map) EmergencyBid.fromJson(Map<String, dynamic>.from(b)),
      ],
      callLog: _m(j['callLog']),
      outcome: _m(j['outcome']),
      canManage: j['canManage'] == true,
      canDocument: j['canDocument'] == true,
      createdAt: _d(j['createdAt']),
      updatedAt: _d(j['updatedAt']),
    );
  }
}

/// One row of "My Bids": the bid and the case it was placed on.
class MyEmergencyBid {
  const MyEmergencyBid({required this.bid, required this.caseInfo});

  final EmergencyBid bid;
  final EmergencyCase? caseInfo;

  factory MyEmergencyBid.fromJson(Map<String, dynamic> j) => MyEmergencyBid(
        bid: EmergencyBid.fromJson(_m(j['bid'])),
        caseInfo: j['case'] is Map ? EmergencyCase.fromJson(Map<String, dynamic>.from(j['case'])) : null,
      );
}
