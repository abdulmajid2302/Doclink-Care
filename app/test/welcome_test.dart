import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:app/core/router/app_router.dart';
import 'package:app/core/auth/session.dart';

import 'support/fakes.dart';

void main() {
  testWidgets('Splash assembles, GET STARTED opens role-selection onboarding',
      (WidgetTester tester) async {
    // A guest: empty secure storage, restored before the first frame as in main().
    final container = testContainer(
      adapter: FakeAdapter((o) => jsonReply(200, {'success': true, 'data': []})),
    );
    addTearDown(container.dispose);
    await container.read(sessionProvider.notifier).restore();

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: MaterialApp.router(
          routerConfig: container.read(appRouterProvider),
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

    // Tap GET STARTED — new users go to Patient Login first so their
    // health passport details can be saved to their account.
    await tester.tap(getStartedFinder);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pump(const Duration(milliseconds: 500));

    // Verify user lands on Patient Login
    expect(find.text('Email Address'), findsOneWidget);
    expect(find.byType(Scaffold), findsWidgets);
  });
}
