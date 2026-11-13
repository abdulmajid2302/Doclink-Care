import 'package:app/core/auth/idle_session_guard.dart';
import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

void main() {
  Future<ProviderContainer> pumpGuard(WidgetTester tester, List<String> calls) async {
    final storage = MemoryTokenStorage(
      const StoredSession(token: 'jwt', role: 'patient', user: {'name': 'Ayesha'}),
    );
    final container = testContainer(
      adapter: FakeAdapter((o) {
        calls.add('${o.method} ${o.path}');
        return jsonReply(200, {'success': true, 'data': {'name': 'Ayesha'}});
      }),
      storage: storage,
    );
    addTearDown(container.dispose);
    await container.read(sessionProvider.notifier).restore();

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(
          home: IdleSessionGuard(
            timeout: Duration(minutes: 30),
            child: Scaffold(body: Center(child: Text('content'))),
          ),
        ),
      ),
    );
    await tester.pump();
    return container;
  }

  testWidgets('signs out after 30 minutes without interaction', (tester) async {
    final calls = <String>[];
    final container = await pumpGuard(tester, calls);
    expect(container.read(sessionProvider).isSignedIn, isTrue);

    await tester.pump(const Duration(minutes: 29));
    expect(container.read(sessionProvider).isSignedIn, isTrue);

    await tester.pump(const Duration(minutes: 2));
    await tester.pump();
    final session = container.read(sessionProvider);
    expect(session.isSignedIn, isFalse);
    expect(session.notice, 'Signed out due to inactivity');
    expect(calls, contains('POST /patient/logout'));
  });

  testWidgets('a touch restarts the 30-minute countdown', (tester) async {
    final calls = <String>[];
    final container = await pumpGuard(tester, calls);

    await tester.pump(const Duration(minutes: 20));
    await tester.tap(find.text('content'));
    await tester.pump(const Duration(minutes: 20));
    expect(container.read(sessionProvider).isSignedIn, isTrue);

    await tester.pump(const Duration(minutes: 11));
    await tester.pump();
    expect(container.read(sessionProvider).isSignedIn, isFalse);
  });
}
