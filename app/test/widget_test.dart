import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:app/core/constants/strings.dart';
import 'package:app/shared/widgets/bottom_nav_bar.dart';

void main() {
  testWidgets('Bottom nav renders all five tabs', (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          bottomNavigationBar: BottomNavBar(
            currentIndex: 0,
            onItemTapped: (_) {},
          ),
        ),
      ),
    );

    expect(find.text(AppStrings.home), findsOneWidget);
    expect(find.text(AppStrings.doctors), findsOneWidget);
    expect(find.text(AppStrings.appointments), findsOneWidget);
    expect(find.text(AppStrings.messages), findsOneWidget);
    expect(find.text(AppStrings.profile), findsOneWidget);
  });
}
