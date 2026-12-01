import 'package:app/features/patient/models/appointment_model.dart';
import 'package:app/features/patient/models/doctor_model.dart';
import 'package:app/features/patient/models/next_slots.dart';
import 'package:app/features/patient/widgets/doctor_list_card.dart';
import 'package:app/features/patient/widgets/elite_carousel.dart';
import 'package:app/features/patient/widgets/patient_appointments_view.dart';
import 'package:app/features/patient/widgets/quick_help_cards.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

final _doctor = DoctorModel.fromJson({
  '_id': 'd1',
  'name': 'Dr. Sana Malik',
  'specialization': 'Cardiologist',
  'experience': 12,
  'consultationFee': 2500,
  'rating': 4.5,
  'numReviews': 8,
  'city': 'Hyderabad',
});

String _ymd(DateTime d) =>
    '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

Future<void> _pump(WidgetTester tester, Widget child) async {
  tester.view.physicalSize = const Size(420, 1400);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  await tester.pumpWidget(MaterialApp(home: Scaffold(body: child)));
  await tester.pump();
}

void main() {
  group('NextSlots', () {
    test('parses times and labels today / tomorrow', () {
      final today = DateTime.now();
      final next = NextSlots.fromJson({
        'date': _ymd(today),
        'slots': [
          {'time': '16:00', 'displayTime': '04:00 PM', 'clinicName': 'City Clinic'},
        ],
        'moreCount': 5,
      })!;
      expect(next.slots.single.displayTime, '04:00 PM');
      expect(next.moreCount, 5);
      expect(next.dayLabel, 'Today');
      expect(NextSlots.fromJson({'date': _ymd(today), 'slots': []}), isNull);
      expect(NextSlots.fromJson(null), isNull);
    });
  });

  group('DoctorListCard', () {
    testWidgets('shows fee, rating and next times; a time books that time', (tester) async {
      String? bookedDate;
      NextSlot? bookedSlot;
      var moreTapped = false;
      final date = _ymd(DateTime.now().add(const Duration(days: 1)));
      await _pump(
        tester,
        DoctorListCard(
          doctor: _doctor,
          nextSlots: NextSlots.fromJson({
            'date': date,
            'slots': [
              {'time': '16:00', 'displayTime': '04:00 PM'},
              {'time': '16:20', 'displayTime': '04:20 PM'},
            ],
            'moreCount': 3,
          }),
          onViewProfile: () {},
          onBook: () => moreTapped = true,
          onBookAt: (d, s) {
            bookedDate = d;
            bookedSlot = s;
          },
        ),
      );

      expect(find.text('Rs 2,500'), findsOneWidget);
      expect(find.text('4.5'), findsOneWidget);
      expect(find.text('Next available · Tomorrow'), findsOneWidget);
      expect(find.text('More'), findsOneWidget);

      await tester.tap(find.byKey(const Key('slot-d1-16:20')));
      expect(bookedDate, date);
      expect(bookedSlot?.time, '16:20');

      await tester.tap(find.text('More'));
      expect(moreTapped, isTrue);
    });

    testWidgets('no free times offers "See days"', (tester) async {
      var tapped = false;
      await _pump(
        tester,
        DoctorListCard(doctor: _doctor, onViewProfile: () {}, onBook: () => tapped = true, onBookAt: (_, _) {}),
      );
      expect(find.text('No free times this week'), findsOneWidget);
      await tester.tap(find.text('See days'));
      expect(tapped, isTrue);
    });
  });

  group('Appointments', () {
    final tomorrow = DateTime.now().add(const Duration(days: 1));
    final appts = [
      AppointmentModel.fromJson({
        '_id': 'a1',
        'doctorName': 'Dr. Sana Malik',
        'clinicName': 'City Clinic',
        'city': 'Hyderabad',
        'appointmentDate': '${_ymd(tomorrow)}T00:00:00.000Z',
        'appointmentTime': '16:00',
        'status': 'confirmed',
      }),
      AppointmentModel.fromJson({
        '_id': 'a2',
        'doctorName': 'Dr. Ali Raza',
        'clinicName': 'Care Clinic',
        'appointmentDate': '2026-01-05T00:00:00.000Z',
        'appointmentTime': '10:00',
        'status': 'completed',
      }),
    ];

    testWidgets('next visit hero plus slim rows; a row opens details', (tester) async {
      await _pump(
        tester,
        PatientAppointmentsView(
          appointments: appts,
          isLoading: false,
          onFindDoctor: () {},
          onViewReceipt: (_) {},
          onViewReport: (_) {},
          onCancel: (_) {},
          onDelete: (_) {},
        ),
      );

      expect(find.byKey(const Key('next-visit-card')), findsOneWidget);
      expect(find.text('Next visit · Tomorrow'), findsOneWidget);
      expect(find.byKey(const Key('next-visit-directions')), findsOneWidget);
      // The hero visit is not repeated as a row under "Upcoming".
      expect(find.byKey(const Key('appt-row-a1')), findsNothing);

      await tester.tap(find.text('Past 1'));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('appt-row-a2')), findsOneWidget);
      expect(find.text('Completed'), findsWidgets);

      await tester.tap(find.byKey(const Key('appt-row-a2')));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('appt-details-sheet')), findsOneWidget);
    });
  });

  testWidgets('top-rated row: rating, next time books that time, Book opens booking', (tester) async {
    String? bookedAt;
    var booked = false;
    final date = _ymd(DateTime.now().add(const Duration(days: 1)));
    await _pump(
      tester,
      EliteCarousel(
        eliteDoctors: [_doctor],
        nextSlots: {
          'd1': NextSlots.fromJson({
            'date': date,
            'slots': [
              {'time': '10:00', 'displayTime': '10:00 AM'},
            ],
          }),
        },
        onViewProfile: (_) {},
        onBookDoctor: (_) => booked = true,
        onBookAt: (_, d, s) => bookedAt = '$d ${s.time}',
      ),
    );
    expect(find.text('Top-rated doctors'), findsOneWidget);
    expect(find.text('4.5'), findsOneWidget);
    expect(find.text('Rs 2,500'), findsOneWidget);
    expect(find.text('Next: Tomorrow, 10:00 AM'), findsOneWidget);
    await tester.tap(find.byKey(const Key('top-slot-d1')));
    expect(bookedAt, '$date 10:00');
    await tester.tap(find.byKey(const Key('top-book-d1')));
    expect(booked, isTrue);
    expect(tester.takeException(), isNull);
  });

  testWidgets('quick help is one row of four shortcuts', (tester) async {
    final taps = <String>[];
    await _pump(
      tester,
      QuickHelpCards(
        onAskAllDoctors: () => taps.add('ask'),
        onChatWithDoctor: () => taps.add('chat'),
        onLiveTeleconsult: () => taps.add('video'),
      ),
    );
    expect(find.text('Get help fast'), findsOneWidget);
    await tester.tap(find.byKey(const Key('qh-ask-all')));
    await tester.tap(find.byKey(const Key('qh-chat')));
    await tester.tap(find.byKey(const Key('qh-video')));
    expect(taps, ['ask', 'chat', 'video']);

    await tester.tap(find.byKey(const Key('qh-how')));
    await tester.pumpAndSettle();
    expect(find.text('How DocLink works'), findsOneWidget);
  });
}
