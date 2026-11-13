import 'dart:convert';

import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/features/assistant/assistant_appointments_view.dart';
import 'package:app/features/assistant/assistant_patients_view.dart';
import 'package:app/features/assistant/assistant_walk_in_view.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

Map<String, dynamic> _body(RequestOptions o) =>
    o.data is String ? jsonDecode(o.data as String) as Map<String, dynamic> : Map<String, dynamic>.from(o.data as Map);

String _todayKey() {
  final n = DateTime.now();
  return '${n.year}-${n.month.toString().padLeft(2, '0')}-${n.day.toString().padLeft(2, '0')}';
}

Future<ProviderContainer> _desk(WidgetTester tester, FakeAdapter adapter) async {
  tester.view.physicalSize = const Size(420, 1600);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  final c = testContainer(
    adapter: adapter,
    storage: MemoryTokenStorage(const StoredSession(token: 'jwt', role: 'assistant', user: {'name': 'Desk'})),
  );
  addTearDown(c.dispose);
  await c.read(sessionProvider.notifier).restore();
  return c;
}

Future<void> _pump(WidgetTester tester, ProviderContainer c, Widget body) async {
  await tester.pumpWidget(UncontrolledProviderScope(container: c, child: MaterialApp(home: Scaffold(body: body))));
  await _settle(tester);
}

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 50));
  await tester.pump(const Duration(milliseconds: 400));
}

void main() {
  testWidgets('walk-in: validates, books a free slot and shows the result', (tester) async {
    final adapter = FakeAdapter((o) {
      if (o.path == '/clinic/assistant/slots') {
        return jsonReply(200, {
          'success': true,
          'data': [
            {
              'date': _todayKey(),
              'day': 'Monday',
              'slots': [
                {'time': '10:00', 'displayTime': '10:00 AM', 'clinicId': 'c1', 'clinicName': 'Skin Care', 'isBooked': true},
                {'time': '10:20', 'displayTime': '10:20 AM', 'clinicId': 'c1', 'clinicName': 'Skin Care', 'isBooked': false},
              ],
            },
          ],
          'clinics': [
            {'clinicId': 'c1', 'clinicName': 'Skin Care', 'city': 'Karachi'},
          ],
        });
      }
      if (o.path == '/clinic/assistant/walk-in') {
        return jsonReply(201, {
          'success': true,
          'message': 'Patient registered and booked at 10:20 AM',
          'isExisting': false,
          'data': {
            'patient': {'name': 'Omar Raza', 'phone': '03001234567', 'tempPassword': 'Tmp-4821'},
            'appointment': {'time': '10:20 AM', 'clinicName': 'Skin Care', 'duration': 20},
          },
        });
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _desk(tester, adapter);
    await _pump(tester, c, const AssistantWalkInView());

    expect(find.text('1 free'), findsOneWidget);
    await tester.ensureVisible(find.byKey(const Key('wi-book')));
    await tester.tap(find.byKey(const Key('wi-book')));
    await tester.pump();
    expect(find.text('Patient name is required.'), findsOneWidget);
    expect(adapter.requests.any((r) => r.method == 'POST'), isFalse);

    await tester.enterText(find.byKey(const Key('wi-name')), 'Omar Raza');
    await tester.enterText(find.byKey(const Key('wi-phone')), '03001234567');
    await tester.tap(find.text('10:20 AM'));
    await tester.pump();
    await tester.ensureVisible(find.byKey(const Key('wi-book')));
    await tester.tap(find.byKey(const Key('wi-book')));
    await _settle(tester);

    final post = adapter.requests.firstWhere((r) => r.path == '/clinic/assistant/walk-in');
    final body = _body(post);
    expect(body['name'], 'Omar Raza');
    expect(body['date'], _todayKey());
    expect(body['time'], '10:20');
    expect(body['clinicId'], 'c1');
    expect(find.text('Patient registered and booked at 10:20 AM'), findsOneWidget);
    expect(find.text('Tmp-4821'), findsOneWidget);
  });

  testWidgets('appointments: confirms a request and checks a patient in', (tester) async {
    final n = DateTime.now();
    final today = DateTime.utc(n.year, n.month, n.day).toIso8601String();
    final adapter = FakeAdapter((o) {
      if (o.path == '/clinic/assistant/appointments') {
        return jsonReply(200, {
          'success': true,
          'data': [
            {'_id': 'a1', 'patientName': 'Sara Ali', 'status': 'pending', 'preferredDate': today, 'preferredTime': '11:00 AM'},
            {'_id': 'a2', 'patientName': 'Bilal Ahmed', 'status': 'confirmed', 'preferredDate': today, 'preferredTime': '10:00 AM'},
          ],
        });
      }
      if (o.path == '/clinic/assistant/appointments/a1/status') {
        return jsonReply(200, {'success': true, 'message': 'Appointment confirmed'});
      }
      if (o.path == '/clinic/queue/a2/check-in') {
        return jsonReply(200, {'success': true, 'message': 'Checked in. Token 5.'});
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = await _desk(tester, adapter);
    await _pump(tester, c, const AssistantAppointmentsView());

    expect(find.text('Sara Ali'), findsOneWidget);
    expect(find.text('Bilal Ahmed'), findsOneWidget);

    await tester.tap(find.text('Confirm'));
    await _settle(tester);
    expect(_body(adapter.requests.firstWhere((r) => r.path.endsWith('/a1/status')))['status'], 'confirmed');

    await tester.tap(find.text('Arrived · token'));
    await _settle(tester);
    expect(adapter.requests.any((r) => r.path == '/clinic/queue/a2/check-in'), isTrue);
    expect(find.text('Checked in. Token 5.'), findsOneWidget);
  });

  testWidgets('patients: lists and searches the register', (tester) async {
    final adapter = FakeAdapter((o) => jsonReply(200, {
          'success': true,
          'data': [
            {'_id': 'p1', 'name': 'Omar Raza', 'phone': '03001234567', 'gender': 'male'},
            {'_id': 'p2', 'name': 'Hina Shah', 'phone': '03211234567', 'gender': 'female'},
          ],
        }));
    final c = await _desk(tester, adapter);
    await _pump(tester, c, const AssistantPatientsView());
    expect(find.text('2 registered'), findsOneWidget);
    await tester.enterText(find.byType(TextField), '0321');
    await tester.pump();
    expect(find.text('Omar Raza'), findsNothing);
    expect(find.text('Hina Shah'), findsOneWidget);
  });
}
