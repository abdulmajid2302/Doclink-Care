import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:app/core/constants/strings.dart';
import 'package:app/features/home/presentation/pages/home_page.dart';

void main() {
  testWidgets('Home page renders welcome message', (WidgetTester tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: HomePage(),
      ),
    );

    expect(find.text(AppStrings.welcome), findsOneWidget);
    expect(find.text(AppStrings.tagline), findsOneWidget);
  });
}
