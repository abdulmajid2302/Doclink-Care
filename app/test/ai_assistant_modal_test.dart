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
    SharedPreferences.setMockInitialValues({'doclink_ai_consent_v1': true});
    await _pump(tester, FakeAdapter((o) => jsonReply(200, {'success': true, 'data': {}})));

    expect(find.text('CONFIRM LOCATION'), findsOneWidget);
    expect(find.text('Select your city so we can find nearby doctors accurately.'), findsOneWidget);
    await tester.tap(find.text('CONFIRM LOCATION'));
    await tester.pumpAndSettle();
    expect(find.text('CONFIRM LOCATION'), findsNothing);
    expect(find.text('KARACHI'), findsOneWidget);
    expect(find.text('Assalam-o-Alaikum! How can I help you today?'), findsOneWidget);
    expect(find.byKey(const Key('ai-search-city')), findsOneWidget);
    expect(find.text('Karachi'), findsWidgets);
  });

  testWidgets('shows the backend analysis and books a recommended doctor', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_consent_v1': true, 'doclink_ai_city': 'Hyderabad'});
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
    await tester.tap(find.byKey(const Key('ai-search-city')));
    await tester.pumpAndSettle();

    final req = adapter.requests.single;
    expect(req.path, '/patient/ai-recommend');
    expect((req.data as Map)['filterType'], 'nearby');
    expect((req.data as Map)['userCity'], 'Hyderabad');

    expect(find.byKey(const Key('ai-answer')), findsOneWidget);
    expect(find.text('Recommended: Cardiologist'), findsOneWidget);
    expect(find.text('Avoid heavy exertion until you are seen.'), findsOneWidget);
    expect(find.text('Closest cardiologist available today.'), findsOneWidget);
    expect(find.text('This is guidance, not a diagnosis.'), findsOneWidget);
    // The three search buttons go away once there is an analysis.
    expect(find.byKey(const Key('ai-search-row')), findsNothing);

    await tester.ensureVisible(find.text('BOOK APPOINTMENT'));
    await tester.tap(find.text('BOOK APPOINTMENT'));
    await tester.pumpAndSettle();
    expect(booked?.id, 'd1');
    expect(tester.takeException(), isNull);
  });

  testWidgets('offline: says so and never invents medical advice', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_consent_v1': true, 'doclink_ai_city': 'Karachi'});
    final adapter = FakeAdapter((o) => throw DioException.connectionError(
          requestOptions: o,
          reason: 'refused',
          error: const SocketException('refused'),
        ));
    await _pump(tester, adapter);

    await tester.enterText(find.byType(TextField), 'severe headache');
    await tester.pump();
    await tester.tap(find.byKey(const Key('ai-search-all')));
    await tester.pumpAndSettle();

    expect(find.text('No internet connection. Check your network and try again.'), findsOneWidget);
    expect(find.byKey(const Key('ai-answer')), findsNothing);
    expect(find.textContaining('Neurologist'), findsNothing);
  });

  testWidgets('a question comes with tap answers; tapping one sends it', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_consent_v1': true, 'doclink_ai_city': 'Karachi'});
    var call = 0;
    final adapter = FakeAdapter((o) {
      call++;
      if (call == 1) {
        return jsonReply(200, {
          'success': true,
          'data': {
            'isClarificationNeeded': true,
            'followUpQuestion': 'Dard kahan hai?',
            'quickReplies': ['Sar mein', 'Pait mein'],
            'questionsAsked': 1,
          },
        });
      }
      return jsonReply(200, {
        'success': true,
        'data': {
          'isClarificationNeeded': false,
          'possibleCause': 'Tension wala sar dard',
          'explanation': 'Yeh aam hai aur aksar thakan se hota hai.',
          'reliefSteps': ['Pani piyen', 'Andhere kamre mein aaram karein'],
          'warningSigns': ['Dard bohat tez ho jaye'],
          'recommendedAction': 'Aaram karein.',
          'riskLevel': 'low',
          'recommendedDoctors': [],
        },
      });
    });
    await _pump(tester, adapter);

    await tester.enterText(find.byType(TextField), 'dard hai');
    await tester.pump();
    await tester.tap(find.byKey(const Key('ai-search-all')));
    await tester.pumpAndSettle();

    expect(find.text('Dard kahan hai?'), findsOneWidget);
    expect(find.text('QUESTION 1'), findsOneWidget);
    expect(find.byKey(const Key('ai-quick-replies')), findsOneWidget);
    await tester.tap(find.byKey(const Key('ai-reply-Sar mein')));
    await tester.pumpAndSettle();

    final second = adapter.requests.last.data as Map;
    expect(second['description'], 'Sar mein');
    expect((second['history'] as List).any((m) => m['content'] == 'Dard kahan hai?'), isTrue);

    expect(find.byKey(const Key('ai-possible-cause')), findsOneWidget);
    expect(find.text('What you can do now'), findsOneWidget);
    expect(find.text('Pani piyen'), findsOneWidget);
    expect(find.text('Go to a doctor quickly if'), findsOneWidget);
    expect(find.text('Dard bohat tez ho jaye'), findsOneWidget);
    // The single tip is replaced by the numbered steps.
    expect(find.text('Aaram karein.'), findsNothing);
    // The old question's answers disappear once answered.
    expect(find.byKey(const Key('ai-quick-replies')), findsNothing);
    expect(find.byKey(const Key('ai-mic')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('tap a common problem, then tap a suggested next question', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_consent_v1': true, 'doclink_ai_city': 'Karachi'});
    final adapter = FakeAdapter((o) => jsonReply(200, {
          'success': true,
          'data': {
            'isClarificationNeeded': false,
            'possibleCause': 'Aam bukhar',
            'explanation': 'Aksar virus se hota hai.',
            'reliefSteps': ['Aaram karein'],
            'followUps': ['Kya khana chahiye?', 'Kab doctor ke paas jaun?'],
            'recommendedDoctors': [],
          },
        }));
    await _pump(tester, adapter);

    expect(find.byKey(const Key('ai-starters')), findsOneWidget);
    await tester.tap(find.byKey(const Key('ai-starter-Mujhe bukhar hai')));
    await tester.pumpAndSettle();
    expect((adapter.requests.last.data as Map)['description'], 'Mujhe bukhar hai');
    expect(find.byKey(const Key('ai-starters')), findsNothing);

    expect(find.byKey(const Key('ai-followups')), findsOneWidget);
    await tester.ensureVisible(find.byKey(const Key('ai-followup-Kya khana chahiye?')));
    await tester.tap(find.byKey(const Key('ai-followup-Kya khana chahiye?')));
    await tester.pumpAndSettle();
    expect((adapter.requests.last.data as Map)['description'], 'Kya khana chahiye?');
    expect(adapter.requests, hasLength(2));
    expect(find.byKey(const Key('ai-autoread')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('answer shows urgency, possible causes and a note for the doctor', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_consent_v1': true, 'doclink_ai_city': 'Karachi'});
    final adapter = FakeAdapter((o) => jsonReply(200, {
          'success': true,
          'data': {
            'isClarificationNeeded': false,
            'possibleCause': 'Dengue suspected',
            'explanation': 'Fever with body pain and pain behind the eyes.',
            'reliefSteps': ['Drink fluids', 'Paracetamol only'],
            'urgency': 'today',
            'differentials': [
              {'name': 'Dengue suspected', 'likelihood': 'most_likely', 'why': 'Pain behind the eyes'},
              {'name': 'Viral fever', 'likelihood': 'possible', 'why': 'Fever and body ache'},
            ],
            'doctorSummary': '28-year-old man, fever 3 days, body pain, pain behind eyes.',
            'recommendedDoctors': [],
          },
        }));
    await _pump(tester, adapter);
    await tester.enterText(find.byType(TextField), 'fever and body pain');
    await tester.pump();
    await tester.tap(find.byKey(const Key('ai-search-all')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('ai-urgency')), findsOneWidget);
    expect(find.text('See a doctor today'), findsOneWidget);
    expect(find.byKey(const Key('ai-differentials')), findsOneWidget);
    expect(find.byKey(const Key('ai-doctor-summary')), findsOneWidget);
    // Details are closed until tapped, so the answer stays short.
    expect(find.text('Viral fever'), findsNothing);
    await tester.ensureVisible(find.text('Why we think this'));
    await tester.tap(find.text('Why we think this'));
    await tester.pumpAndSettle();
    expect(find.text('Viral fever'), findsOneWidget);
    expect(find.text('Most likely'), findsOneWidget);
    await tester.ensureVisible(find.text('Summary for your doctor'));
    await tester.tap(find.text('Summary for your doctor'));
    await tester.pumpAndSettle();
    expect(find.text('28-year-old man, fever 3 days, body pain, pain behind eyes.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('first use: nothing is sent until the patient agrees', (tester) async {
    SharedPreferences.setMockInitialValues({'doclink_ai_city': 'Karachi'});
    final adapter = FakeAdapter((o) => jsonReply(200, {'success': true, 'data': {}}));
    await _pump(tester, adapter);

    expect(find.byKey(const Key('ai-consent')), findsOneWidget);
    expect(find.textContaining('not a doctor'), findsOneWidget);
    expect(find.textContaining('OpenAI'), findsOneWidget);
    expect(adapter.requests, isEmpty);

    await tester.ensureVisible(find.byKey(const Key('ai-consent-agree')));
    await tester.tap(find.byKey(const Key('ai-consent-agree')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('ai-consent')), findsNothing);
    expect((await SharedPreferences.getInstance()).getBool('doclink_ai_consent_v1'), isTrue);
    expect(find.byKey(const Key('ai-standing-disclaimer')), findsOneWidget);
  });
}
