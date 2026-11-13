import 'package:app/core/chat/chat_outbox.dart';
import 'package:app/core/network/api_exception.dart';
import 'package:flutter_test/flutter_test.dart';

OutgoingMessage _msg(String text) =>
    OutgoingMessage(clientMessageId: ChatOutbox.newClientId(), createdAt: DateTime.now(), text: text);

void main() {
  test('offline messages wait, keep their order, and go out once on reconnect', () async {
    final store = MemoryOutboxStore();
    final sent = <String>[];
    final ids = <String>[];
    var online = false;
    var delivered = 0;
    final box = ChatOutbox(
      threadId: 't1',
      ownerKey: 'patient_p1',
      store: store,
      onDelivered: () => delivered++,
      send: (m) async {
        if (!online) throw const ApiException(kind: ApiErrorKind.network, message: 'offline');
        sent.add(m.text);
        ids.add(m.clientMessageId);
      },
    );
    addTearDown(box.dispose);

    await box.enqueue(_msg('first'));
    await box.enqueue(_msg('second'));
    expect(sent, isEmpty);
    expect(box.items.map((m) => m.state), everyElement(OutgoingState.waiting));
    expect(store.data, isNotEmpty); // survives closing the app

    online = true;
    box.onReconnected();
    await Future<void>.delayed(const Duration(milliseconds: 20));
    expect(sent, ['first', 'second']);
    expect(ids.toSet().length, 2);
    expect(box.items, isEmpty);
    expect(store.data, isEmpty);
    expect(delivered, 1);
  });

  test('a retry reuses the same message ID (no duplicates on the server)', () async {
    final seen = <String>[];
    var fail = true;
    final box = ChatOutbox(
      threadId: 't1',
      ownerKey: 'o',
      store: MemoryOutboxStore(),
      onDelivered: () {},
      send: (m) async {
        seen.add(m.clientMessageId);
        if (fail) throw const ApiException(kind: ApiErrorKind.timeout, message: 'slow');
      },
    );
    addTearDown(box.dispose);
    await box.enqueue(_msg('hello'));
    fail = false;
    box.onReconnected();
    await Future<void>.delayed(const Duration(milliseconds: 20));
    expect(seen.length, 2);
    expect(seen.toSet().length, 1);
  });

  test('a refused message is marked failed with the reason and can be removed', () async {
    final box = ChatOutbox(
      threadId: 't1',
      ownerKey: 'o',
      store: MemoryOutboxStore(),
      onDelivered: () {},
      send: (m) async => throw const ApiException(kind: ApiErrorKind.rejected, message: 'This chat has been closed.', statusCode: 400),
    );
    addTearDown(box.dispose);
    await box.enqueue(_msg('hi'));
    expect(box.items.single.state, OutgoingState.failed);
    expect(box.items.single.error, 'This chat has been closed.');
    await box.remove(box.items.single.clientMessageId);
    expect(box.items, isEmpty);
  });

  test('unsent text is restored after the app restarts', () async {
    final store = MemoryOutboxStore();
    final first = ChatOutbox(
      threadId: 't9',
      ownerKey: 'o',
      store: store,
      onDelivered: () {},
      send: (m) async => throw const ApiException(kind: ApiErrorKind.network, message: 'offline'),
    );
    await first.enqueue(_msg('still here'));
    first.dispose();

    final sent = <String>[];
    final second = ChatOutbox(
      threadId: 't9',
      ownerKey: 'o',
      store: store,
      onDelivered: () {},
      send: (m) async => sent.add(m.text),
    );
    addTearDown(second.dispose);
    await second.restore();
    await Future<void>.delayed(const Duration(milliseconds: 20));
    expect(sent, ['still here']);
  });
}
