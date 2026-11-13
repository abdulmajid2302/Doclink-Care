import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/features/assistant/assistant_login_screen.dart';
import 'package:app/features/clinic/live_queue_view.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import 'support/fakes.dart';

Map<String, dynamic> _snapshot() => {
      'date': '2030-01-15',
      'entries': [
        {
          '_id': 'a1',
          'patientName': 'Ayesha Khan',
          'patientPhone': '03001234567',
          'preferredTime': '10:00 AM',
          'bookedVia': 'patient',
          'status': 'confirmed',
          'queue': {
            'token': 1,
            'status': 'in_consultation',
            'priority': 0,
            'startedAt': DateTime.now().toUtc().toIso8601String(),
          },
        },
        {
          '_id': 'a2',
          'patientName': 'Bilal Ahmed',
          'patientPhone': '03111234567',
          'preferredTime': '10:15 AM',
          'bookedVia': 'clinic_assistant',
          'status': 'confirmed',
          'queue': {'token': 2, 'status': 'waiting', 'priority': 1, 'position': 1, 'estimatedWaitMinutes': 8},
        },
      ],
      'notCheckedIn': [
        {'_id': 'a3', 'patientName': 'Sara Ali', 'preferredTime': '11:00 AM', 'status': 'confirmed'},
        {'_id': 'a4', 'patientName': 'Omar Raza', 'preferredTime': '11:30 AM', 'status': 'pending'},
      ],
      'stats': {
        'waiting': 1,
        'inConsultation': 1,
        'called': 0,
        'done': 3,
        'notCheckedIn': 2,
        'averageConsultMinutes': 12,
        'nowServingToken': 1,
        'estimatedClearMinutes': 20,
      },
    };

void main() {
  testWidgets('live queue shows the line and runs the desk actions', (tester) async {
    tester.view.physicalSize = const Size(400, 1800);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final adapter = FakeAdapter((o) {
      if (o.path == '/clinic/queue') return jsonReply(200, {'success': true, 'data': _snapshot()});
      if (o.path == '/clinic/queue/call-next') {
        return jsonReply(200, {'success': true, 'message': 'Token 2 called.'});
      }
      if (o.path.endsWith('/check-in')) {
        return jsonReply(200, {'success': true, 'message': 'Checked in. Token 3.'});
      }
      return jsonReply(200, {'success': true, 'data': {}});
    });
    final container = testContainer(
      adapter: adapter,
      storage: MemoryTokenStorage(const StoredSession(token: 'jwt', role: 'assistant', user: {'name': 'Desk'})),
    );
    addTearDown(container.dispose);
    await container.read(sessionProvider.notifier).restore();

    await tester.pumpWidget(UncontrolledProviderScope(
      container: container,
      child: const MaterialApp(home: Scaffold(body: LiveQueueView())),
    ));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));

    expect(find.text('NOW SERVING'), findsOneWidget);
    expect(find.text('Ayesha Khan'), findsWidgets);
    expect(find.text('URGENT'), findsOneWidget);
    expect(find.text('#1 · ~8 min'), findsOneWidget);
    expect(find.text('FINISH'), findsOneWidget);
    expect(find.text('ARRIVED — GIVE TOKEN'), findsOneWidget);
    expect(find.text('CONFIRM & CHECK IN'), findsOneWidget);

    Future<void> tapAndSettle(String label) async {
      await tester.ensureVisible(find.text(label));
      await tester.tap(find.text(label));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));
    }

    await tapAndSettle('CALL NEXT PATIENT');
    expect(adapter.requests.any((r) => r.path == '/clinic/queue/call-next'), isTrue);
    expect(find.text('Token 2 called.'), findsOneWidget);

    await tapAndSettle('ARRIVED — GIVE TOKEN');
    expect(adapter.requests.any((r) => r.path == '/clinic/queue/a3/check-in'), isTrue);

    // A pending booking is confirmed through the assistant endpoint first.
    await tapAndSettle('CONFIRM & CHECK IN');
    final confirm = adapter.requests.firstWhere((r) => r.path == '/clinic/assistant/appointments/a4/status');
    expect((confirm.data as Map)['status'], 'confirmed');
    expect(adapter.requests.any((r) => r.path == '/clinic/queue/a4/check-in'), isTrue);

    await tapAndSettle('FINISH');
    final finish = adapter.requests.firstWhere((r) => r.path == '/clinic/queue/a1');
    expect((finish.data as Map)['action'], 'finish');
    expect(tester.takeException(), isNull);
  });

  testWidgets('assistant login signs in against the clinic endpoint', (tester) async {
    tester.view.physicalSize = const Size(400, 900);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final adapter = FakeAdapter((o) => jsonReply(200, {
          'success': true,
          'token': 'jwt-asst',
          'data': {'_id': 's1', 'name': 'Desk', 'role': 'assistant', 'doctorName': 'Dr. Sana'},
        }));
    final container = testContainer(adapter: adapter);
    addTearDown(container.dispose);
    await container.read(sessionProvider.notifier).restore();

    final router = GoRouter(
      initialLocation: '/assistant/login',
      routes: [
        GoRoute(path: '/assistant/login', builder: (_, _) => const AssistantLoginScreen()),
        GoRoute(path: '/assistant/home', builder: (_, _) => const Scaffold(body: Text('DESK HOME'))),
        GoRoute(path: '/patient', builder: (_, _) => const Scaffold(body: Text('PATIENT'))),
      ],
    );
    await tester.pumpWidget(UncontrolledProviderScope(
      container: container,
      child: MaterialApp.router(routerConfig: router),
    ));
    await tester.pump();

    await tester.enterText(find.byType(TextFormField).first, 'desk@example.com');
    await tester.enterText(find.byType(TextFormField).last, 'secret123');
    await tester.tap(find.byType(ElevatedButton).first);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(milliseconds: 400));

    expect(adapter.requests.first.path, '/clinic/assistant/login');
    expect(container.read(sessionProvider).role, UserRole.assistant);
    expect(find.text('DESK HOME'), findsOneWidget);
  });
}
