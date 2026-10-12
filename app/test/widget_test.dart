import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/material.dart';
import 'package:app/features/role_selection/role_selection_screen.dart';
import 'package:app/core/constants/app_strings.dart';

void main() {
  testWidgets('Role selection screen renders options', (WidgetTester tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: RoleSelectionScreen(),
      ),
    );

    expect(find.text(AppStrings.doctor), findsOneWidget);
    expect(find.text(AppStrings.patient), findsOneWidget);
  });
}
