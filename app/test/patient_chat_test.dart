import 'dart:convert';

import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/features/patient/chat/ask_doctors_screen.dart';
import 'package:app/features/patient/chat/patient_chat_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

Map<String, dynamic> _body(dynamic data) =>
    data is String ? jsonDecode(data) as Map<String, dynamic> : Map<String, dynamic>.from(data as Map);

Future<ProviderContainer> _patient(WidgetTester tester, FakeAdapter adapter, {bool signedIn = true}) async {
  tester.view.physicalSize = const Size(400, 900);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
  final container = testContainer(
    adapter: adapter,
    storage: MemoryTokenStorage(
      signedIn ? const StoredSession(token: 'jwt', role: 'patient', user: {'name': 'Ali'}) : null,
    ),
  );
  addTearDown(container.dispose);
  await container.read(sessionProvider.notifier).restore();
  return container;
}

Future<void> _settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 50));
  await tester.pump(const Duration(milliseconds: 400));
  await tester.pump(const Duration(milliseconds: 400));
}

const _doctors = [
  {'_id': 'd1', 'name': 'Sana Malik', 'specialization': 'Dermatologist', 'city': 'Karachi'},
  {'_id': 'd2', 'name': 'Dr. Imran Shah', 'specialization': 'Cardiologist', 'city': 'Lahore'},
];

