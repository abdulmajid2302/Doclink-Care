import 'package:app/features/patient/models/doctor_model.dart';
import 'package:app/features/patient/widgets/doctor_profile_modal.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

final _doctor = DoctorModel.fromJson({
  '_id': 'd1',
  'name': 'Dr. Sana Malik',
  'specialization': 'Cardiologist',
  'experience': 12,
  'consultationFee': 2500,
  'rating': 4.5,
  'numReviews': 2,
  'city': 'Hyderabad',
  'address': 'Qadir Avenue, Hyderabad',
  'clinicName': 'City Clinic',
  'emergencyAvailableNow': true,
});

FakeAdapter _backend(List<String> calls) => FakeAdapter((o) {
      calls.add('${o.method} ${o.path}');
      if (o.path == '/patient/doctors/d1/reviews') {
        return jsonReply(200, {
          'success': true,
          'data': [
            {
              'rating': 5,
              'comment': 'Excellent treatment.',
              'patientName': 'Ayesha',
              'createdAt': '2026-06-19T10:00:00.000Z',
            },
            {
              'rating': 4,
              'comment': 'Very kind.',
              'manualPatientName': 'Bilal',
              'createdAt': '2026-06-15T10:00:00.000Z',
            },
          ],
        });
      }
      if (o.path == '/doctor/d1') {
        return jsonReply(200, {
          'success': true,
          'data': {
            '_id': 'd1',
            'bio': 'Heart specialist with a focus on prevention.',
            'totalPatients': 320,
            'clinicName': 'City Clinic',
            'timings': {
              'monday': {
                'isAvailable': true,
                'blocks': {
                  'morning': {'enabled': true, 'start': '09:00', 'end': '13:00'},
                  'evening': {'enabled': true, 'start': '17:00', 'end': '20:30'},
                },
              },
              'tuesday': {'isAvailable': false},
            },
          },
        });
      }
      return jsonReply(404, {'success': false, 'message': 'Endpoint not found'});
    });

void main() {
  testWidgets('doctor profile shows backend data on all three tabs', (tester) async {
    tester.view.physicalSize = const Size(375, 812);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final calls = <String>[];
    var booked = '';
    final container = testContainer(adapter: _backend(calls));
    addTearDown(container.dispose);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: MaterialApp(
          home: Scaffold(
            body: DoctorProfileModal(
              doctor: _doctor,
              onBook: () => booked = 'normal',
              onBookUrgent: () => booked = 'urgent',
              onChat: () {},
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));

    expect(tester.takeException(), isNull);
    expect(calls, containsAll(['GET /patient/doctors/d1/reviews', 'GET /doctor/d1']));

    // Header and overview
    expect(find.text('Dr. Sana Malik'), findsOneWidget);
    expect(find.text('Professional Narrative'), findsOneWidget);
    expect(find.text('Heart specialist with a focus on prevention.'), findsOneWidget);
    expect(find.text('Specialized Practice in Cardiologist'), findsOneWidget);
    expect(find.text('"Excellent treatment."'), findsOneWidget);
    expect(find.text('320'), findsOneWidget);
    expect(find.text('AVAILABLE FOR EMERGENCY NOW'), findsOneWidget);

    // On emergency duty the footer button books urgently.
    await tester.tap(find.text('Emergency'));
    expect(booked, 'urgent');

    // Clinical info: real opening hours, closed days marked
    await tester.tap(find.text('Clinical Info'));
    await tester.pump();
    expect(find.text('PRIMARY CLINIC VENUE'), findsOneWidget);
    expect(find.text('9:00 AM - 1:00 PM · 5:00 PM - 8:30 PM'), findsOneWidget);
    expect(find.text('Closed'), findsNWidgets(6));

    // Reviews tab: every review with its author and date
    await tester.ensureVisible(find.text('Patient Reviews').first);
    await tester.pump();
    await tester.tap(find.text('Patient Reviews').first);
    await tester.pump();
    expect(find.text('PATIENT CONSENSUS'), findsOneWidget);
    expect(find.text('Ayesha'), findsOneWidget);
    expect(find.text('Bilal'), findsOneWidget);
    expect(find.text('JUN 19, 2026'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
