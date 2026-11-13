import 'package:app/core/auth/session.dart';
import 'package:app/features/auth/patient_login_screen.dart';
import 'package:app/features/auth/patient_signup_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'support/fakes.dart';

Future<ProviderContainer> _pump(
  WidgetTester tester,
  FakeAdapter adapter,
  Widget screen,
) async {
  tester.view.physicalSize = const Size(375, 900);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);

  final container = testContainer(adapter: adapter);
  addTearDown(container.dispose);
  await container.read(sessionProvider.notifier).restore();

  final router = GoRouter(
    initialLocation: '/start',
    routes: [
      GoRoute(path: '/start', builder: (_, _) => screen),
      GoRoute(path: '/patient', builder: (_, _) => const Scaffold(body: Text('DASHBOARD'))),
      GoRoute(path: '/patient/login', builder: (_, _) => const Scaffold(body: Text('LOGIN'))),
      GoRoute(path: '/patient/signup', builder: (_, _) => const Scaffold(body: Text('SIGNUP'))),
      GoRoute(path: '/forgot-password', builder: (_, _) => const Scaffold(body: Text('FORGOT'))),
    ],
  );
  await tester.pumpWidget(
    UncontrolledProviderScope(
      container: container,
      child: MaterialApp.router(routerConfig: router),
    ),
  );
  await tester.pump();
  return container;
}

void main() {
  testWidgets('login shows the web validation messages and never calls the API',
      (tester) async {
    final adapter = FakeAdapter((o) => jsonReply(200, {'success': true}));
    await _pump(tester, adapter, const PatientLoginScreen());

    expect(find.text('SECURE HEALTHCARE GATEWAY'), findsOneWidget);
    await tester.tap(find.text('SIGN IN'));
    await tester.pump();
    expect(find.text('Email address is required'), findsOneWidget);
    expect(find.text('Password is required'), findsOneWidget);

    await tester.enterText(find.byType(TextField).first, 'not-an-email');
    await tester.enterText(find.byType(TextField).last, '123');
    await tester.tap(find.text('SIGN IN'));
    await tester.pump();
    expect(find.text('Please enter a valid email address'), findsOneWidget);
    expect(find.text('Password must be at least 6 characters'), findsOneWidget);
    expect(adapter.requests, isEmpty);
    expect(tester.takeException(), isNull);
  });

  testWidgets('login shows the server message for wrong credentials', (tester) async {
    final adapter = FakeAdapter((o) =>
        jsonReply(401, {'success': false, 'message': 'Invalid email or password'}));
    final container = await _pump(tester, adapter, const PatientLoginScreen());

    await tester.enterText(find.byType(TextField).first, 'a@example.com');
    await tester.enterText(find.byType(TextField).last, 'wrongpass');
    await tester.tap(find.text('SIGN IN'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));

    expect(find.text('Invalid email or password'), findsOneWidget);
    expect(container.read(sessionProvider).isSignedIn, isFalse);
  });

  testWidgets('login signs in and opens the dashboard', (tester) async {
    final adapter = FakeAdapter((o) => jsonReply(200, {
          'success': true,
          'token': 'jwt',
          'data': {'_id': 'p1', 'name': 'Ayesha', 'email': 'a@example.com'},
        }));
    final container = await _pump(tester, adapter, const PatientLoginScreen());

    await tester.enterText(find.byType(TextField).first, 'a@example.com');
    await tester.enterText(find.byType(TextField).last, 'secret123');
    await tester.tap(find.text('SIGN IN'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump(const Duration(milliseconds: 400));

    expect(container.read(sessionProvider).isSignedIn, isTrue);
    expect(find.text('DASHBOARD'), findsOneWidget);
  });

  testWidgets('signup applies the web rules before calling the API', (tester) async {
    final adapter = FakeAdapter((o) => jsonReply(200, {'success': true}));
    await _pump(tester, adapter, const PatientSignupScreen());

    expect(find.text('CREATE YOUR HEALTHCARE PROFILE'), findsOneWidget);
    final fields = find.byType(TextField);

    await tester.ensureVisible(find.text('CREATE ACCOUNT'));
    await tester.tap(find.text('CREATE ACCOUNT'));
    await tester.pump();
    expect(find.text('Name must be at least 2 characters'), findsOneWidget);

    await tester.enterText(fields.at(0), 'Ayesha Khan');
    await tester.enterText(fields.at(1), '0300123');
    await tester.enterText(fields.at(2), 'a@example.com');
    await tester.enterText(fields.at(3), 'Secret123!');
    await tester.enterText(fields.at(4), 'Secret123!');
    await tester.pump();
    expect(find.text('STRONG'), findsOneWidget);

    await tester.ensureVisible(find.text('CREATE ACCOUNT'));
    await tester.tap(find.text('CREATE ACCOUNT'));
    await tester.pump();
    expect(
      find.text('Please enter a complete 11-digit Pakistani phone number starting with 0'),
      findsOneWidget,
    );
    expect(adapter.requests, isEmpty);
    expect(tester.takeException(), isNull);
  });

  testWidgets('signup creates the account and signs the patient in', (tester) async {
    final adapter = FakeAdapter((o) => jsonReply(201, {
          'success': true,
          'token': 'jwt-new',
          'data': {'_id': 'p9', 'name': 'Ayesha Khan', 'email': 'a@example.com'},
        }));
    final container = await _pump(tester, adapter, const PatientSignupScreen());
    final fields = find.byType(TextField);

    await tester.enterText(fields.at(0), 'Ayesha Khan');
    await tester.enterText(fields.at(1), '03001234567');
    await tester.enterText(fields.at(2), 'a@example.com');
    await tester.enterText(fields.at(3), 'secret123');
    await tester.enterText(fields.at(4), 'secret123');
    await tester.pump();
    await tester.ensureVisible(find.text('CREATE ACCOUNT'));
    await tester.tap(find.text('CREATE ACCOUNT'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));
    await tester.pump(const Duration(milliseconds: 400));

    final signup = adapter.requests.firstWhere((r) => r.path == '/patient/signup');
    expect((signup.data as Map)['phone'], '03001234567');
    expect((signup.data as Map)['name'], 'Ayesha Khan');
    expect(container.read(sessionProvider).isSignedIn, isTrue);
    expect(find.text('DASHBOARD'), findsOneWidget);
  });
}
