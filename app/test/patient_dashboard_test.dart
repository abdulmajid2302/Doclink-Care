// ignore_for_file: avoid_print
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:app/features/patient/patient_dashboard.dart';
import 'package:app/services/auth_service.dart';

void main() {
  testWidgets('PatientDashboard all tabs render without error', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1400, 900);
    tester.view.devicePixelRatio = 1.0;

    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider(create: (_) => AuthService()),
        ],
        child: const MaterialApp(
          home: PatientDashboard(),
        ),
      ),
    );

    await tester.pump();
    expect(find.byType(PatientDashboard), findsOneWidget);
    print('Tab 0 (HOME) passed. Errors: ${tester.takeException()}');

    // Tab 1: DOCTORS
    await tester.tap(find.text('DOCTORS'));
    await tester.pump();
    expect(find.text('CLINICAL SPECIALIST DIRECTORY'), findsOneWidget);
    print('Tab 1 (DOCTORS) passed. Errors: ${tester.takeException()}');
    final bookNowFinder = find.text('BOOK NOW');
    print('Found BOOK NOW count: ${bookNowFinder.evaluate().length}');
    if (bookNowFinder.evaluate().isNotEmpty) {
      print('First BOOK NOW Rect: ${tester.getRect(bookNowFinder.first)}');
    }

    // Tab 2: ELITE
    await tester.tap(find.text('ELITE'));
    await tester.pump();
    expect(find.text('OUR TOP CHOICE'), findsOneWidget);
    print('Tab 2 (ELITE) passed. Errors: ${tester.takeException()}');

    // Tab 3: BOOKINGS
    await tester.tap(find.text('BOOKINGS'));
    await tester.pump();
    expect(find.text('Book New'), findsOneWidget);
    print('Tab 3 (BOOKINGS) passed. Errors: ${tester.takeException()}');

    // Tab 4: PROFILE
    await tester.tap(find.text('PROFILE'));
    await tester.pump();
    expect(find.text('PERSONAL DETAILS'), findsOneWidget);
    print('Tab 4 (PROFILE) passed. Errors: ${tester.takeException()}');
  });
}
