import '../../../core/l10n/app_lang.dart';
/// A patient appointment exactly as the backend reports it.
///
/// Nothing is invented: a field the backend did not send is empty (or zero),
/// and the screens decide how to present a missing value.
class AppointmentModel {
  final String id;
  final String doctorId;
  final String doctorName;
  final String doctorSpecialty;
  final String clinicName;
  final String clinicAddress;
  final String city;

  /// `YYYY-MM-DD`, or empty when the doctor has not set a date yet.
  final String date;

  /// The time as the backend stores it (`10:30 AM` or `14:00`), or empty.
  final String timeSlot;
  final String consultationType;
  final String patientName;
  final String patientPhone;
  final String problem;
  final int fee;

  /// Capitalised backend status: `Pending`, `Confirmed`, `Completed`, `Cancelled`.
  final String status;
  final DateTime createdAt;

  /// `patient`, `clinic_assistant` or `doctor`.
  final String bookedVia;
  final bool isUrgent;

  /// Whether the patient already reviewed this completed appointment.
  final bool isReviewed;

  /// The doctor's prescription (`symptoms`, `diagnosis`, `medicines`,
  /// `additionalNotes`), present once the doctor has written one.
  final Map<String, dynamic>? prescription;

  const AppointmentModel({
    required this.id,
    required this.doctorId,
    required this.doctorName,
    required this.doctorSpecialty,
    required this.clinicName,
    required this.clinicAddress,
    required this.city,
    required this.date,
    required this.timeSlot,
    required this.consultationType,
    required this.patientName,
    required this.patientPhone,
    required this.problem,
    required this.fee,
    required this.status,
    required this.createdAt,
    this.bookedVia = 'patient',
    this.isUrgent = false,
    this.isReviewed = false,
    this.prescription,
  });

  bool get isPending => status == 'Pending';
  bool get isConfirmed => status == 'Confirmed';
  bool get isCompleted => status == 'Completed';
  bool get isCancelled => status == 'Cancelled';
  bool get bookedAtClinic => bookedVia == 'clinic_assistant';

  /// True when the doctor wrote something in the prescription.
  bool get hasPrescription {
    final p = prescription;
    if (p == null) return false;
    bool filled(Object? v) => v != null && v.toString().trim().isNotEmpty;
    final meds = p['medicines'];
    return filled(p['symptoms']) ||
        filled(p['diagnosis']) ||
        filled(p['additionalNotes']) ||
        (meds is List && meds.isNotEmpty);
  }

  /// The date as the web shows it (`en-GB`: "15 Jan 2030"), or empty.
  String get displayDate {
    final dt = DateTime.tryParse(date);
    if (dt == null) return date;
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${dt.day} ${months[dt.month - 1].tr} ${dt.year}';
  }

  /// The time in 12-hour form, like the web's `formatDisplayTime`.
  String get displayTime {
    final time = timeSlot.trim();
    if (time.isEmpty) return '';
    if (RegExp('am|pm', caseSensitive: false).hasMatch(time)) return time;
    final parts = time.split(':');
    if (parts.length < 2) return time;
    final hour = int.tryParse(parts[0]);
    if (hour == null) return time;
    final suffix = hour >= 12 ? 'PM' : 'AM';
    final h12 = hour % 12 == 0 ? 12 : hour % 12;
    return '$h12:${parts[1]} $suffix';
  }

  static String _text(Object? value) => value?.toString().trim() ?? '';

  static String _dateOnly(Object? value) {
    final raw = _text(value);
    if (raw.isEmpty) return '';
    final dt = DateTime.tryParse(raw);
    if (dt == null) return raw;
    // The backend stores the chosen day as UTC midnight, so the UTC calendar
    // day is the day the patient picked. (In Pakistan this is also what the
    // web shows; converting to local time would shift it west of UTC.)
    final day = dt.isUtc ? dt : dt.toUtc();
    return '${day.year}-${day.month.toString().padLeft(2, '0')}-${day.day.toString().padLeft(2, '0')}';
  }

