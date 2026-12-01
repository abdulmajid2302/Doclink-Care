import 'package:app/core/auth/apple/apple_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('the Apple button draws at phone width with Apple\'s wording', (tester) async {
    tester.view.physicalSize = const Size(375 * 3, 812 * 3);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(ProviderScope(
      child: MaterialApp(
        home: Scaffold(
          body: Padding(
            padding: const EdgeInsets.all(24),
            child: AppleSignInButton(onSignedIn: () {}, onError: (_) {}),
          ),
        ),
      ),
    ));
    expect(find.byKey(const Key('apple-sign-in')), findsOneWidget);
    expect(find.text('Sign in with Apple'), findsOneWidget);
    expect(tester.getSize(find.byKey(const Key('apple-sign-in'))).height, 48);
    expect(tester.takeException(), isNull);
  });
}
