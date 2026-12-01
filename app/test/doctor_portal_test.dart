import 'dart:convert';

import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/features/doctor/data/doctor_models.dart';
import 'package:app/features/doctor/doctor_appointments_screen.dart';
import 'package:app/features/doctor/doctor_assistants_screen.dart';
import 'package:app/features/doctor/doctor_chat_thread_screen.dart';
import 'package:app/features/doctor/doctor_clinics_screen.dart';
import 'package:app/features/doctor/doctor_home_screen.dart';
import 'package:app/features/doctor/doctor_inbox_screen.dart';
import 'package:app/features/doctor/doctor_profile_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

Map<String, dynamic> _body(RequestOptions o) =>
    o.data is String ? jsonDecode(o.data as String) as Map<String, dynamic> : Map<String, dynamic>.from(o.data as Map);

String _today() {
  final n = DateTime.now();
  return DateTime.utc(n.year, n.month, n.day).toIso8601String();
}

final _profile = {
  '_id': 'doc1',
  'name': 'Sana Malik',
  'email': 'sana@example.com',
  'phone': '03001234567',
  'specialization': 'Dermatologist',
  'experience': 8,
  'bio': 'Skin specialist.',
  'emergencyAvailableNow': false,
  'clinics': [
    {
      '_id': 'c1',
      'clinicName': 'Skin Care Clinic',
      'address': 'Main Road',
      'city': 'Karachi',
      'consultationFee': 2000,
      'visitDuration': 15,
      'timings': {
        'monday': {'start': '09:00', 'end': '17:00', 'isAvailable': true},
        'sunday': {'start': '', 'end': '', 'isAvailable': false},
      },
    },
    {'_id': 'c2', 'clinicName': 'Old Clinic', 'isDeleted': true},
  ],
};

Map<String, dynamic> _appointment(String id, String status, {String name = 'Ayesha Khan', bool urgent = false}) => {
      '_id': id,
      'patientName': name,
      'patientPhone': '03111234567',
      'patientEmail': 'ayesha@example.com',
      'patientId': {'_id': 'p-$id', 'name': name, 'gender': 'female', 'dateOfBirth': '1990-05-01'},
      'preferredDate': _today(),
      'preferredTime': '10:30 AM',
      'status': status,
      'consultationFee': 2000,
      'notes': 'Rash on arm',
      'isUrgent': urgent,
    };

Future<ProviderContainer> _doctor(WidgetTester tester, FakeAdapter adapter) async {
  tester.view.physicalSize = const Size(420, 1600);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  final container = testContainer(
    adapter: adapter,
    storage: MemoryTokenStorage(const StoredSession(token: 'jwt', role: 'doctor', user: {'name': 'Sana Malik'})),
  );
  addTearDown(container.dispose);
  await container.read(sessionProvider.notifier).restore();
  return container;
}

Future<void> _pump(WidgetTester tester, ProviderContainer c, Widget screen) async {
  await tester.pumpWidget(UncontrolledProviderScope(container: c, child: MaterialApp(home: screen)));
  await _settle(tester);
}

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 50));
  await tester.pump(const Duration(milliseconds: 400));
  await tester.pump(const Duration(milliseconds: 400));
}

ResponseBody _ok(Object data, {String? message}) => jsonReply(200, {'success': true, 'data': data, 'message': ?message});

