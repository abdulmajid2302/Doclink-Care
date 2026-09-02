class DoctorSummary {
  DoctorSummary({
    required this.id,
    required this.name,
    required this.specialization,
    required this.consultationFee,
    this.city,
    this.rating,
    this.experience,
    this.profileImage,
    this.clinics = const [],
  });

  final String id;
  final String name;
  final String specialization;
  final num consultationFee;
  final String? city;
  final num? rating;
  final num? experience;
  final String? profileImage;
  final List<Map<String, dynamic>> clinics;

  factory DoctorSummary.fromJson(Map<String, dynamic> json) {
    final clinicsRaw = json['clinics'];
    return DoctorSummary(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: json['name']?.toString() ?? 'Doctor',
      specialization: json['specialization']?.toString() ?? json['specialty']?.toString() ?? 'General',
      consultationFee: json['consultationFee'] ?? json['fees'] ?? 0,
      city: json['city']?.toString(),
      rating: json['rating'] as num?,
      experience: json['experience'] as num?,
      profileImage: json['profileImage']?.toString(),
      clinics: clinicsRaw is List
          ? clinicsRaw.map((e) => Map<String, dynamic>.from(e as Map)).toList()
          : [],
    );
  }
}
