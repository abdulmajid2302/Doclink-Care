import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:app/core/router/app_router.dart';
import 'package:app/services/auth_service.dart';

void main() {
  testWidgets('Splash assembles, GET STARTED opens role-selection onboarding',
      (WidgetTester tester) async {
    final authService = AuthService();

    await tester.pumpWidget(
      ChangeNotifierProvider<AuthService>.value(
        value: authService,
        child: MaterialApp.router(
          routerConfig: appRouter,
        ),
      ),
    );

    // Give the sprite sheet a beat to load (or fail fast in the test env)
    await tester.pump(const Duration(milliseconds: 100));

    // Initial state: Skip button exists
    final skipFinder = find.text('Skip');
    expect(skipFinder, findsOneWidget);

    // Tap skip to reveal Welcome Page.
    // NOTE: bounded pumps instead of pumpAndSettle — the splash now has
    // ambient looping animations (logo breathing + button shimmer) that
    // would prevent pumpAndSettle from ever settling.
    await tester.tap(skipFinder);
    await tester.pump(); // start entrance animations
    await tester.pump(const Duration(milliseconds: 500));

    // Verify Welcome Page elements
    expect(find.textContaining('Welcome to'), findsOneWidget);
    expect(find.textContaining('Doc'), findsOneWidget);
    expect(find.textContaining('Link'), findsOneWidget);
    expect(
      find.text('Book appointments easily and connect with doctors instantly.'),
      findsOneWidget,
    );

    final getStartedFinder = find.text('GET STARTED');
    expect(getStartedFinder, findsOneWidget);

    // Tap GET STARTED — guests transition directly into the patient portal (matching web frontend)
    await tester.tap(getStartedFinder);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pump(const Duration(milliseconds: 500));

    // Verify guest lands on the Patient Portal
    expect(find.text('HOME'), findsWidgets);
    expect(find.byType(Scaffold), findsWidgets);
  });
}
