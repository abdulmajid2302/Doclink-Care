<<<<<<< HEAD
import 'package:app/screens/role_select_screen.dart';
import 'package:flutter/material.dart';
=======
>>>>>>> d1bd6b1e3c8405dc75ea1290634beb4313df6f4a
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/material.dart';

<<<<<<< HEAD
void main() {
  testWidgets('Role select shows DocLink title', (WidgetTester tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: RoleSelectScreen()),
    );

    expect(find.text('DocLink'), findsOneWidget);
    expect(find.text('Patient'), findsOneWidget);
    expect(find.text('Doctor'), findsOneWidget);
    expect(find.text('Assistant'), findsOneWidget);
=======
import 'package:app/core/constants/strings.dart';
import 'package:app/shared/widgets/bottom_nav_bar.dart';

void main() {
  testWidgets('Bottom nav renders all four tabs', (WidgetTester tester) async {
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
    expect(find.text(AppStrings.searchTab), findsOneWidget);
    expect(find.text(AppStrings.appointments), findsOneWidget);
    expect(find.text(AppStrings.profile), findsOneWidget);
>>>>>>> d1bd6b1e3c8405dc75ea1290634beb4313df6f4a
  });
}