void main() {
  testWidgets('home shows real numbers and accepts a pending request', (tester) async {
    final adapter = FakeAdapter((o) {
      switch (o.path) {
        case '/doctor/profile':
          return _ok(_profile);
        case '/doctor/dashboard-stats':
          return _ok({
            'stats': {
              'totalAppointments': 9,
              'pendingAppointments': 1,
              'confirmedAppointments': 1,
              'completedAppointments': 7,
              'totalPatients': 6,
              'totalEarnings': 14000,
              'monthlyAnalytics': [
                {'month': 'Jun', 'visits': 3, 'revenue': 6000},
              ],
              'popularSlots': [],
            },
          });
        case '/doctor/appointments':
          return _ok([
            _appointment('a1', 'pending', urgent: true),
            _appointment('a2', 'confirmed', name: 'Bilal Ahmed'),
          ]);
        case '/clinic/queue':
          return _ok({
            'entries': [],
            'notCheckedIn': [],
            'stats': {'waiting': 2, 'done': 3, 'nowServingToken': 4, 'estimatedClearMinutes': 20},
          });
        case '/doctor/chats':
          return _ok([
            {'threadId': 't1', 'unreadCount': 3, 'patientMask': {'age': 30, 'gender': 'male'}},
          ]);
        case '/doctor/questions':
          return _ok([]);
        case '/doctor/appointments/a1/status':
          return _ok({}, message: 'Appointment confirmed');
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorHomeScreen());

    expect(find.text('Dr. Sana Malik'), findsOneWidget);
    expect(find.text('Rs. 14,000'), findsOneWidget);
    expect(find.text('#4'), findsOneWidget);
    expect(find.text('2 waiting · 3 seen · ~20 min left'), findsOneWidget);
    expect(find.text('Bilal Ahmed'), findsOneWidget); // today's schedule
    expect(find.text('3'), findsWidgets); // unread chats

    await tester.ensureVisible(find.text('Accept'));
    await tester.tap(find.text('Accept'));
    await _settle(tester);
    final put = adapter.requests.firstWhere((r) => r.path == '/doctor/appointments/a1/status');
    expect(_body(put)['status'], 'confirmed');
    expect(find.text('Appointment confirmed'), findsOneWidget);
  });

  testWidgets('home shows an error, never sample data, when the server fails', (tester) async {
    final adapter = FakeAdapter((o) => jsonReply(500, {'success': false, 'message': 'Failed to fetch dashboard stats'}));
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorHomeScreen());
    expect(find.text('Could not load'), findsOneWidget);
    expect(find.textContaining('Ahmad'), findsNothing);
  });

  testWidgets('appointments: decline asks a reason, complete writes a prescription', (tester) async {
    final adapter = FakeAdapter((o) {
      if (o.path == '/doctor/appointments') {
        return _ok([_appointment('a1', 'pending'), _appointment('a2', 'confirmed', name: 'Bilal Ahmed')]);
      }
      if (o.path.endsWith('/status')) return _ok({}, message: 'Done');
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorAppointmentsScreen());

    expect(find.text('Ayesha Khan'), findsOneWidget);
    expect(find.text('Bilal Ahmed'), findsOneWidget);

    await tester.tap(find.text('Pending 1'));
    await tester.pump();
    expect(find.text('Bilal Ahmed'), findsNothing);

    await tester.tap(find.text('Decline'));
    await _settle(tester);
    await tester.enterText(find.byKey(const Key('reason-field')), 'Fully booked today');
    await tester.tap(find.widgetWithText(FilledButton, 'Decline'));
    await _settle(tester);
    final decline = adapter.requests.firstWhere((r) => r.path == '/doctor/appointments/a1/status');
    expect(_body(decline), {'status': 'rejected', 'cancellationReason': 'Fully booked today'});

    await tester.ensureVisible(find.text('Confirmed 1'));
    await tester.pump();
    await tester.tap(find.text('Confirmed 1'));
    await tester.pump();
    await tester.tap(find.text('Complete'));
    await _settle(tester);
    await tester.enterText(find.byKey(const Key('rx-diagnosis')), 'Contact dermatitis');
    await tester.enterText(find.byKey(const Key('rx-med-0')), 'Hydrocortisone cream');
    await tester.ensureVisible(find.byKey(const Key('rx-submit')));
    await tester.tap(find.byKey(const Key('rx-submit')));
    await _settle(tester);
    final complete = adapter.requests.firstWhere((r) => r.path == '/doctor/appointments/a2/status');
    final body = _body(complete);
    expect(body['status'], 'completed');
    expect(body['prescription']['diagnosis'], 'Contact dermatitis');
    expect(body['prescription']['medicines'][0]['name'], 'Hydrocortisone cream');
    expect(body['prescription']['medicines'][0]['timing'], 'After Food');
  });

  testWidgets('inbox answers an open board question', (tester) async {
    final adapter = FakeAdapter((o) {
      switch (o.path) {
        case '/doctor/chats':
          return _ok([]);
        case '/doctor/questions':
          return _ok([
            {
              'questionId': 'q1',
              'title': 'Itchy skin at night',
              'body': 'It gets worse after showers.',
              'status': 'open',
              'answerCount': 0,
              'patientMask': {'age': 25, 'gender': 'female'},
            },
          ]);
        case '/doctor/questions/my-answers':
          return _ok([]);
        case '/doctor/questions/q1/answer':
          return jsonReply(201, {'success': true, 'data': {}});
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorInboxScreen(initialTab: 'questions'));

    expect(find.text('Itchy skin at night'), findsOneWidget);
    expect(find.text('25 yrs · Female'), findsOneWidget);
    await tester.tap(find.text('Itchy skin at night'));
    await _settle(tester);
    await tester.enterText(find.byKey(const Key('answer-field')), 'Use a fragrance-free moisturiser.');
    await tester.pump();
    await tester.tap(find.byKey(const Key('answer-send')));
    await _settle(tester);
    final post = adapter.requests.firstWhere((r) => r.path == '/doctor/questions/q1/answer');
    expect(_body(post)['body'], 'Use a fragrance-free moisturiser.');
  });

  testWidgets('chat thread sends a structured medical reply', (tester) async {
    final adapter = FakeAdapter((o) {
      if (o.path == '/doctor/chats/t1' && o.method == 'GET') {
        return _ok({
          'threadId': 't1',
          'status': 'open',
          'patientMask': {'age': 30, 'gender': 'male'},
          'messages': [
            {'id': 'm1', 'senderRole': 'patient', 'text': 'I have a fever.', 'createdAt': '2030-01-15T09:00:00Z'},
          ],
        });
      }
      if (o.path == '/doctor/chats/t1/messages') return jsonReply(201, {'success': true, 'data': {}});
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorChatThreadScreen(threadId: 't1', mask: PatientMask(30, 'male')));

    expect(find.text('I have a fever.'), findsOneWidget);
    await tester.tap(find.byTooltip('Medical reply'));
    await _settle(tester);
    await tester.enterText(find.byKey(const Key('mr-diagnosis')), 'Viral fever');
    await tester.ensureVisible(find.byKey(const Key('mr-send')));
    await tester.tap(find.byKey(const Key('mr-send')));
    await _settle(tester);
    final post = adapter.requests.firstWhere((r) => r.path == '/doctor/chats/t1/messages');
    expect(_body(post)['medicalReply']['diagnosis'], 'Viral fever');
    expect(_body(post)['medicalReply']['medications'], isEmpty);
  });

  testWidgets('assistants: validates and creates a login', (tester) async {
    final adapter = FakeAdapter((o) {
      if (o.path == '/clinic/assistants' && o.method == 'GET') {
        return jsonReply(200, {
          'success': true,
          'data': [
            {'_id': 's1', 'name': 'Hina', 'email': 'hina@example.com', 'isActive': true},
          ],
          'limit': 3,
        });
      }
      if (o.path == '/clinic/assistants' && o.method == 'POST') {
        return jsonReply(201, {'success': true, 'message': 'Assistant created.'});
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorAssistantsScreen());

    expect(find.text('Hina'), findsOneWidget);
    expect(find.text('1 of 3 assistants'), findsOneWidget);
    await tester.tap(find.text('Add assistant'));
    await _settle(tester);
    await tester.tap(find.byKey(const Key('as-save')));
    await tester.pump();
    expect(find.text('Name is required.'), findsOneWidget);
    expect(adapter.requests.any((r) => r.method == 'POST'), isFalse);

    await tester.enterText(find.byKey(const Key('as-name')), 'Usman');
    await tester.enterText(find.byKey(const Key('as-email')), 'usman@example.com');
    await tester.enterText(find.byKey(const Key('as-password')), 'temp1234');
    await tester.tap(find.byKey(const Key('as-save')));
    await _settle(tester);
    final post = adapter.requests.firstWhere((r) => r.method == 'POST');
    expect(_body(post)['email'], 'usman@example.com');
    expect(find.text('Assistant created.'), findsOneWidget);
  });

  testWidgets('profile save asks for the email code before saving', (tester) async {
    final adapter = FakeAdapter((o) {
      switch (o.path) {
        case '/doctor/profile':
          return o.method == 'GET' ? _ok(_profile) : _ok({}, message: 'Profile updated successfully');
        case '/doctor/send-verification-otp':
          return _ok({}, message: 'Verification code sent to your registered email');
        case '/doctor/verify-profile-otp':
          return _ok({});
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorProfileScreen());

    await tester.enterText(find.byKey(const Key('pf-bio')), 'Skin and hair specialist.');
    await tester.ensureVisible(find.byKey(const Key('pf-save')));
    await tester.tap(find.byKey(const Key('pf-save')));
    await _settle(tester);
    expect(adapter.requests.any((r) => r.path == '/doctor/profile' && r.method == 'PUT'), isFalse);
    expect(find.text('Verification code sent to your registered email'), findsOneWidget);

    await tester.enterText(find.byKey(const Key('code-field')), '123456');
    await tester.tap(find.byKey(const Key('code-submit')));
    await _settle(tester);
    expect(_body(adapter.requests.firstWhere((r) => r.path == '/doctor/verify-profile-otp'))['otp'], '123456');
    final put = adapter.requests.firstWhere((r) => r.path == '/doctor/profile' && r.method == 'PUT');
    expect(_body(put), {'bio': 'Skin and hair specialist.'});
  });

  testWidgets('clinics show real timings and hide removed clinics', (tester) async {
    final adapter = FakeAdapter((o) => o.path == '/doctor/profile' ? _ok(_profile) : jsonReply(404, {'success': false}));
    final c = await _doctor(tester, adapter);
    await _pump(tester, c, const DoctorClinicsScreen());
    expect(find.text('Skin Care Clinic'), findsOneWidget);
    expect(find.text('Old Clinic'), findsNothing);
    expect(find.text('9:00 AM – 5:00 PM'), findsOneWidget);
    expect(find.text('Rs. 2,000'), findsOneWidget);
    expect(find.text('Closed'), findsWidgets);
  });
}