void main() {
  testWidgets('chat page asks a guest to sign in', (tester) async {
    final adapter = FakeAdapter((o) => jsonReply(200, {'success': true, 'data': []}));
    final container = await _patient(tester, adapter, signedIn: false);
    await tester.pumpWidget(UncontrolledProviderScope(
      container: container,
      child: const MaterialApp(home: PatientChatScreen()),
    ));
    await _settle(tester);
    expect(find.text('Sign in required'), findsOneWidget);
    expect(adapter.requests.any((r) => r.path == '/patient/chats'), isFalse);
  });

  testWidgets('patient finds a doctor, opens the chat and sends a message', (tester) async {
    final messages = <Map<String, dynamic>>[
      {'id': 'm1', 'senderRole': 'doctor', 'text': 'Hello, how can I help?', 'createdAt': '2030-01-15T09:00:00Z'},
    ];
    final adapter = FakeAdapter((o) {
      if (o.path == '/doctor/approved') return jsonReply(200, {'success': true, 'data': _doctors});
      if (o.path == '/patient/chats' && o.method == 'GET') {
        return jsonReply(200, {'success': true, 'data': []});
      }
      if (o.path == '/patient/chats' && o.method == 'POST') {
        return jsonReply(200, {
          'success': true,
          'data': {
            'threadId': 't1',
            'doctor': {'id': 'd1', 'name': 'Sana Malik', 'specialization': 'Dermatologist'},
            'messages': messages,
          },
        });
      }
      if (o.path == '/patient/chats/t1/messages') {
        final text = _body(o.data)['text'];
        final msg = {'id': 'm2', 'senderRole': 'patient', 'text': text, 'createdAt': '2030-01-15T09:01:00Z'};
        messages.add(msg);
        return jsonReply(201, {'success': true, 'data': {'threadId': 't1', 'message': msg}});
      }
      if (o.path == '/patient/chats/t1') {
        return jsonReply(200, {
          'success': true,
          'data': {
            'threadId': 't1',
            'doctor': {'id': 'd1', 'name': 'Sana Malik', 'specialization': 'Dermatologist'},
            'messages': messages,
          },
        });
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final container = await _patient(tester, adapter);
    await tester.pumpWidget(UncontrolledProviderScope(
      container: container,
      child: const MaterialApp(home: PatientChatScreen()),
    ));
    await _settle(tester);

    expect(find.text('Dr. Sana Malik'), findsOneWidget);
    expect(find.text('Dr. Imran Shah'), findsOneWidget);

    // Search narrows the list.
    await tester.enterText(find.byType(TextField), 'cardio');
    await tester.pump();
    expect(find.text('Dr. Sana Malik'), findsNothing);
    expect(find.text('Dr. Imran Shah'), findsOneWidget);

    // Specialty chip filter.
    await tester.enterText(find.byType(TextField), '');
    await tester.pump();
    await tester.tap(find.text('Dermatologist'));
    await tester.pump();
    expect(find.text('Dr. Imran Shah'), findsNothing);

    await tester.tap(find.text('Dr. Sana Malik'));
    await _settle(tester);

    final open = adapter.requests.firstWhere((r) => r.path == '/patient/chats' && r.method == 'POST');
    expect(_body(open.data)['doctorId'], 'd1');
    expect(find.text('Hello, how can I help?'), findsOneWidget);

    await tester.enterText(find.byType(TextField), 'I have a rash on my arm.');
    await tester.pump();
    await tester.tap(find.byKey(const Key('chat-send')));
    await _settle(tester);

    final sent = adapter.requests.firstWhere((r) => r.path == '/patient/chats/t1/messages');
    expect(_body(sent.data)['text'], 'I have a rash on my arm.');
    expect(find.text('I have a rash on my arm.'), findsOneWidget);
  });

  testWidgets('my chats lists conversations with unread counts', (tester) async {
    final adapter = FakeAdapter((o) {
      if (o.path == '/doctor/approved') return jsonReply(200, {'success': true, 'data': _doctors});
      if (o.path == '/patient/chats') {
        return jsonReply(200, {
          'success': true,
          'data': [
            {
              'threadId': 't9',
              'doctor': {'id': 'd2', 'name': 'Imran Shah', 'specialization': 'Cardiologist'},
              'status': 'open',
              'unreadCount': 2,
              'lastMessagePreview': 'Please take the ECG',
              'lastMessageAt': '2030-01-15T09:00:00Z',
            },
          ],
        });
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final container = await _patient(tester, adapter);
    await tester.pumpWidget(UncontrolledProviderScope(
      container: container,
      child: const MaterialApp(home: PatientChatScreen()),
    ));
    await _settle(tester);
    await tester.tap(find.text('My chats'));
    await tester.pump();
    expect(find.text('Please take the ECG'), findsOneWidget);
    expect(find.text('2'), findsWidgets);
  });

  testWidgets('ask all doctors: validates, sends, and shows answers', (tester) async {
    final questions = <Map<String, dynamic>>[];
    final adapter = FakeAdapter((o) {
      if (o.path == '/patient/questions' && o.method == 'GET') {
        return jsonReply(200, {'success': true, 'data': questions});
      }
      if (o.path == '/patient/questions' && o.method == 'POST') {
        final b = _body(o.data);
        final q = {
          'questionId': 'q1',
          'title': b['title'],
          'body': b['body'],
          'category': b['category'] ?? '',
          'status': 'open',
          'answerCount': 1,
          'unreadAnswerCount': 1,
          'createdAt': '2030-01-15T09:00:00Z',
        };
        questions.add(q);
        return jsonReply(201, {'success': true, 'data': {'question': q}});
      }
      if (o.path == '/patient/questions/q1') {
        return jsonReply(200, {
          'success': true,
          'data': {
            'question': questions.first,
            'answers': [
              {
                'answerId': 'a1',
                'doctor': {'id': 'd1', 'name': 'Sana Malik', 'specialization': 'Dermatologist'},
                'body': 'Drink fluids and rest.',
                'isHelpful': false,
                'createdAt': '2030-01-15T10:00:00Z',
              },
            ],
          },
        });
      }
      if (o.path == '/patient/questions/q1/answers/a1/helpful') {
        return jsonReply(200, {'success': true});
      }
      return jsonReply(404, {'success': false, 'message': 'Not found'});
    });
    final container = await _patient(tester, adapter);
    await tester.pumpWidget(UncontrolledProviderScope(
      container: container,
      child: const MaterialApp(home: AskDoctorsScreen()),
    ));
    await _settle(tester);

    expect(find.text('Ask every doctor at once'), findsOneWidget);
    await tester.tap(find.text('Ask a question'));
    await _settle(tester);

    // Empty form is refused before any request.
    await tester.ensureVisible(find.byKey(const Key('ask-submit')));
    await tester.tap(find.byKey(const Key('ask-submit')));
    await tester.pump();
    expect(find.text('Please add a short title.'), findsOneWidget);
    expect(find.text('Please provide your age (0-120).'), findsOneWidget);
    expect(adapter.requests.any((r) => r.method == 'POST'), isFalse);

    await tester.enterText(find.byKey(const Key('ask-title')), 'Fever for 3 days');
    await tester.enterText(find.byKey(const Key('ask-body')), 'High fever every evening.');
    await tester.enterText(find.byKey(const Key('ask-age')), '34');
    await tester.ensureVisible(find.byKey(const Key('ask-submit')));
    await tester.tap(find.byKey(const Key('ask-submit')));
    await _settle(tester);

    final post = adapter.requests.firstWhere((r) => r.method == 'POST');
    final body = _body(post.data);
    expect(body['title'], 'Fever for 3 days');
    expect(body['age'], 34);
    expect(body.containsKey('category'), isFalse);

    expect(find.text('Fever for 3 days'), findsOneWidget);
    expect(find.text('1 new'), findsOneWidget);

    await tester.tap(find.text('Fever for 3 days'));
    await _settle(tester);
    expect(find.text('Drink fluids and rest.'), findsOneWidget);
    expect(find.text('Dr. Sana Malik'), findsOneWidget);

    await tester.tap(find.text('Mark helpful'));
    await _settle(tester);
    final helpful = adapter.requests.firstWhere((r) => r.path.endsWith('/helpful'));
    expect(_body(helpful.data)['isHelpful'], isTrue);
  });
}
