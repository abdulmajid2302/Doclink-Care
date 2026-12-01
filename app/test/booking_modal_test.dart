import 'package:app/features/patient/models/appointment_model.dart';
import 'package:app/features/patient/models/doctor_model.dart';
import 'package:app/features/patient/widgets/booking_modal.dart';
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
  'emergencyAvailableNow': true,
});

Map<String, dynamic> _slot(String time, String display, {bool booked = false}) => {
      'time': time,
      'displayTime': display,
      'clinicName': 'City Clinic',
      'city': 'Hyderabad',
      'duration': 15,
      'isBooked': booked,
    };

final _slots = [
  {
    'date': '2030-01-15',
    'isAvailable': true,
    'totalSlotsCount': 2,
    'slots': [
      _slot('17:00', '05:00 PM'),
      _slot('17:15', '05:15 PM', booked: true),
      _slot('18:00', '06:00 PM'),
    ],
  },
  {'date': '2030-01-16', 'isAvailable': false, 'totalSlotsCount': 0, 'slots': []},
];

Future<FakeAdapter> _pump(
  WidgetTester tester,
  FakeHandler bookReply, {
  void Function(AppointmentModel)? onBooked,
  bool urgent = false,
}) async {
  tester.view.physicalSize = const Size(375, 812);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);

  final adapter = FakeAdapter((o) {
    if (o.path == '/patient/doctors/d1/slots') {
      return jsonReply(200, {'success': true, 'data': _slots});
    }
    return bookReply(o);
  });
  final container = testContainer(adapter: adapter);
  addTearDown(container.dispose);

  await tester.pumpWidget(
    UncontrolledProviderScope(
      container: container,
      child: MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => Center(
              child: ElevatedButton(
                onPressed: () => BookingModal.show(
                  context: context,
                  doctor: _doctor,
                  initialUrgent: urgent,
                  onBookingConfirmed: onBooked ?? (_) {},
                ),
                child: const Text('open'),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('open'));
  await tester.pumpAndSettle();
  return adapter;
}

void main() {
  testWidgets('two steps: pick a time, then confirm (urgent flag, visit reason)', (tester) async {
    AppointmentModel? booked;
    final adapter = await _pump(
      tester,
      (o) => jsonReply(201, {
        'success': true,
        'data': {'_id': 'a1', 'status': 'pending', 'doctorName': 'Dr. Sana Malik'},
      }),
      onBooked: (a) => booked = a,
      urgent: true,
    );

    // Step 1 opens straight on the times; urgent option on top (doctor on duty)
    expect(find.text('ON EMERGENCY DUTY'), findsOneWidget);
    expect(find.text('URGENT / EMERGENCY BOOKING'), findsOneWidget);
    expect(find.text('05:00 PM'), findsOneWidget);
    expect(find.text('BOOKED'), findsOneWidget);
    expect(find.text('CITY CLINIC'), findsOneWidget);
    expect(find.text('PICK A TIME'), findsOneWidget); // disabled until a slot is chosen
    await tester.tap(find.text('06:00 PM'));
    await tester.pump();
    await tester.tap(find.text('NEXT'));
    await tester.pumpAndSettle();

    // Step 2: check, add a reason, confirm
    expect(find.text('January 15, 2030'), findsOneWidget);
    expect(find.text('06:00 PM'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('booking-notes')), 'Chest pain since morning');
    await tester.tap(find.text('CONFIRM BOOKING'));
    await tester.pumpAndSettle();

    final req = adapter.requests.firstWhere((r) => r.path == '/patient/appointments/book');
    final body = req.data as Map;
    expect(body['preferredDate'], '2030-01-15');
    expect(body['preferredTime'], '06:00 PM');
    expect(body['clinicName'], 'City Clinic');
    expect(body['isUrgent'], true);
    expect(body['notes'], 'Chest pain since morning');
    expect(booked?.id, 'a1');

    expect(find.text('REQUEST SENT!'), findsOneWidget);
    expect(find.text('JAN 15 AT 06:00 PM'), findsOneWidget);
    await tester.tap(find.text('DONE'));
    await tester.pumpAndSettle();
    expect(find.text('REQUEST SENT!'), findsNothing);
    expect(find.text('CONFIRM BOOKING'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('backend refusal shows Booking Issue with its message', (tester) async {
    await _pump(
      tester,
      (o) => jsonReply(400, {
        'success': false,
        'message': 'Appointment limit reached. You currently have 3 active sessions.',
      }),
    );
    await tester.tap(find.text('05:00 PM'));
    await tester.pump();
    await tester.tap(find.text('NEXT'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('CONFIRM BOOKING'));
    await tester.pumpAndSettle();

    expect(find.text('BOOKING ISSUE'), findsOneWidget);
    expect(find.text('Appointment limit reached. You currently have 3 active sessions.'), findsOneWidget);
    await tester.tap(find.text('TRY ANOTHER SLOT'));
    await tester.pumpAndSettle();
    expect(find.text('SELECT TIME'), findsOneWidget);
  });

  testWidgets('time clash shows Schedule Conflict!', (tester) async {
    await _pump(
      tester,
      (o) => jsonReply(400, {
        'success': false,
        'message': 'You already have an appointment scheduled with Dr. Ali at this time.',
        'conflictDoctor': 'Dr. Ali',
      }),
    );
    await tester.tap(find.text('05:00 PM'));
    await tester.pump();
    await tester.tap(find.text('NEXT'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('CONFIRM BOOKING'));
    await tester.pumpAndSettle();

    expect(find.text('Schedule Conflict!'), findsOneWidget);
    expect(find.text('Dr. Ali'), findsOneWidget);
    expect(find.text('15/1/2030'), findsOneWidget);
  });
}
