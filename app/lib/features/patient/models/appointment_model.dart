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
    String docId = '';
    String docName = 'Doctor';
    String docSpecialty = 'Specialist';
    String docClinic = 'DocLink Clinic';
    String docAddress = '';
    String docCity = 'Karachi';

    if (json['doctorId'] is Map) {
      final docMap = json['doctorId'] as Map;
      docId = docMap['_id']?.toString() ?? docMap['id']?.toString() ?? '';
      if (docMap['name'] != null) docName = docMap['name'].toString();
      if (docMap['specialization'] != null) docSpecialty = docMap['specialization'].toString();
      if (docMap['clinicName'] != null) docClinic = docMap['clinicName'].toString();
      if (docMap['city'] != null) docCity = docMap['city'].toString();
      if (docMap['hospital'] != null && docClinic == 'DocLink Clinic') docClinic = docMap['hospital'].toString();
    } else {
      docId = json['doctorId']?.toString() ?? '';
    }

    if (json['doctorName'] != null && json['doctorName'].toString().isNotEmpty) {
      docName = json['doctorName'].toString();
    }
    if (json['specialization'] != null && json['specialization'].toString().isNotEmpty) {
      docSpecialty = json['specialization'].toString();
    } else if (json['doctorSpecialty'] != null && json['doctorSpecialty'].toString().isNotEmpty) {
      docSpecialty = json['doctorSpecialty'].toString();
    }
    if (json['clinicName'] != null && json['clinicName'].toString().isNotEmpty) {
      docClinic = json['clinicName'].toString();
    }
    if (json['clinicAddress'] != null && json['clinicAddress'].toString().isNotEmpty) {
      docAddress = json['clinicAddress'].toString();
    }
    if (json['city'] != null && json['city'].toString().isNotEmpty) {
      docCity = json['city'].toString();
    }

    String dateStr = '';
    if (json['date'] != null && json['date'].toString().isNotEmpty) {
      dateStr = json['date'].toString();
    } else if (json['preferredDate'] != null) {
      final raw = json['preferredDate'].toString();
      final dt = DateTime.tryParse(raw);
      if (dt != null) {
        dateStr = '${dt.year}-${dt.month.toString().padLeft(2, '0')}-${dt.day.toString().padLeft(2, '0')}';
      } else {
        dateStr = raw;
      }
    } else if (json['appointmentDate'] != null) {
      final raw = json['appointmentDate'].toString();
      final dt = DateTime.tryParse(raw);
      if (dt != null) {
        dateStr = '${dt.year}-${dt.month.toString().padLeft(2, '0')}-${dt.day.toString().padLeft(2, '0')}';
      } else {
        dateStr = raw;
      }
    }
    if (dateStr.isEmpty) {
      final now = DateTime.now();
      dateStr = '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
    }

    final slotStr = json['timeSlot']?.toString() ??
        json['preferredTime']?.toString() ??
        json['appointmentTime']?.toString() ??
        '10:00 AM';

    int parsedFee = 2000;
    if (json['consultationFee'] != null) {
      parsedFee = int.tryParse(json['consultationFee'].toString()) ?? 2000;
    } else if (json['fee'] != null) {
      parsedFee = int.tryParse(json['fee'].toString()) ?? 2000;
    }

    final probStr = json['problem']?.toString() ?? json['notes']?.toString() ?? 'General Consultation';

    final rawStatus = json['status']?.toString() ?? 'Confirmed';
    final normStatus = rawStatus.isNotEmpty
        ? rawStatus[0].toUpperCase() + rawStatus.substring(1).toLowerCase()
        : 'Confirmed';

    return AppointmentModel(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      doctorId: docId,
      doctorName: docName,
      doctorSpecialty: docSpecialty,
      clinicName: docClinic,
      clinicAddress: docAddress,
      city: docCity,
      date: dateStr,
      timeSlot: slotStr,
      consultationType: json['consultationType']?.toString() ?? 'In-Person',
      patientName: json['patientName']?.toString() ?? 'Patient',
      patientPhone: json['patientPhone']?.toString() ?? '',
      problem: probStr,
      fee: parsedFee,
      status: normStatus,
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString()) ?? DateTime.now()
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
