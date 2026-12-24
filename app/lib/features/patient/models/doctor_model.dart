import 'dart:convert';

class DoctorModel {
  final String id;
  final String name;
  final String specialty;
  final double rating;
  final int numReviews;
  final int experience;
  final int fees;
  final String clinicName;
  final String address;
  final String city;
  final bool emergencyAvailableNow;
  final bool isAvailable;
  final double? distance;

  /// Clinic coordinates from the backend's GeoJSON `coordinates`
  /// (`[lng, lat]`), used for the nearby radius like the web.
  final double? lat;
  final double? lng;
  final String? profileImage;
  final String? bio;
  final String? education;
  final List<String> availableDays;
  final List<String> availableSlots;

  const DoctorModel({
    required this.id,
    required this.name,
    required this.specialty,
    required this.rating,
    required this.numReviews,
    required this.experience,
    required this.fees,
    required this.clinicName,
    required this.address,
    required this.city,
    this.emergencyAvailableNow = false,
    this.isAvailable = true,
    this.distance,
    this.lat,
    this.lng,
    this.profileImage,
    this.bio,
    this.education,
    this.availableDays = const [],
    this.availableSlots = const [],
  });

  /// The name without any "Dr." / "Doctor" title, like the web's
  /// `stripDoctorPrefix`: only a real title is removed, never part of a name
  /// such as "Drake".
  String get baseName {
    var cleaned = name.trim();
    if (RegExp(r'^(?:dr\.?|doctor)$', caseSensitive: false).hasMatch(cleaned)) return '';
    final title = RegExp(r'^(?:doctor\s+|dr\.\s*|dr\s+)', caseSensitive: false);
    while (true) {
      final next = cleaned.replaceFirst(title, '').trim();
      if (next == cleaned) break;
      cleaned = next;
    }
    return cleaned;
  }

  /// "Dr. Ahmed Khan" — exactly one title, however the name was stored.
  String get displayName {
    final base = baseName;
    return base.isEmpty ? 'Dr.' : 'Dr. $base';
  }

