import 'dart:io';

import 'package:app/features/patient/models/doctor_model.dart';
import 'package:app/features/patient/widgets/ai_assistant_modal.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'support/fakes.dart';

Future<void> _pump(WidgetTester tester, FakeAdapter adapter, {void Function(DoctorModel)? onBook}) async {
  tester.view.physicalSize = const Size(375, 812);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);

  final container = testContainer(adapter: adapter);
  addTearDown(container.dispose);
  await tester.pumpWidget(
    UncontrolledProviderScope(
      container: container,
      child: MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => Center(
              child: ElevatedButton(
                onPressed: () => AIAssistantModal.show(context, onBookDoctor: onBook ?? (_) {}),
                child: const Text('open'),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('open'));
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('asks for the city first, like the web', (tester) async {
    SharedPreferences.setMockInitialValues({});
    await _pump(tester, FakeAdapter((o) => jsonReply(200, {'success': true, 'data': {}})));

    expect(find.text('CONFIRM LOCATION'), findsOneWidget);
    expect(find.text('Select your city so we can find nearby doctors accurately.'), findsOneWidget);
    await tester.tap(find.text('CONFIRM LOCATION'));
    await tester.pumpAndSettle();
    expect(find.text('CONFIRM LOCATION'), findsNothing);
    expect(find.text('KARACHI'), findsOneWidget);
    expect(find.text('Assalam-o-Alaikum! How can I help you today?'), findsOneWidget);
    expect(find.text('SPECIALISTS IN KARACHI'), findsOneWidget);
  });

  testWidgets('shows the backend analysis and books a recommended doctor', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_city': 'Hyderabad'});
    DoctorModel? booked;
    final adapter = FakeAdapter((o) => jsonReply(200, {
          'success': true,
          'data': {
            'isClarificationNeeded': false,
            'message': 'This sounds like it needs a heart specialist.',
            'explanation': 'Chest tightness on exertion should be checked by a cardiologist.',
            'doctorType': 'Cardiologist',
            'riskLevel': 'High',
            'recommendedAction': 'Avoid heavy exertion until you are seen.',
            'disclaimer': 'This is guidance, not a diagnosis.',
            'recommendedDoctors': [
              {
                '_id': 'd1',
                'name': 'Dr. Sana Malik',
                'specialization': 'Cardiologist',
                'city': 'Hyderabad',
                'consultationFee': 2500,
                'experience': 12,
                'reason': 'Closest cardiologist available today.',
              },
            ],
          },
        }));
    await _pump(tester, adapter, onBook: (d) => booked = d);

    expect(find.text('CONFIRM LOCATION'), findsNothing);
    await tester.enterText(find.byType(TextField), 'chest tightness when walking');
    await tester.pump();
    await tester.tap(find.text('SPECIALISTS IN HYDERABAD'));
    await tester.pumpAndSettle();

    final req = adapter.requests.single;
    expect(req.path, '/patient/ai-recommend');
    expect((req.data as Map)['filterType'], 'nearby');
    expect((req.data as Map)['userCity'], 'Hyderabad');

    expect(find.text('EXPERT ANALYSIS'), findsOneWidget);
    expect(find.text('HIGH RISK'), findsOneWidget);
    expect(find.text('CARDIOLOGIST'), findsWidgets);
    expect(find.text('Avoid heavy exertion until you are seen.'), findsOneWidget);
    expect(find.text('Closest cardiologist available today.'), findsOneWidget);
    expect(find.text('Note: This is guidance, not a diagnosis.'), findsOneWidget);
    // The three search buttons go away once there is an analysis.
    expect(find.text('WHOLE PAKISTAN'), findsNothing);

    await tester.ensureVisible(find.text('BOOK APPOINTMENT'));
    await tester.tap(find.text('BOOK APPOINTMENT'));
    await tester.pumpAndSettle();
    expect(booked?.id, 'd1');
    expect(tester.takeException(), isNull);
  });

  testWidgets('offline: says so and never invents medical advice', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_city': 'Karachi'});
    final adapter = FakeAdapter((o) => throw DioException.connectionError(
          requestOptions: o,
          reason: 'refused',
          error: const SocketException('refused'),
        ));
    await _pump(tester, adapter);

    await tester.enterText(find.byType(TextField), 'severe headache');
    await tester.pump();
    await tester.tap(find.text('WHOLE PAKISTAN'));
    await tester.pumpAndSettle();

    expect(find.text('No internet connection. Check your network and try again.'), findsOneWidget);
    expect(find.text('EXPERT ANALYSIS'), findsNothing);
    expect(find.textContaining('Neurologist'), findsNothing);
  });
}
