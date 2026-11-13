import 'dart:convert';

import 'package:app/features/auth/forgot_password_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'support/fakes.dart';

Map<String, dynamic> _body(RequestOptions o) =>
    o.data is String ? jsonDecode(o.data as String) as Map<String, dynamic> : Map<String, dynamic>.from(o.data as Map);

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 50));
  await tester.pump(const Duration(milliseconds: 300));
}

void main() {
  testWidgets('doctor password reset goes email+PMDC → code → new password on the server', (tester) async {
    tester.view.physicalSize = const Size(420, 1400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final adapter = FakeAdapter((o) => jsonReply(200, {'success': true, 'message': 'ok'}));
    final c = testContainer(adapter: adapter);
    addTearDown(c.dispose);
    final router = GoRouter(initialLocation: '/fp', routes: [
      GoRoute(path: '/fp', builder: (_, _) => const ForgotPasswordScreen(role: 'doctor')),
      GoRoute(path: '/doctor/login', builder: (_, _) => const Scaffold(body: Text('DOCTOR LOGIN'))),
    ]);
    await tester.pumpWidget(UncontrolledProviderScope(container: c, child: MaterialApp.router(routerConfig: router)));
    await _settle(tester);

    await tester.tap(find.byKey(const Key('fp-send')));
    await _settle(tester);
    expect(find.text('Enter your PMDC number.'), findsOneWidget);
    expect(adapter.requests, isEmpty);

    await tester.enterText(find.byKey(const Key('fp-email')), 'sana@example.com');
    await tester.enterText(find.byKey(const Key('fp-pmdc')), '12345-p');
    await tester.tap(find.byKey(const Key('fp-send')));
    await _settle(tester);
    final send = adapter.requests.single;
    expect(send.path, '/doctor/send-otp');
    expect(_body(send), {'email': 'sana@example.com', 'pmdcNumber': '12345-P'});

    await tester.enterText(find.byKey(const Key('fp-code')), '123456');
    await tester.tap(find.byKey(const Key('fp-verify')));
    await _settle(tester);
    expect(adapter.requests.last.path, '/doctor/verify-otp');

    await tester.enterText(find.byKey(const Key('fp-password')), 'NewPass123');
    await tester.enterText(find.byKey(const Key('fp-confirm')), 'NewPass123');
    await tester.tap(find.byKey(const Key('fp-reset')));
    await _settle(tester);
    final reset = adapter.requests.last;
    expect(reset.path, '/doctor/reset-password');
    expect(_body(reset)['otp'], '123456');
    expect(_body(reset)['newPassword'], 'NewPass123');
    expect(find.text('Password changed'), findsOneWidget);

    await tester.tap(find.byKey(const Key('fp-done')));
    await _settle(tester);
    expect(find.text('DOCTOR LOGIN'), findsOneWidget);
  });
}
