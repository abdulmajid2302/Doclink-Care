import 'dart:io';

import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/core/theme/app_responsive.dart';
import 'package:app/features/patient/patient_dashboard.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

const _patient = {
  '_id': 'p1',
  'name': 'Ayesha Khan',
  'email': 'ayesha@example.com',
  'phone': '03001234567',
  'gender': 'female',
  'bloodGroup': 'O+',
};

Map<String, dynamic> _doctor(String id, String name, String specialization) => {
      '_id': id,
      'name': name,
      'specialization': specialization,
      'city': 'Hyderabad',
      'consultationFee': 1500,
      'rating': 4.6,
      'isApproved': true,
    };

final _appointment = {
  '_id': 'a1',
  'doctorId': 'd1',
  'doctorName': 'Dr. Sana Malik',
  'specialization': 'Cardiologist',
  'consultationFee': 1500,
  'preferredDate': '2030-01-15T00:00:00.000Z',
  'preferredTime': '10:30 AM',
  'clinicName': 'City Clinic',
  'status': 'pending',
};

/// A backend that answers like the real one for the calls the dashboard makes.
FakeAdapter _backend({bool down = false, List<String>? calls}) {
  return FakeAdapter((o) {
    calls?.add('${o.method} ${o.path}');
    if (down) {
      throw DioException.connectionError(
        requestOptions: o,
        reason: 'refused',
        error: const SocketException('refused'),
      );
    }
    switch (o.path) {
      case '/doctor/approved':
        return jsonReply(200, {
          'success': true,
          'data': [
            _doctor('d1', 'Dr. Sana Malik', 'Cardiologist'),
            _doctor('d2', 'Dr. Bilal Ahmed', 'Dermatologist'),
          ],
        });
      case '/doctor/top-rated':
        return jsonReply(200, {
          'success': true,
          'data': [_doctor('d1', 'Dr. Sana Malik', 'Cardiologist')],
        });
      case '/patient/appointments':
        return jsonReply(200, {
          'success': true,
          'data': [_appointment],
        });
      case '/patient/profile':
        return jsonReply(200, {'success': true, 'data': _patient});
      case '/patient/sessions':
        return jsonReply(200, {
          'success': true,
          'data': [
            {
              'id': 's1',
              'deviceLabel': 'DocLink Android app',
              'ip': '10.0.0.2',
              'lastActiveAt': DateTime.now().toUtc().toIso8601String(),
              'isCurrent': true,
            },
          ],
        });
    }
    return jsonReply(404, {'success': false, 'message': 'Endpoint not found'});
  });
}

Future<ProviderContainer> _pump(
  WidgetTester tester, {
  required FakeAdapter adapter,
  bool signedIn = false,
}) async {
  // Under 1024px so the dashboard keeps its mobile tabs + drawer, which is
  // what these tests navigate with (the desktop sidebar is browser-verified).
  tester.view.physicalSize = const Size(900, 900);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);

  final container = testContainer(
    adapter: adapter,
    storage: MemoryTokenStorage(
      signedIn
          ? const StoredSession(token: 'jwt', role: 'patient', user: _patient)
          : null,
    ),
  );
  addTearDown(container.dispose);
  await container.read(sessionProvider.notifier).restore();

  await tester.pumpWidget(
    UncontrolledProviderScope(
      container: container,
      // The real app wraps every route in AppResponsiveShell.
      child: const MaterialApp(
        home: AppResponsiveShell(child: PatientDashboard()),
      ),
    ),
  );
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 50));
  return container;
}

void main() {
  testWidgets('signed-in patient sees backend doctors, appointments and profile',
      (tester) async {
    final calls = <String>[];
    await _pump(tester, adapter: _backend(calls: calls), signedIn: true);

    expect(tester.takeException(), isNull);
    expect(calls, contains('GET /doctor/approved'));
    expect(calls, contains('GET /patient/appointments'));

    await tester.tap(find.text('FIND DOCTORS'));
    await tester.pump();
    expect(find.text('MEDICAL DIRECTORY'), findsOneWidget);
    expect(find.textContaining('Sana Malik'), findsWidgets);
    expect(find.textContaining('Bilal Ahmed'), findsWidgets);

    // Signed-in patients get Appointments and Profile instead of Elite (as on the web).
    expect(find.text('ELITE'), findsNothing);

    await tester.tap(find.text('APPOINTMENTS'));
    await tester.pump();
    expect(find.text('Upcoming visits, requests and your medical history.'), findsOneWidget);
    // Slim row first; tapping it opens the full card in a sheet.
    expect(find.text('Requested'), findsOneWidget);
    await tester.tap(find.text('Requested'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('AWAITING DOCTOR ACCEPTANCE'), findsOneWidget);
    expect(find.text('15 Jan 2030'), findsOneWidget);
    expect(find.text('DR. SANA MALIK'), findsOneWidget);
    expect(find.text('PENDING'), findsWidgets);
    await tester.tapAt(const Offset(20, 20)); // close the sheet
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    await tester.tap(find.text('PROFILE'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));
    expect(find.text('FULL NAME'), findsOneWidget);
    // The profile shows the account, not placeholder identities.
    expect(find.text('AYESHA KHAN'), findsOneWidget);
    expect(find.text('ayesha@example.com'), findsWidgets);
    expect(find.text('SAVE PROFILE CHANGES'), findsOneWidget);
    // Active devices come from the backend's session list.
    expect(calls, contains('GET /patient/sessions'));
    expect(find.text('DocLink Android app'), findsOneWidget);
    expect(find.text('THIS DEVICE'), findsOneWidget);
    expect(find.textContaining('Majid Iqbal'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('guest browses doctors but must sign in for bookings and profile',
      (tester) async {
    final calls = <String>[];
    await _pump(tester, adapter: _backend(calls: calls));

    // Guests never call the authenticated appointments endpoint.
    expect(calls, isNot(contains('GET /patient/appointments')));

    await tester.tap(find.text('FIND DOCTORS'));
    await tester.pump();
    expect(find.textContaining('Sana Malik'), findsWidgets);

    // Guest tabs are Home, Doctors and Elite only (as on the web).
    expect(find.text('ELITE'), findsOneWidget);
    expect(find.text('APPOINTMENTS'), findsNothing);
    expect(find.text('PROFILE'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('unreachable backend shows an error with retry, never sample data',
      (tester) async {
    final adapter = _backend(down: true);
    await _pump(tester, adapter: adapter, signedIn: true);

    await tester.tap(find.text('FIND DOCTORS'));
    await tester.pump();
    expect(find.text('Connection problem'), findsOneWidget);
    expect(find.text('Try Again'), findsOneWidget);
    expect(find.text('BOOK NOW'), findsNothing);

    await tester.tap(find.text('APPOINTMENTS'));
    await tester.pump();
    expect(find.text('Connection problem'), findsOneWidget);

    // The backend comes back: retry loads the real list.
    adapter.handler = _backend().handler;
    await tester.tap(find.text('FIND DOCTORS'));
    await tester.pump();
    await tester.tap(find.text('Try Again'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));
    expect(find.text('Connection problem'), findsNothing);
    expect(find.textContaining('Sana Malik'), findsWidgets);
    expect(tester.takeException(), isNull);
  });
}
