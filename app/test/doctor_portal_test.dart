import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:app/features/doctor/doctor_home_screen.dart';
import 'package:app/features/doctor/doctor_appointments_screen.dart';
import 'package:app/features/doctor/doctor_patients_screen.dart';
import 'package:app/features/doctor/doctor_clinics_screen.dart';
import 'package:app/features/doctor/doctor_profile_screen.dart';

void main() {
  testWidgets('DoctorHomeScreen renders with stats and schedule', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1280, 2400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() => tester.view.resetPhysicalSize());

    await tester.pumpWidget(
      const MaterialApp(
        home: DoctorHomeScreen(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Dr. Ahmad Khan'), findsOneWidget);
    expect(find.text('Cardiologist'), findsOneWidget);
    expect(find.text('PMDC VERIFIED'), findsOneWidget);
    expect(find.text("Today's\nAppointments"), findsOneWidget);
    expect(find.text('Total\nPatients'), findsOneWidget);
    expect(find.text('PRACTICE HUB'), findsOneWidget);
  });

  testWidgets('DoctorAppointmentsScreen renders filter chips and appointments', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1280, 2400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() => tester.view.resetPhysicalSize());

    await tester.pumpWidget(
      const MaterialApp(
        home: DoctorAppointmentsScreen(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('CLINICAL APPOINTMENTS'), findsOneWidget);
    expect(find.text('All'), findsOneWidget);
    expect(find.text('Pending'), findsOneWidget);
    expect(find.text('Confirmed'), findsOneWidget);
    expect(find.text('Muhammad Ali'), findsOneWidget);
  });

  testWidgets('DoctorPatientsScreen renders patient directory', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1280, 2400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() => tester.view.resetPhysicalSize());

    await tester.pumpWidget(
      const MaterialApp(
        home: DoctorPatientsScreen(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('CLINICAL PATIENTS'), findsOneWidget);
    expect(find.text('Muhammad Ali'), findsOneWidget);
    expect(find.text('Ayesha Noor'), findsOneWidget);
  });

  testWidgets('DoctorClinicsScreen renders clinic cards and Add Clinic button', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1280, 2400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() => tester.view.resetPhysicalSize());

    await tester.pumpWidget(
      const MaterialApp(
        home: DoctorClinicsScreen(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('CLINIC LOCATIONS'), findsOneWidget);
    expect(find.text('Add Clinic'), findsOneWidget);
    expect(find.text('Ahmad Heart & Vascular Center'), findsOneWidget);
    expect(find.text('National Institute of Cardiovascular Clinic'), findsOneWidget);
  });

  testWidgets('DoctorProfileScreen renders profile credentials and practice form', (WidgetTester tester) async {
    tester.view.physicalSize = const Size(1280, 2400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() => tester.view.resetPhysicalSize());

    await tester.pumpWidget(
      const MaterialApp(
        home: DoctorProfileScreen(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('DOCTOR PROFILE'), findsOneWidget);
    expect(find.text('Verified PMDC License # 12948-P'), findsOneWidget);
    expect(find.text('24/7 Emergency Response Duty'), findsOneWidget);
    expect(find.text('PRACTICE INFORMATION'), findsOneWidget);
    expect(find.text('Update Doctor Profile'), findsOneWidget);
  });
}
