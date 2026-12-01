import 'dart:convert';

import 'package:app/features/auth/doctor_signup_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'support/fakes.dart';

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 50));
  await tester.pump(const Duration(milliseconds: 400));
}

Future<void> _pick(WidgetTester tester, String dropdownKey, String item) async {
  await tester.ensureVisible(find.byKey(Key(dropdownKey)));
  await tester.tap(find.byKey(Key(dropdownKey)));
  await _settle(tester);
  await tester.tap(find.text(item).last);
  await _settle(tester);
}

void main() {
  testWidgets('doctor sign-up: short steps, formatting, checks with the server, then registers', (tester) async {
    tester.view.physicalSize = const Size(420, 2400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    var emailTaken = true;
    FormData? sent;
    final adapter = FakeAdapter((o) {
      if (o.path == '/doctor/validate') {
        final taken = emailTaken && o.queryParameters.containsKey('email');
        return jsonReply(200, {
          'success': true,
          'valid': !taken,
          'errors': taken ? {'email': 'An account with this email sa****@example.com already exists as a doctor.'} : {},
        });
      }
      if (o.path == '/doctor/signup') {
        sent = o.data as FormData;
        return jsonReply(201, {'success': true, 'message': 'Registration successful!'});
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final c = testContainer(adapter: adapter);
    addTearDown(c.dispose);

    final router = GoRouter(initialLocation: '/doctor/signup', routes: [
      GoRoute(path: '/doctor/signup', builder: (_, _) => const DoctorSignupScreen()),
      GoRoute(path: '/doctor/pending', builder: (_, _) => const Scaffold(body: Text('PENDING SCREEN'))),
      GoRoute(path: '/doctor/login', builder: (_, _) => const Scaffold(body: Text('LOGIN'))),
    ]);
    await tester.pumpWidget(UncontrolledProviderScope(container: c, child: MaterialApp.router(routerConfig: router)));
    await _settle(tester);

    Future<void> next() async {
      await tester.tap(find.byKey(const Key('ds-next')));
      await _settle(tester);
    }

    // Step 1: account. Empty is refused before any request.
    expect(find.text('Create your account'), findsOneWidget);
    await next();
    expect(find.text('Enter your full name.'), findsOneWidget);
    expect(adapter.requests, isEmpty);

    await tester.enterText(find.byKey(const Key('ds-name')), 'Sana Malik');
    await tester.enterText(find.byKey(const Key('ds-email')), 'sana@example.com');
    await tester.enterText(find.byKey(const Key('ds-phone')), '03001234567');
    expect(find.text('0300 1234567'), findsOneWidget); // formatted as typed
    await tester.enterText(find.byKey(const Key('ds-password')), 'Secure123');

    await next(); // email taken
    expect(find.textContaining('already exists as a doctor'), findsOneWidget);
    emailTaken = false;
    await next();

    // Step 2: about you.
    expect(find.text('About you'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('ds-cnic')), '4210112345671');
    expect(find.text('42101-1234567-1'), findsOneWidget);
    await tester.tap(find.byKey(const Key('ds-gender-female')));
    await _pick(tester, 'ds-dob-day', '14');
    await _pick(tester, 'ds-dob-month', 'Mar');
    await _pick(tester, 'ds-dob-year', '1988');
    await next();

    // Step 3: practice.
    expect(find.text('Your practice'), findsOneWidget);
    await tester.tap(find.byKey(const Key('ds-spec-Dermatology')));
    await tester.enterText(find.byKey(const Key('ds-experience')), '8');
    await next();
    expect(find.textContaining('one is enough'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('ds-pmdcNumber')), '12345-p');
    await next();

    // Step 4: clinic.
    expect(find.text('Your clinic'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('ds-clinicName')), 'Skin Care Clinic');
    await tester.enterText(find.byKey(const Key('ds-city')), 'Karachi');
    await tester.enterText(find.byKey(const Key('ds-address')), 'Main Road, Clifton');
    await tester.enterText(find.byKey(const Key('ds-consultationFee')), '300');
    await next();
    expect(find.text('The minimum fee is Rs. 500.'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('ds-consultationFee')), '2000');
    await next();

    // Step 5: hours — Mon–Sat mornings by default; add evenings, drop Saturday.
    expect(find.text('Your hours'), findsOneWidget);
    await tester.tap(find.byKey(const Key('ds-session-evening')));
    await tester.tap(find.byKey(const Key('ds-day-saturday')));
    await tester.pump();
    await next();

    // Step 6: review — terms required.
    expect(find.text('Check and submit'), findsOneWidget);
    await next();
    expect(sent, isNull);
    await tester.tap(find.byKey(const Key('ds-terms')));
    await tester.pump();
    await next();

    expect(sent, isNotNull);
    final fields = Map.fromEntries(sent!.fields);
    expect(fields['phone'], '03001234567');
    expect(fields['cnic'], '4210112345671');
    expect(fields['dob'], '1988-03-14');
    expect(fields['gender'], 'female');
    expect(fields['pmdcNumber'], '12345-P');
    expect(fields['specialization'], 'Dermatology');
    final timings = jsonDecode(fields['timings']!) as Map<String, dynamic>;
    expect(timings['monday']['blocks']['evening']['enabled'], isTrue);
    expect(timings['saturday']['isAvailable'], isFalse);
    expect(find.text('PENDING SCREEN'), findsOneWidget);
  });
}
