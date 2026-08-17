import 'package:app/screens/role_select_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Role select shows DocLink title', (WidgetTester tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: RoleSelectScreen()),
    );

    expect(find.text('DocLink'), findsOneWidget);
    expect(find.text('Patient'), findsOneWidget);
    expect(find.text('Doctor'), findsOneWidget);
    expect(find.text('Assistant'), findsOneWidget);
  });
}