  /// Profile photo URL, resolved like the web's `getProfileImageUrl`:
  /// absolute URLs are used as they are (Cloudinary ones get a width and
  /// automatic format/quality), relative upload paths are joined to [origin].
  String? profileImageUrl(String origin, {int width = 256}) {
    final path = profileImage?.trim();
    if (path == null || path.isEmpty || path == 'null') return null;
    String url;
    if (path.startsWith('http')) {
      url = path;
    } else {
      final clean = path.replaceAll(r'\', '/').replaceFirst(RegExp(r'^/+'), '');
      url = '$origin/$clean';
    }
    if (url.contains('res.cloudinary.com') && url.contains('/upload/') &&
        !RegExp(r'/upload/[^/]+,').hasMatch(url)) {
      url = url.replaceFirst('/upload/', '/upload/w_$width,c_limit,q_auto,f_auto/');
    }
    return url;
  }

  bool get isAvailableEmergency => emergencyAvailableNow;
  bool get isElite => rating >= 4.8 && numReviews > 0;

  /// Same doctor with a freshly computed distance (km) from the patient's
  /// pinned or GPS location — mirrors the web's haversine enrichment.
  DoctorModel withDistance(double? km) => DoctorModel(
        id: id,
        name: name,
        specialty: specialty,
        rating: rating,
        numReviews: numReviews,
        experience: experience,
        fees: fees,
        clinicName: clinicName,
        address: address,
        city: city,
        emergencyAvailableNow: emergencyAvailableNow,
        isAvailable: isAvailable,
        distance: km,
        lat: lat,
        lng: lng,
        profileImage: profileImage,
        bio: bio,
        education: education,
        availableDays: availableDays,
        availableSlots: availableSlots,
      );

  String get initials {
    final clean = baseName;
    if (clean.isEmpty) return 'D';
    final parts = clean.split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'D';
    if (parts.length == 1) return parts[0][0].toUpperCase();
    return (parts.first[0] + parts.last[0]).toUpperCase();
  }

  factory DoctorModel.fromJson(Map<String, dynamic> json) {
    String clinicName = json['clinicName'] ?? '';
    String address = json['address'] ?? json['location'] ?? '';
    if (clinicName.isEmpty && json['clinics'] is List && (json['clinics'] as List).isNotEmpty) {
      final firstClinic = (json['clinics'] as List)[0];
      if (firstClinic is Map) {
        clinicName = firstClinic['name'] ?? firstClinic['clinicName'] ?? '';
        if (address.isEmpty) {
          address = firstClinic['address'] ?? '';
        }
      }
    }
    if (address.isEmpty) address = json['city']?.toString() ?? '';

    // GeoJSON point: coordinates are [lng, lat]. The backend stores it at
    // the top level and inside each clinic; prefer the top-level copy.
    double? lat;
    double? lng;
    void readCoords(Object? raw) {
      if (lat != null || raw == null) return;
      List<dynamic>? list;
      if (raw is Map && raw['coordinates'] is List) {
        list = raw['coordinates'] as List<dynamic>;
      } else if (raw is List) {
        list = raw;
      }
      if (list != null && list.length >= 2 && list[0] is num && list[1] is num) {
        lng = (list[0] as num).toDouble();
        lat = (list[1] as num).toDouble();
      }
    }

    readCoords(json['coordinates']);
    if (lat == null && json['clinics'] is List && (json['clinics'] as List).isNotEmpty) {
      final first = (json['clinics'] as List)[0];
      if (first is Map) readCoords(first['coordinates']);
    }
    // Never trust the [0, 0] placeholder the backend fills in.
    if (lat == 0 && lng == 0) {
      lat = null;
      lng = null;
    }

    final name = (json['name'] != null && json['name'].toString().isNotEmpty)
        ? json['name'].toString()
        : (json['fullName'] != null && json['fullName'].toString().isNotEmpty)
            ? json['fullName'].toString()
            : '';

    final specialty = (json['specialty'] ?? json['specialization'] ?? '').toString();

    // Parse real available days from backend timings
    List<String> days = [];
    dynamic rawTimings = json['timings'];
    if (rawTimings == null && json['clinics'] is List && (json['clinics'] as List).isNotEmpty) {
      final c0 = (json['clinics'] as List)[0];
      if (c0 is Map) rawTimings = c0['timings'];
    }
    if (rawTimings is String && rawTimings.trim().startsWith('{')) {
      try {
        rawTimings = jsonDecode(rawTimings);
      } catch (_) {}
    } else if (rawTimings is List && rawTimings.isNotEmpty) {
      try {
        final last = rawTimings.last;
        if (last is String && last.trim().startsWith('{')) {
          rawTimings = jsonDecode(last);
        } else if (last is Map) {
          rawTimings = last;
        }
      } catch (_) {}
    }

    if (rawTimings is Map) {
      const dayMap = {
        'monday': 'Mon',
        'tuesday': 'Tue',
        'wednesday': 'Wed',
        'thursday': 'Thu',
        'friday': 'Fri',
        'saturday': 'Sat',
        'sunday': 'Sun',
      };
      dayMap.forEach((k, v) {
        final dayData = rawTimings[k];
        if (dayData is Map && dayData['isAvailable'] == true) {
          days.add(v);
        }
      });
    }

    // Only what the backend reports: no invented ratings, reviews, fees,
    // qualifications or biographies.
    num numOf(Object? v) => v is num ? v : (num.tryParse(v?.toString() ?? '') ?? 0);
    final double displayRating = numOf(json['rating']).toDouble();

    return DoctorModel(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      name: name,
      specialty: specialty,
      rating: displayRating,
      numReviews: numOf(json['numReviews']).toInt(),
      experience: numOf(json['experience']).toInt(),
      fees: numOf(json['fees'] ?? json['consultationFee']).toInt(),
      clinicName: clinicName,
      address: address,
      city: json['city']?.toString() ?? '',
      // Like the web: only "on duty right now", not the general emergency-service flag.
      emergencyAvailableNow: json['emergencyAvailableNow'] == true,
      isAvailable: json['isAvailable'] != false,
      distance: (json['distance'] is num) ? (json['distance'] as num).toDouble() : null,
      lat: lat,
      lng: lng,
      profileImage: json['profileImage']?.toString(),
      bio: json['bio']?.toString(),
      education: (json['education'] ?? json['qualification'])?.toString(),
      availableDays: days,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'specialty': specialty,
      'rating': rating,
      'numReviews': numReviews,
      'experience': experience,
      'fees': fees,
      'clinicName': clinicName,
      'address': address,
      'city': city,
      'emergencyAvailableNow': emergencyAvailableNow,
      'isAvailable': isAvailable,
      'distance': distance,
      'profileImage': profileImage,
      'bio': bio,
      'education': education,
    };
  }
}
