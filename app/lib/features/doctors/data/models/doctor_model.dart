/// Doctor card returned by `/api/doctor/approved` and `/api/doctor/top-rated`.
class DoctorModel {
  const DoctorModel({
    required this.id,
    required this.name,
    required this.specialization,
    required this.city,
    required this.consultationFee,
    required this.rating,
    required this.reviewCount,
    this.profileImage,
    this.clinicName,
    this.experienceYears,
    this.isEmergencyAvailable = false,
    this.isElite = false,
    this.address,
    this.latitude,
    this.longitude,
    this.bio,
    this.languages = const [],
  });

  final String id;
  final String name;
  final String specialization;
  final String city;
  final double consultationFee;
  final double rating;
  final int reviewCount;
  final String? profileImage;
  final String? clinicName;
  final int? experienceYears;
  final bool isEmergencyAvailable;
  final bool isElite;
  final String? address;
  final double? latitude;
  final double? longitude;
  final String? bio;
  final List<String> languages;

  String get displayLocation =>
      clinicName?.isNotEmpty == true ? '$clinicName, $city' : city;

  factory DoctorModel.fromJson(Map<String, dynamic> json) {
    final coords = json['coordinates'];
    double? lat;
    double? lng;
    if (coords is Map) {
      lat = _toDouble(coords['lat'] ?? coords['latitude']);
      lng = _toDouble(coords['lng'] ?? coords['longitude']);
    } else if (coords is List && coords.length >= 2) {
      lng = _toDouble(coords[0]);
      lat = _toDouble(coords[1]);
    }

    return DoctorModel(
      id: json['_id']?.toString() ?? json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      specialization: json['specialization']?.toString() ??
          json['specialty']?.toString() ??
          '',
      city: json['city']?.toString() ?? json['location']?.toString() ?? '',
      consultationFee: _toDouble(json['consultationFee'] ?? json['fees']),
      rating: _toDouble(json['rating']),
      reviewCount: _toInt(json['numReviews'] ?? json['reviewCount']),
      profileImage: json['profileImage']?.toString(),
      clinicName: json['clinicName']?.toString(),
      experienceYears: _toInt(json['experience'] ?? json['yearsExperience']),
      isEmergencyAvailable: json['emergencyAvailableNow'] == true,
      isElite: json['isElite'] == true,
      address: json['address']?.toString(),
      latitude: lat,
      longitude: lng,
      bio: json['bio']?.toString(),
      languages: _parseLanguages(json['languages']),
    );
  }

  static List<String> _parseLanguages(dynamic value) {
    if (value is List) {
      return value.map((e) => e.toString()).where((e) => e.isNotEmpty).toList();
    }
    if (value is String && value.isNotEmpty) {
      return value.split(',').map((e) => e.trim()).toList();
    }
    return const [];
  }

  static double _toDouble(dynamic value) {
    if (value is num) {
      return value.toDouble();
    }
    return double.tryParse(value?.toString() ?? '') ?? 0;
  }

  static int _toInt(dynamic value) {
    if (value is num) {
      return value.toInt();
    }
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }
}

/// Available day with slots for calendar booking.
class DoctorDayModel {
  const DoctorDayModel({
    required this.date,
    required this.isAvailable,
    required this.slots,
  });

  final String date;
  final bool isAvailable;
  final List<DoctorSlotModel> slots;

  factory DoctorDayModel.fromJson(Map<String, dynamic> json) {
    final date = json['date']?.toString() ?? '';
    final daySlots = json['slots'];
    final slots = daySlots is List
        ? daySlots
            .whereType<Map<String, dynamic>>()
            .map((slot) => DoctorSlotModel.fromJson(slot, date))
            .toList()
        : <DoctorSlotModel>[];
    return DoctorDayModel(
      date: date,
      isAvailable: json['isAvailable'] == true && slots.any((s) => !s.isBooked),
      slots: slots,
    );
  }
}

/// Available appointment slot for booking.
class DoctorSlotModel {
  const DoctorSlotModel({
    required this.date,
    required this.time,
    required this.displayTime,
    required this.clinicId,
    required this.clinicName,
    required this.consultationFee,
    required this.isBooked,
    this.duration = 30,
    this.city,
  });

  final String date;
  final String time;
  final String displayTime;
  final String clinicId;
  final String clinicName;
  final double consultationFee;
  final bool isBooked;
  final int duration;
  final String? city;

  factory DoctorSlotModel.fromJson(Map<String, dynamic> json, String date) {
    return DoctorSlotModel(
      date: date,
      time: json['time']?.toString() ?? '',
      displayTime:
          json['displayTime']?.toString() ?? json['time']?.toString() ?? '',
      clinicId: json['clinicId']?.toString() ?? '',
      clinicName: json['clinicName']?.toString() ?? '',
      consultationFee: DoctorModel._toDouble(json['consultationFee']),
      isBooked: json['isBooked'] == true,
      duration: DoctorModel._toInt(json['duration']).clamp(10, 120),
      city: json['city']?.toString(),
    );
  }
}
