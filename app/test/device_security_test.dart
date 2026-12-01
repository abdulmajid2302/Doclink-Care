import 'dart:convert';

import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

Map<String, dynamic> _body(RequestOptions o) =>
    o.data is String ? jsonDecode(o.data as String) as Map<String, dynamic> : Map<String, dynamic>.from(o.data as Map);

ResponseBody _withHeader(int status, Map<String, dynamic> body, String name, String value) => ResponseBody.fromString(
      jsonEncode(body),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
        name: [value],
      },
    );

void main() {
  test('a new device gets a challenge, and the emailed code finishes sign-in', () async {
    final adapter = FakeAdapter((o) {
      if (o.path == '/patient/login') {
        return jsonReply(200, {
          'success': true,
          'requiresDeviceVerification': true,
          'challengeId': 'c' * 48,
          'maskedEmail': 'ay****@example.com',
          'message': 'New device. We sent a 6-digit code to ay****@example.com.',
        });
      }
      if (o.path == '/auth/device/verify') {
        return jsonReply(200, {'success': true, 'token': 'jwt-1', 'data': {'_id': 'p1', 'name': 'Ayesha'}});
      }
      return jsonReply(404, {'success': false});
    });
    final storage = MemoryTokenStorage();
    final c = testContainer(adapter: adapter, storage: storage);
    addTearDown(c.dispose);
    await c.read(sessionProvider.notifier).restore();

    final challenge = await c.read(sessionProvider.notifier).loginPatient(email: 'ayesha@example.com', password: 'Secret123');
    expect(challenge, isNotNull);
    expect(c.read(sessionProvider).isSignedIn, isFalse);
    expect(_body(adapter.requests.first)['deviceId'], storage.device);

    await c.read(sessionProvider.notifier).verifyDevice(challenge!, '123456');
    final verify = adapter.requests.last;
    expect(_body(verify)['code'], '123456');
    expect(_body(verify)['deviceId'], storage.device);
    expect(c.read(sessionProvider).isSignedIn, isTrue);
    expect(storage.session?.token, 'jwt-1');
  });

  test('a known device signs in straight away', () async {
    final adapter = FakeAdapter((o) => jsonReply(200, {'success': true, 'token': 'jwt-2', 'data': {'name': 'Ayesha'}}));
    final c = testContainer(adapter: adapter);
    addTearDown(c.dispose);
    await c.read(sessionProvider.notifier).restore();
    final challenge = await c.read(sessionProvider.notifier).loginPatient(email: 'a@example.com', password: 'Secret123');
    expect(challenge, isNull);
    expect(c.read(sessionProvider).token, 'jwt-2');
  });

  test('a refreshed token from the server replaces the stored one', () async {
    final adapter = FakeAdapter((o) => _withHeader(200, {'success': true, 'data': {}}, 'x-auth-token', 'jwt-new'));
    final storage = MemoryTokenStorage(const StoredSession(token: 'jwt-old', role: 'patient', user: {'name': 'A'}));
    final c = testContainer(adapter: adapter, storage: storage);
    addTearDown(c.dispose);
    await c.read(sessionProvider.notifier).restore();
    await c.read(apiClientProvider).get('/patient/appointments');
    expect(c.read(sessionProvider).token, 'jwt-new');
    await Future<void>.delayed(Duration.zero);
    expect(storage.session?.token, 'jwt-new');
  });

  test('server-side idle sign-out explains itself', () async {
    final adapter = FakeAdapter((o) => jsonReply(401, {
          'success': false,
          'message': 'You were signed out after 1 hour of inactivity. Please sign in again.',
          'code': 'SESSION_IDLE',
        }));
    final storage = MemoryTokenStorage(const StoredSession(token: 'jwt', role: 'patient', user: {'name': 'A'}));
    final c = testContainer(adapter: adapter, storage: storage);
    addTearDown(c.dispose);
    await c.read(sessionProvider.notifier).restore();
    await Future<void>.delayed(const Duration(milliseconds: 10));
    expect(c.read(sessionProvider).isSignedIn, isFalse);
    expect(c.read(sessionProvider).notice, contains('1 hour of inactivity'));
    expect(storage.session, isNull);
  });
}
