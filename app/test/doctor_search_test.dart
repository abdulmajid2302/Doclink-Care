import 'package:flutter_test/flutter_test.dart';
import 'package:app/core/utils/doctor_search.dart';
import 'package:app/features/patient/models/doctor_model.dart';

void main() {
  group('Two-Tower & Multi-Objective Healthcare Search Tests', () {
    final sampleDocs = [
      const DoctorModel(
        id: '1',
        name: 'Dr. Majid Iqbal',
        specialty: 'Cardiologist',
        rating: 4.9,
        numReviews: 120,
        experience: 12,
        fees: 2500,
        clinicName: 'Cardio Care Hospital',
        address: 'Main Saddar Road',
        city: 'Hyderabad',
        distance: 2.1,
        emergencyAvailableNow: false,
      ),
      const DoctorModel(
        id: '2',
        name: 'Dr. Ayesha Khan',
        specialty: 'Dermatologist',
        rating: 4.8,
        numReviews: 95,
        experience: 8,
        fees: 2000,
        clinicName: 'Skin & Laser Clinic',
        address: 'Autobahn Road',
        city: 'Hyderabad',
        distance: 4.5,
        emergencyAvailableNow: true,
      ),
      const DoctorModel(
        id: '3',
        name: 'Dr. Bilal Ahmed',
        specialty: 'Neurologist',
        rating: 4.7,
        numReviews: 80,
        experience: 10,
        fees: 2200,
        clinicName: 'Brain Health Institute',
        address: 'Defence Phase 5',
        city: 'Karachi',
        distance: 140.0,
        emergencyAvailableNow: false,
      ),
    ];

    test('Stage 1: Dense Vector Embedding - Symptom to Domain Projection', () {
      final symptomVec = embedClinicalText('severe palpitations and chest tightness');
      // Dimension 0 corresponds to Cardiology
      expect(symptomVec.values[0] > 0.5, true);

      final dermVec = embedClinicalText('itching eczema and red rash');
      // Dimension 1 corresponds to Dermatology
      expect(dermVec.values[1] > 0.5, true);

      // Dot product between orthogonal medical domains is 0.0
      expect(symptomVec.dot(dermVec) < 0.1, true);
    });

    test('Stage 2 & 3: Two-Tower Match - Patient Query against Doctor Tower', () {
      final patientTower = PatientTowerVector(
        rawQuery: 'chest pain',
        userCity: 'Hyderabad',
      );
      final docTower1 = DoctorTowerVector(sampleDocs[0]); // Cardiologist
      final docTower2 = DoctorTowerVector(sampleDocs[1]); // Dermatologist

      final scoreCardio = computeTwoTowerScore(patient: patientTower, doctorTower: docTower1);
      final scoreDerm = computeTwoTowerScore(patient: patientTower, doctorTower: docTower2);

      // Cardiologist should significantly outscore Dermatologist for chest pain
      expect(scoreCardio > scoreDerm, true);
    });

    test('Stage 4: Multi-Objective Heavy Ranking - Emergency Urgency Head', () {
      // In emergency mode, on-duty emergency doctor gets heavily boosted
      final urgentPatient = PatientTowerVector(
        rawQuery: '',
        userCity: 'Hyderabad',
        isUrgent: true,
      );
      final docTowerNormal = DoctorTowerVector(sampleDocs[0]); // Not on emergency
      final docTowerEmergency = DoctorTowerVector(sampleDocs[1]); // On emergency duty

      final scoreNormal = computeTwoTowerScore(patient: urgentPatient, doctorTower: docTowerNormal);
      final scoreEmergency = computeTwoTowerScore(patient: urgentPatient, doctorTower: docTowerEmergency);

      expect(scoreEmergency > scoreNormal, true);
    });

    test('Web Parity: Specialty alias expansion: "heart" matches Cardiologist', () {
      final results = filterAndRankDoctors(
        doctors: sampleDocs,
        query: 'heart',
      );
      expect(results.length, 1);
      expect(results.first.name, 'Dr. Majid Iqbal');
    });

    test('Web Parity: Specialty alias expansion: "skin" matches Dermatologist', () {
      final results = filterAndRankDoctors(
        doctors: sampleDocs,
        query: 'skin',
      );
      expect(results.length, 1);
      expect(results.first.name, 'Dr. Ayesha Khan');
    });

    test('Web Parity: Specialty alias expansion: "brain" matches Neurologist', () {
      final results = filterAndRankDoctors(
        doctors: sampleDocs,
        query: 'brain',
      );
      expect(results.length, 1);
      expect(results.first.name, 'Dr. Bilal Ahmed');
    });

    test('Web Parity: Synonym handling: "Doctor Majid" matches "Dr. Majid Iqbal"', () {
      final results = filterAndRankDoctors(
        doctors: sampleDocs,
        query: 'Doctor Majid',
      );
      expect(results.length, 1);
      expect(results.first.name, 'Dr. Majid Iqbal');
    });

    test('Web Parity: Emergency filter isolates on-duty doctor', () {
      final results = filterAndRankDoctors(
        doctors: sampleDocs,
        query: '',
        showEmergencyOnly: true,
      );
      expect(results.length, 1);
      expect(results.first.emergencyAvailableNow, true);
    });

    test('Web Parity: isLikelySpecialtySearch identifies valid medical searches', () {
      expect(isLikelySpecialtySearch('heart'), true);
      expect(isLikelySpecialtySearch('skin'), true);
      expect(isLikelySpecialtySearch('teeth'), true);
      expect(isLikelySpecialtySearch('xyz123'), false);
    });

    test('Web Parity: getMatchingSpecialtyLabel maps colloquials to canonical names', () {
      expect(getMatchingSpecialtyLabel('heart'), 'Cardio');
      expect(getMatchingSpecialtyLabel('skin'), 'Dermat');
    });

    test('Nearby Filter: Strictly restricts to doctors within 2.0 km (2000m)', () {
      final localDocs = [
        const DoctorModel(
          id: 'near-1',
          name: 'Dr. Close Specialist',
          specialty: 'Cardiologist',
          rating: 4.8,
          numReviews: 50,
          experience: 10,
          fees: 2000,
          clinicName: 'City Clinic',
          address: 'Main St',
          city: 'Hyderabad',
          distance: 1.4, // <= 2.0 km
        ),
        const DoctorModel(
          id: 'far-1',
          name: 'Dr. Far Specialist',
          specialty: 'Dermatologist',
          rating: 4.9,
          numReviews: 80,
          experience: 12,
          fees: 2500,
          clinicName: 'Far Hospital',
          address: 'Ring Rd',
          city: 'Hyderabad',
          distance: 2.3, // > 2.0 km
        ),
      ];

      final results = filterAndRankDoctors(
        doctors: localDocs,
        query: '',
        showNearbyOnly: true,
      );

      expect(results.length, 1);
      expect(results.first.name, 'Dr. Close Specialist');
      expect(results.first.distance! <= 2.0, true);
    });

    test('Patient-Friendly Specialty Names: Easy plain-language mapping for skin, kidney, etc.', () {
      // Skin & Hair
      expect(getEasySpecialtyName('Dermatologist'), 'Skin & Hair');
      expect(getEasySpecialtyLabel('Dermatologist'), 'Skin & Hair (Dermatologist)');
      expect(getEasySpecialtyBadge('Dermatologist'), 'SKIN & HAIR • DERMATOLOGIST');

      // Kidney & Bladder
      expect(getEasySpecialtyName('Urologist'), 'Kidney & Bladder');
      expect(getEasySpecialtyLabel('Urologist'), 'Kidney & Bladder (Urologist)');
      expect(getEasySpecialtyBadge('Urologist'), 'KIDNEY & BLADDER • UROLOGIST');

      // Heart & Chest
      expect(getEasySpecialtyName('Cardiologist'), 'Heart & Chest');
      expect(getEasySpecialtyLabel('Cardiologist'), 'Heart & Chest (Cardiologist)');

      // Bones & Joints
      expect(getEasySpecialtyName('Orthopedic'), 'Bones & Joints');

      // Children & Kids
      expect(getEasySpecialtyName('Pediatrician'), 'Children & Kids');

      // Brain & Nerves
      expect(getEasySpecialtyName('Neurologist'), 'Brain & Nerves');

      // Teeth & Dental
      expect(getEasySpecialtyName('Dentist'), 'Teeth & Dental');

      // All Specialties
      expect(getEasySpecialtyName('all'), 'All Doctors');
      expect(getEasySpecialtyLabel('all'), 'All Specialties (All Doctors)');

      // Descriptors list completeness
      expect(kSpecialtyDescriptors.any((d) => d.key == 'Dermatologist' && d.easyName == 'Skin & Hair'), true);
      expect(kSpecialtyDescriptors.any((d) => d.key == 'Urologist' && d.easyName == 'Kidney & Bladder'), true);
      expect(kSpecialtyDescriptors.any((d) => d.key == 'Cardiologist' && d.easyName == 'Heart & Chest'), true);
    });
  });
}
