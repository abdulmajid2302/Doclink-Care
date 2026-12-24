import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/core/theme/app_responsive.dart';
import 'package:app/features/patient/patient_dashboard.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

void main() {
  testWidgets('sidebar items switch tabs without leaving a blank page', (tester) async {
    tester.view.physicalSize = const Size(375, 812);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final container = testContainer(
      adapter: FakeAdapter((o) => jsonReply(200, {'success': true, 'data': []})),
      storage: MemoryTokenStorage(const StoredSession(
        token: 'jwt',
        role: 'patient',
        user: {'_id': 'p1', 'name': 'Ayesha', 'email': 'a@example.com'},
      )),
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

    Future<void> openDrawerAndTap(String label) async {
      final state = tester.state<ScaffoldState>(find.byType(Scaffold).first);
      state.openDrawer();
      await tester.pumpAndSettle();
      await tester.tap(find.text(label).last);
      await tester.pumpAndSettle();
    }

    await openDrawerAndTap('My Appointments');
    expect(find.byType(PatientDashboard), findsOneWidget);
    expect(find.text('Upcoming visits, requests and your medical history.'), findsOneWidget);

    await openDrawerAndTap('Our Doctors');
    expect(find.byType(PatientDashboard), findsOneWidget);
    expect(find.text('NEAR ME'), findsOneWidget); // search header shows on the Doctors tab
    expect(find.text('Upcoming visits, requests and your medical history.'), findsNothing);

    await openDrawerAndTap('Home');
    expect(find.byType(PatientDashboard), findsOneWidget);
    expect(find.text('NEXT APPOINTMENT'), findsOneWidget); // new home hero
    expect(tester.takeException(), isNull);
  });
}
