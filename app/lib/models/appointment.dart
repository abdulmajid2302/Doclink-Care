class AppointmentItem {
  AppointmentItem({
    required this.id,
    required this.status,
    required this.doctorName,
    required this.patientName,
    this.specialization,
    this.preferredDate,
    this.preferredTime,
    this.consultationFee,
    this.doctorId,
  });

  final String id;
  final String status;
  final String doctorName;
  final String patientName;
  final String? specialization;
  final String? preferredDate;
  final String? preferredTime;
  final num? consultationFee;
  final String? doctorId;

  String get displayDate {
    final raw = preferredDate;
    if (raw == null || raw.isEmpty) return '—';
    final parsed = DateTime.tryParse(raw);
    if (parsed == null) return raw;
    return '${parsed.year}-${parsed.month.toString().padLeft(2, '0')}-${parsed.day.toString().padLeft(2, '0')}';
  }

  factory AppointmentItem.fromJson(Map<String, dynamic> json) {
    final doctor = json['doctorId'];
    String doctorName = json['doctorName']?.toString() ?? 'Doctor';
    String? doctorId;
    String? specialization = json['specialization']?.toString();

    if (doctor is Map) {
      doctorName = doctor['name']?.toString() ?? doctorName;
      doctorId = (doctor['_id'] ?? doctor['id'])?.toString();
      specialization ??= doctor['specialization']?.toString();
    } else if (doctor != null) {
      doctorId = doctor.toString();
    }

    final patient = json['patientId'];
    String patientName = json['patientName']?.toString() ?? 'Patient';
    if (patient is Map) {
      patientName = patient['name']?.toString() ?? patientName;
    }

    return AppointmentItem(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      status: json['status']?.toString() ?? 'pending',
      doctorName: doctorName,
      patientName: patientName,
      specialization: specialization,
      preferredDate: json['preferredDate']?.toString() ?? json['appointmentDate']?.toString(),
      preferredTime: json['preferredTime']?.toString() ?? json['appointmentTime']?.toString(),
      consultationFee: json['consultationFee'] as num?,
      doctorId: doctorId,
    );
  }
}
