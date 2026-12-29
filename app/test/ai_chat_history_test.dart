import 'dart:convert';

import 'package:app/features/patient/data/ai_chat_history.dart';
import 'package:flutter_test/flutter_test.dart';

AiChatSession session(String id, {int at = 0, int turns = 2}) => AiChatSession(
  id: id,
  title: 'Chat $id',
  updatedAt: DateTime.fromMillisecondsSinceEpoch(at),
  messages: [
    for (var i = 0; i < turns; i++)
      AiChatMessage(isUser: i.isEven, content: 'line $i'),
  ],
);

void main() {
  late InMemoryAiChatStore store;
  late AiChatHistory history;

  setUp(() {
    store = InMemoryAiChatStore();
    history = AiChatHistory(store: store);
  });

  group('AiChatHistory', () {
    test('saves a conversation and reads it back', () async {
      await history.save('p1', session('a', at: 100));

      final loaded = await history.load('p1');
      expect(loaded, hasLength(1));
      expect(loaded.first.id, 'a');
      expect(loaded.first.messages, hasLength(2));
      expect(loaded.first.messages.first.isUser, isTrue);
    });

    test('lists the newest conversation first', () async {
      await history.save('p1', session('old', at: 100));
      await history.save('p1', session('new', at: 900));

      final loaded = await history.load('p1');
      expect([for (final s in loaded) s.id], ['new', 'old']);
    });

    test('replaces instead of duplicating the same session', () async {
      await history.save('p1', session('a', at: 100, turns: 2));
      await history.save('p1', session('a', at: 200, turns: 4));

      final loaded = await history.load('p1');
      expect(loaded, hasLength(1));
      expect(loaded.first.messages, hasLength(4));
      expect(loaded.first.updatedAt.millisecondsSinceEpoch, 200);
    });

    test('keeps only the newest sessions', () async {
      for (var i = 0; i < AiChatHistory.maxSessions + 3; i++) {
        await history.save('p1', session('s$i', at: i));
      }

      final loaded = await history.load('p1');
      expect(loaded, hasLength(AiChatHistory.maxSessions));
      expect(loaded.first.id, 's${AiChatHistory.maxSessions + 2}');
      // The three oldest were dropped.
      expect(loaded.last.id, 's3');
    });

    test('never stores a conversation without an account', () async {
      await history.save('', session('a'));

      expect(await history.load(''), isEmpty);
      expect(store.data, isEmpty);
    });

    test('one patient can never see another patient history', () async {
      await history.save('p1', session('a'));

      expect(await history.load('p2'), isEmpty);
      expect(await history.load('p1'), hasLength(1));
    });

    test('forget removes only the named conversation', () async {
      await history.save('p1', session('a', at: 10));
      await history.save('p1', session('b', at: 20));

      await history.forget('p1', 'a');

      final loaded = await history.load('p1');
      expect([for (final s in loaded) s.id], ['b']);
    });

    test('clearAll empties the list but leaves other patients alone', () async {
      await history.save('p1', session('a'));
      await history.save('p2', session('b'));

      await history.clearAll('p1');

      expect(await history.load('p1'), isEmpty);
      expect(await history.load('p2'), hasLength(1));
    });

    test('overlapping saves do not lose a conversation', () async {
      // Two writes started back to back, before either has finished.
      await Future.wait([
        history.save('p1', session('a', at: 10)),
        history.save('p1', session('b', at: 20)),
      ]);

      expect(await history.load('p1'), hasLength(2));
    });
  });

  group('AiChatHistory.trimMessages', () {
    test('keeps the newest messages when the thread is too long', () {
      final messages = [
        for (var i = 0; i < 90; i++)
          AiChatMessage(isUser: i.isEven, content: '$i'),
      ];

      final trimmed = AiChatHistory.trimMessages(messages);

      expect(trimmed, hasLength(AiChatHistory.maxMessages));
      expect(trimmed.first.content, '30');
      expect(trimmed.last.content, '89');
    });

    test('leaves a short thread untouched', () {
      final messages = [
        for (var i = 0; i < 5; i++) AiChatMessage(isUser: i.isEven, content: '$i'),
      ];

      expect(AiChatHistory.trimMessages(messages), same(messages));
    });
  });

  group('AiChatSession serialisation', () {
    test('round-trips through JSON', () {
      final original = AiChatSession(
        id: 'c1',
        title: 'Chest pain when I climb stairs',
        updatedAt: _epoch,
        messages: const [
          AiChatMessage(isUser: true, content: 'chest pain when I climb stairs'),
          AiChatMessage(isUser: false, content: 'How long has this been happening?'),
        ],
      );

      final decoded = jsonDecode(jsonEncode(original.toJson()));
      final restored = AiChatSession.fromJson(decoded as Map<String, dynamic>);

      expect(restored.id, original.id);
      expect(restored.title, original.title);
      expect(restored.updatedAt.millisecondsSinceEpoch, original.updatedAt.millisecondsSinceEpoch);
      expect(restored.messages, hasLength(2));
      expect(restored.messages.first.isUser, isTrue);
      expect(restored.messages.last.content, 'How long has this been happening?');
    });

    test('tolerates an entry with missing fields', () {
      final restored = AiChatSession.fromJson(const {});

      expect(restored.id, '');
      expect(restored.title, '');
      expect(restored.messages, isEmpty);
      expect(restored.updatedAt, DateTime.fromMillisecondsSinceEpoch(0));
    });
  });

  group('InMemoryAiChatStore', () {
    test('treats an empty write as a delete', () async {
      await store.write('p1', [session('a')]);
      await store.write('p1', const []);

      expect(store.data.containsKey('p1'), isFalse);
    });

    test('copies the list so callers cannot mutate stored state', () async {
      final sessions = [session('a')];
      await store.write('p1', sessions);
      sessions.clear();

      expect(await store.read('p1'), hasLength(1));
    });
  });
}

final _epoch = DateTime.utc(2026, 1, 1);
