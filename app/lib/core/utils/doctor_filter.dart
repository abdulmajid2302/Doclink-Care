import '../../features/doctors/data/models/doctor_model.dart';
import 'location_helper.dart';

/// Client-side doctor filter applied after API fetch.
class DoctorFilter {
  const DoctorFilter({
    this.specialty,
    this.minRating,
    this.minExperience,
    this.maxFee,
    this.maxDistanceKm,
    this.userLatitude,
    this.userLongitude,
  });

  final String? specialty;
  final double? minRating;
  final int? minExperience;
  final double? maxFee;
  final double? maxDistanceKm;
  final double? userLatitude;
  final double? userLongitude;

  DoctorFilter copyWith({
    String? specialty,
    double? minRating,
    int? minExperience,
    double? maxFee,
    double? maxDistanceKm,
    double? userLatitude,
    double? userLongitude,
  }) {
    return DoctorFilter(
      specialty: specialty ?? this.specialty,
      minRating: minRating ?? this.minRating,
      minExperience: minExperience ?? this.minExperience,
      maxFee: maxFee ?? this.maxFee,
      maxDistanceKm: maxDistanceKm ?? this.maxDistanceKm,
      userLatitude: userLatitude ?? this.userLatitude,
      userLongitude: userLongitude ?? this.userLongitude,
    );
  }

  List<DoctorModel> apply(List<DoctorModel> doctors) {
    return doctors.where((doctor) {
      if (specialty != null &&
          specialty!.isNotEmpty &&
          !doctor.specialization.toLowerCase().contains(specialty!.toLowerCase())) {
        return false;
      }
      if (minRating != null && doctor.rating < minRating!) {
        return false;
      }
      if (minExperience != null &&
          (doctor.experienceYears ?? 0) < minExperience!) {
        return false;
      }
      if (maxFee != null && doctor.consultationFee > maxFee!) {
        return false;
      }
      if (maxDistanceKm != null &&
          userLatitude != null &&
          userLongitude != null &&
          doctor.latitude != null &&
          doctor.longitude != null) {
        final distance = LocationHelper.distanceKm(
          lat1: userLatitude!,
          lng1: userLongitude!,
          lat2: doctor.latitude!,
          lng2: doctor.longitude!,
        );
        if (distance > maxDistanceKm!) {
          return false;
        }
      }
      return true;
    }).toList()
      ..sort((a, b) {
        if (userLatitude != null &&
            userLongitude != null &&
            a.latitude != null &&
            b.latitude != null) {
          final distA = LocationHelper.distanceKm(
            lat1: userLatitude!,
            lng1: userLongitude!,
            lat2: a.latitude!,
            lng2: a.longitude!,
          );
          final distB = LocationHelper.distanceKm(
            lat1: userLatitude!,
            lng1: userLongitude!,
            lat2: b.latitude!,
            lng2: b.longitude!,
          );
          return distA.compareTo(distB);
        }
        return b.rating.compareTo(a.rating);
      });
  }

  double? distanceKmFor(DoctorModel doctor) {
    if (userLatitude == null ||
        userLongitude == null ||
        doctor.latitude == null ||
        doctor.longitude == null) {
      return null;
    }
    return LocationHelper.distanceKm(
      lat1: userLatitude!,
      lng1: userLongitude!,
      lat2: doctor.latitude!,
      lng2: doctor.longitude!,
    );
  }
}

/// Common medical specialties for filter chips.
class MedicalSpecialties {
  MedicalSpecialties._();

  static const List<String> all = [
    'All',
    'Cardiologist',
    'Dermatologist',
    'Dentist',
    'Pediatrician',
    'Gynecologist',
    'Neurologist',
    'Orthopedic',
    'General Physician',
    'Psychiatrist',
  ];
}
