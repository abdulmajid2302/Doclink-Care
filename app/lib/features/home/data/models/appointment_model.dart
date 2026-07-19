/// Appointment data returned by the home dashboard API.
class AppointmentModel {
  /// Creates an [AppointmentModel].
  const AppointmentModel({
    required this.id,
    required this.doctorName,
    required this.specialization,
    required this.status,
    this.doctorImage,
    this.appointmentDate,
    this.appointmentTime,
    this.clinicName,
    this.createdAt,
  });

  /// Appointment identifier.
  final String id;

  /// Doctor display name.
  final String doctorName;

  /// Doctor specialization.
  final String specialization;

  /// Appointment status such as `confirmed` or `pending`.
  final String status;

  /// Optional doctor profile image URL.
  final String? doctorImage;

  /// Scheduled appointment date.
  final DateTime? appointmentDate;

  /// Scheduled appointment time label.
  final String? appointmentTime;

  /// Clinic name for the visit.
  final String? clinicName;

  /// Creation timestamp used for activity feeds.
  final DateTime? createdAt;

  /// Whether the appointment is upcoming and active.
  bool get isUpcoming {
    if (status == 'cancelled' || status == 'completed') {
      return false;
    }
    if (appointmentDate == null) {
      return status == 'pending' || status == 'confirmed';
    }
    return !appointmentDate!.isBefore(
      DateTime.now().subtract(const Duration(days: 1)),
    );
  }

  /// Builds an [AppointmentModel] from API JSON.
  factory AppointmentModel.fromJson(Map<String, dynamic> json) {
    final doctor = json['doctorId'];
    final doctorMap = doctor is Map<String, dynamic> ? doctor : null;

    return AppointmentModel(
      id: json['_id']?.toString() ?? json['id']?.toString() ?? '',
      doctorName: json['doctorName']?.toString() ??
          doctorMap?['name']?.toString() ??
          '',
      specialization: json['specialization']?.toString() ??
          doctorMap?['specialization']?.toString() ??
          '',
      status: json['status']?.toString() ?? 'pending',
      doctorImage: doctorMap?['profileImage']?.toString(),
      appointmentDate: _parseDate(json['appointmentDate']) ??
          _parseDate(json['preferredDate']),
      appointmentTime: json['appointmentTime']?.toString() ??
          json['preferredTime']?.toString(),
      clinicName: json['clinicName']?.toString(),
      createdAt: _parseDate(json['createdAt']) ?? _parseDate(json['updatedAt']),
    );
  }

  static DateTime? _parseDate(dynamic value) {
    if (value == null) {
      return null;
    }
    if (value is DateTime) {
      return value;
    }
    return DateTime.tryParse(value.toString());
  }
}
