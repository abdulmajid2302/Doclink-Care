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
    this.profileImage,
    this.bio,
    this.education,
    this.availableDays = const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    this.availableSlots = const [
      '09:00 AM',
      '10:30 AM',
      '11:45 AM',
      '02:30 PM',
      '04:00 PM',
      '06:30 PM',
      '08:00 PM',
    ],
  });

  bool get isAvailableEmergency => emergencyAvailableNow;
  bool get isElite => rating >= 4.8;

  String get initials {
    final clean = name.replaceAll(RegExp(r'^Dr\.?\s*', caseSensitive: false), '').trim();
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
    if (clinicName.isEmpty) clinicName = 'DocLink Clinical Center';
    if (address.isEmpty) address = json['city'] ?? 'Pakistan';

    final name = (json['name'] != null && json['name'].toString().isNotEmpty)
        ? json['name'].toString()
        : (json['fullName'] != null && json['fullName'].toString().isNotEmpty)
            ? json['fullName'].toString()
            : 'Dr. Specialist';

    final specialty = json['specialty'] ?? json['specialization'] ?? 'Specialist';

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
    if (days.isEmpty) {
      days = const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    }

    final double rawRating = (json['rating'] is num)
        ? (json['rating'] as num).toDouble()
        : 4.8;
    final double displayRating = rawRating > 0 ? rawRating : 4.8;

    return DoctorModel(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      name: name,
      specialty: specialty,
      rating: displayRating,
      numReviews: json['numReviews'] is int ? json['numReviews'] : int.tryParse(json['numReviews']?.toString() ?? '12') ?? 12,
      experience: json['experience'] is int ? json['experience'] : int.tryParse(json['experience']?.toString() ?? '5') ?? 5,
      fees: json['fees'] is int
          ? json['fees']
          : int.tryParse(json['fees']?.toString() ?? json['consultationFee']?.toString() ?? '2000') ?? 2000,
      clinicName: clinicName,
      address: address,
      city: json['city']?.toString() ?? 'Karachi',
      emergencyAvailableNow: json['emergencyAvailableNow'] == true || json['emergencyService'] == true,
      isAvailable: json['isAvailable'] != false,
      distance: (json['distance'] is num) ? (json['distance'] as num).toDouble() : null,
      profileImage: json['profileImage']?.toString(),
      bio: json['bio']?.toString() ?? 'Experienced medical specialist committed to evidence-based healthcare excellence.',
      education: json['education']?.toString() ?? 'MBBS, FCPS',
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

  static List<DoctorModel> get sampleDoctors => [
        const DoctorModel(
          id: 'doc-1',
          name: 'Sarah Khan',
          specialty: 'Cardiologist',
          rating: 4.9,
          numReviews: 184,
          experience: 14,
          fees: 2500,
          clinicName: 'Aga Khan University Hospital',
          address: 'Stadium Road',
          city: 'Karachi',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 1.8,
          bio: 'Dr. Sarah Khan is a renowned cardiologist specializing in interventional cardiology and preventative cardiovascular wellness.',
          education: 'MBBS, FCPS (Cardiology), Fellowship (UK)',
        ),
        const DoctorModel(
          id: 'doc-2',
          name: 'Ahmad Raza',
          specialty: 'Dermatologist',
          rating: 4.9,
          numReviews: 142,
          experience: 11,
          fees: 2000,
          clinicName: 'Skin & Laser Aesthetic Center',
          address: 'Gulberg III',
          city: 'Lahore',
          emergencyAvailableNow: false,
          isAvailable: true,
          distance: 2.4,
          bio: 'Expert dermatologist with clinical experience in acne therapies, laser treatments, and pediatric dermatology.',
          education: 'MBBS, MCPS (Dermatology), Dip. Derm (Glasgow)',
        ),
        const DoctorModel(
          id: 'doc-3',
          name: 'Zainab Fatima',
          specialty: 'Pediatrician',
          rating: 4.8,
          numReviews: 210,
          experience: 16,
          fees: 1800,
          clinicName: 'Children Health Hospital',
          address: 'F-8 Markaz',
          city: 'Islamabad',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 3.1,
          bio: 'Compassionate child health specialist with extensive background in newborn care, nutrition, and immunizations.',
          education: 'MBBS, DCH, FCPS (Pediatrics)',
        ),
        const DoctorModel(
          id: 'doc-4',
          name: 'Bilal Hassan',
          specialty: 'Orthopedic',
          rating: 4.9,
          numReviews: 128,
          experience: 13,
          fees: 2500,
          clinicName: 'Orthopedic & Spine Care Center',
          address: 'Clifton Block 5',
          city: 'Karachi',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 4.2,
          bio: 'Specialist in joint replacements, sports injuries, and minimally invasive arthroscopic surgeries.',
          education: 'MBBS, MS (Orthopedics), FRCS',
        ),
        const DoctorModel(
          id: 'doc-5',
          name: 'Ayesha Siddiqui',
          specialty: 'Neurologist',
          rating: 4.8,
          numReviews: 96,
          experience: 12,
          fees: 3000,
          clinicName: 'Shaukat Khanum Diagnostic Center',
          address: 'DHA Phase 5',
          city: 'Lahore',
          emergencyAvailableNow: false,
          isAvailable: true,
          distance: 2.9,
          bio: 'Experienced consultant neurologist diagnosing stroke, migraine disorders, epilepsy, and neurodegenerative conditions.',
          education: 'MBBS, FCPS (Neurology)',
        ),
        const DoctorModel(
          id: 'doc-6',
          name: 'Hamza Ali',
          specialty: 'General Physician',
          rating: 4.7,
          numReviews: 175,
          experience: 9,
          fees: 1500,
          clinicName: 'Medicare Family Clinic',
          address: 'Saddar',
          city: 'Rawalpindi',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 1.2,
          bio: 'Primary care physician focused on routine family medicine, diabetes management, and chronic illness monitoring.',
          education: 'MBBS, MRCGP (Int)',
        ),
        const DoctorModel(
          id: 'doc-7',
          name: 'Maryam Usman',
          specialty: 'Gynecologist',
          rating: 4.9,
          numReviews: 230,
          experience: 18,
          fees: 2500,
          clinicName: 'Mother & Child Care Hospital',
          address: 'North Nazimabad',
          city: 'Karachi',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 3.5,
          bio: 'Senior consultant gynecologist & obstetrician providing high-risk maternal care and fertility counseling.',
          education: 'MBBS, FCPS (Obstetrics & Gynecology)',
        ),
        const DoctorModel(
          id: 'doc-8',
          name: 'Tariq Mehmood',
          specialty: 'ENT Specialist',
          rating: 4.8,
          numReviews: 112,
          experience: 15,
          fees: 2000,
          clinicName: 'Ear Nose Throat & Head Center',
          address: 'Blue Area',
          city: 'Islamabad',
          emergencyAvailableNow: false,
          isAvailable: true,
          distance: 2.1,
          bio: 'ENT surgeon treating sinus infections, hearing impairments, sleep apnea, and pediatric adenotonsillar issues.',
          education: 'MBBS, DLO, FCPS (Otorhinolaryngology)',
        ),
        const DoctorModel(
          id: 'doc-9',
          name: 'Imran Qureshi',
          specialty: 'Cardiologist',
          rating: 4.9,
          numReviews: 165,
          experience: 16,
          fees: 2200,
          clinicName: 'Liaquat National Cardiology Wing',
          address: 'Saddar Cantt',
          city: 'Hyderabad',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 1.5,
          bio: 'Senior consultant cardiologist in Hyderabad specializing in angiography, preventive cardiovascular regimens, and echocardiography.',
          education: 'MBBS, FCPS (Cardiology)',
        ),
        const DoctorModel(
          id: 'doc-10',
          name: 'Dua Memon',
          specialty: 'Dermatologist',
          rating: 4.8,
          numReviews: 138,
          experience: 10,
          fees: 1800,
          clinicName: 'Indus Aesthetics & Skin Clinic',
          address: 'Qasimabad Phase 1',
          city: 'Hyderabad',
          emergencyAvailableNow: false,
          isAvailable: true,
          distance: 2.2,
          bio: 'Clinical & cosmetic dermatologist handling acne scar revisions, eczema, and pediatric skin ailments.',
          education: 'MBBS, MCPS (Dermatology)',
        ),
        const DoctorModel(
          id: 'doc-11',
          name: 'Asadullah Shah',
          specialty: 'Orthopedic',
          rating: 4.9,
          numReviews: 194,
          experience: 20,
          fees: 2500,
          clinicName: 'Saddar Bone & Joint Care',
          address: 'Doctor Line, Saddar',
          city: 'Hyderabad',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 1.1,
          bio: 'Leading orthopedic surgeon in Sindh with expertise in knee arthroscopy, trauma rehabilitation, and spine alignment.',
          education: 'MBBS, MS (Ortho), Fellowship in Joint Replacement',
        ),
        const DoctorModel(
          id: 'doc-12',
          name: 'Nadia Baloch',
          specialty: 'Pediatrician',
          rating: 4.9,
          numReviews: 215,
          experience: 14,
          fees: 1600,
          clinicName: 'Civil Hospital Pediatrics Wing',
          address: 'Hospital Road',
          city: 'Hyderabad',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 3.0,
          bio: 'Child health specialist focused on neonatal care, developmental milestones, and acute respiratory illnesses.',
          education: 'MBBS, FCPS (Pediatrics)',
        ),
        const DoctorModel(
          id: 'doc-13',
          name: 'Kashif Khanzada',
          specialty: 'General Physician',
          rating: 4.8,
          numReviews: 140,
          experience: 12,
          fees: 1400,
          clinicName: 'Al-Khidmat Diagnostic & Clinic',
          address: 'Latifabad Unit 7',
          city: 'Hyderabad',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 2.8,
          bio: 'Compassionate general practitioner managing infectious diseases, hypertension, and metabolic health.',
          education: 'MBBS, MRCGP',
        ),
        const DoctorModel(
          id: 'doc-14',
          name: 'Zubair Afridi',
          specialty: 'Neurologist',
          rating: 4.9,
          numReviews: 180,
          experience: 17,
          fees: 2500,
          clinicName: 'Khyber Neuro Specialist Center',
          address: 'Hayatabad Phase 3',
          city: 'Peshawar',
          emergencyAvailableNow: true,
          isAvailable: true,
          distance: 3.4,
          bio: 'Head of neurology with extensive experience in stroke intervention, chronic migraine therapy, and peripheral nerve disorders.',
          education: 'MBBS, FCPS (Neurology), MRCP (UK)',
        ),
        const DoctorModel(
          id: 'doc-15',
          name: 'Saeed Anwar',
          specialty: 'Eye Specialist',
          rating: 4.8,
          numReviews: 122,
          experience: 15,
          fees: 1800,
          clinicName: 'Multan Vision Laser Eye Hospital',
          address: 'Nishtar Road',
          city: 'Multan',
          emergencyAvailableNow: false,
          isAvailable: true,
          distance: 2.0,
          bio: 'Ophthalmologist and LASIK surgeon specializing in cataract phacoemulsification, glaucoma, and retina management.',
          education: 'MBBS, FCPS (Ophthalmology)',
        ),
      ];
}