  factory AppointmentModel.fromJson(Map<String, dynamic> json) {
    // `doctorId` is either an id or a populated doctor object.
    final doctor = json['doctorId'];
    final doctorMap =
        doctor is Map ? Map<String, dynamic>.from(doctor) : const <String, dynamic>{};
    final doctorId = doctor is Map
        ? _text(doctorMap['_id'] ?? doctorMap['id'])
        : _text(doctor);

    String first(List<Object?> candidates) {
      for (final c in candidates) {
        final s = _text(c);
        if (s.isNotEmpty) return s;
      }
      return '';
    }

    final rawStatus = _text(json['status']).toLowerCase();
    final status = rawStatus.isEmpty
        ? 'Pending' // the backend's default status
        : rawStatus[0].toUpperCase() + rawStatus.substring(1);

    final prescription = json['prescription'];

    return AppointmentModel(
      id: first([json['_id'], json['id']]),
      doctorId: doctorId,
      doctorName: first([json['doctorName'], doctorMap['name']]),
      doctorSpecialty: first([
        json['specialization'],
        json['doctorSpecialty'],
        doctorMap['specialization'],
        doctorMap['specialty'],
      ]),
      clinicName: first([json['clinicName'], doctorMap['clinicName']]),
      clinicAddress: first([json['clinicAddress'], doctorMap['address']]),
      city: first([json['city'], doctorMap['city']]),
      // The doctor's confirmed date wins over the patient's preferred one.
      date: first([
        _dateOnly(json['appointmentDate']),
        _dateOnly(json['preferredDate']),
        _dateOnly(json['date']),
      ]),
      timeSlot: first([json['appointmentTime'], json['preferredTime'], json['timeSlot']]),
      consultationType: first([json['consultationType']]),
      patientName: first([json['patientName']]),
      patientPhone: first([json['patientPhone']]),
      problem: first([json['notes'], json['problem']]),
      fee: num.tryParse(_text(json['consultationFee'] ?? json['fee']))?.toInt() ?? 0,
      status: status,
      createdAt: DateTime.tryParse(_text(json['createdAt'])) ?? DateTime.now(),
      bookedVia: first([json['bookedVia']]).isEmpty ? 'patient' : _text(json['bookedVia']),
      isUrgent: json['isUrgent'] == true,
      isReviewed: json['isReviewed'] == true,
      prescription: prescription is Map ? Map<String, dynamic>.from(prescription) : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'doctorId': doctorId,
      'doctorName': doctorName,
      'doctorSpecialty': doctorSpecialty,
      'clinicName': clinicName,
      'clinicAddress': clinicAddress,
      'city': city,
      'date': date,
      'timeSlot': timeSlot,
      'consultationType': consultationType,
      'patientName': patientName,
      'patientPhone': patientPhone,
      'problem': problem,
      'fee': fee,
      'status': status,
      'createdAt': createdAt.toIso8601String(),
      'bookedVia': bookedVia,
      'isUrgent': isUrgent,
      'isReviewed': isReviewed,
      'prescription': prescription,
    };
  }

  AppointmentModel copyWith({String? status}) {
    return AppointmentModel(
      id: id,
      doctorId: doctorId,
      doctorName: doctorName,
      doctorSpecialty: doctorSpecialty,
      clinicName: clinicName,
      clinicAddress: clinicAddress,
      city: city,
      date: date,
      timeSlot: timeSlot,
      consultationType: consultationType,
      patientName: patientName,
      patientPhone: patientPhone,
      problem: problem,
      fee: fee,
      status: status ?? this.status,
      createdAt: createdAt,
      bookedVia: bookedVia,
      isUrgent: isUrgent,
      isReviewed: isReviewed,
      prescription: prescription,
    );
  }
}
