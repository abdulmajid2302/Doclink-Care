class AppointmentModel {
  final String id;
  final String doctorId;
  final String doctorName;
  final String doctorSpecialty;
  final String clinicName;
  final String clinicAddress;
  final String city;
  final String date;
  final String timeSlot;
  final String consultationType; // 'In-Person', 'Video Teleconsult', 'Emergency'
  final String patientName;
  final String patientPhone;
  final String problem;
  final int fee;
  final String status; // 'Confirmed', 'Pending', 'Completed', 'Cancelled'
  final DateTime createdAt;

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
  });

  factory AppointmentModel.fromJson(Map<String, dynamic> json) {
    return AppointmentModel(
      id: json['id'] ?? json['_id'] ?? '',
      doctorId: json['doctorId'] ?? '',
      doctorName: json['doctorName'] ?? 'Doctor',
      doctorSpecialty: json['doctorSpecialty'] ?? 'Specialist',
      clinicName: json['clinicName'] ?? 'Clinic',
      clinicAddress: json['clinicAddress'] ?? '',
      city: json['city'] ?? 'Karachi',
      date: json['date'] ?? '',
      timeSlot: json['timeSlot'] ?? '',
      consultationType: json['consultationType'] ?? 'In-Person',
      patientName: json['patientName'] ?? 'Patient',
      patientPhone: json['patientPhone'] ?? '',
      problem: json['problem'] ?? '',
      fee: json['fee'] is int ? json['fee'] : int.tryParse(json['fee']?.toString() ?? '2000') ?? 2000,
      status: json['status'] ?? 'Confirmed',
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt']) ?? DateTime.now()
          : DateTime.now(),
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
    };
  }

  AppointmentModel copyWith({
    String? status,
  }) {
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
    );
  }

  static List<AppointmentModel> get sampleAppointments => [
        AppointmentModel(
          id: 'apt-101',
          doctorId: 'doc-1',
          doctorName: 'Sarah Khan',
          doctorSpecialty: 'Cardiologist',
          clinicName: 'Aga Khan University Hospital',
          clinicAddress: 'Stadium Road, Karachi',
          city: 'Karachi',
          date: 'Tomorrow, Oct 17',
          timeSlot: '10:30 AM',
          consultationType: 'In-Person',
          patientName: 'Guest User',
          patientPhone: '+92 300 1234567',
          problem: 'Routine blood pressure and ECG follow-up',
          fee: 2500,
          status: 'Confirmed',
          createdAt: DateTime.now().subtract(const Duration(hours: 12)),
        ),
        AppointmentModel(
          id: 'apt-102',
          doctorId: 'doc-2',
          doctorName: 'Ahmad Raza',
          doctorSpecialty: 'Dermatologist',
          clinicName: 'Skin & Laser Aesthetic Center',
          clinicAddress: 'Gulberg III, Lahore',
          city: 'Lahore',
          date: 'Oct 21, 2026',
          timeSlot: '04:00 PM',
          consultationType: 'Video Teleconsult',
          patientName: 'Guest User',
          patientPhone: '+92 300 1234567',
          problem: 'Seasonal skin allergy consultation',
          fee: 2000,
          status: 'Pending',
          createdAt: DateTime.now().subtract(const Duration(days: 1)),
        ),
      ];
}
