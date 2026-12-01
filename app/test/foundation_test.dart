import 'dart:io';

import 'package:app/core/auth/apple/apple_auth.dart';
import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/core/network/api_client.dart';
import 'package:app/core/network/api_exception.dart';
import 'package:app/core/router/route_guard.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fakes.dart';

const _patient = {'_id': 'p1', 'name': 'Ayesha', 'email': 'a@example.com'};

SessionState _signedIn(UserRole role) => SessionState(
      status: SessionStatus.signedIn,
      role: role,
      token: 't',
    );

void main() {
  group('route guard', () {
    const guest = SessionState(status: SessionStatus.signedOut);

    test('nothing but the splash shows before storage is read', () {
      const unknown = SessionState.unknown();
      expect(guardRoute(unknown, '/splash'), isNull);
      expect(guardRoute(unknown, '/doctor/home'), '/splash');
    });

    test('guests may browse the patient dashboard, like the web', () {
      expect(guardRoute(guest, '/patient'), isNull);
      expect(guardRoute(guest, '/patient/login'), isNull);
    });

    test('guests are sent to the matching login for protected portals', () {
      expect(guardRoute(guest, '/doctor/home'), '/doctor/login');
      expect(guardRoute(guest, '/doctor/appointments'), '/doctor/login');
      expect(guardRoute(guest, '/assistant/home'), '/assistant/login');
    });

    test('doctor pending and rejected screens stay public', () {
      expect(guardRoute(guest, '/doctor/pending'), isNull);
      expect(guardRoute(guest, '/doctor/rejected'), isNull);
      expect(guardRoute(guest, '/doctor/signup'), isNull);
    });

    test('a signed-in user cannot open another role\'s portal', () {
      expect(guardRoute(_signedIn(UserRole.patient), '/doctor/home'), '/patient');
      expect(guardRoute(_signedIn(UserRole.doctor), '/assistant/home'),
          '/doctor/home');
      expect(guardRoute(_signedIn(UserRole.assistant), '/doctor/patients'),
          '/assistant/home');
    });

    test('a signed-in user is sent home from login screens', () {
      expect(guardRoute(_signedIn(UserRole.doctor), '/doctor/login'),
          '/doctor/home');
      expect(guardRoute(_signedIn(UserRole.patient), '/patient/login'),
          '/patient');
    });

    test('a signed-in user reaches their own portal', () {
      expect(guardRoute(_signedIn(UserRole.doctor), '/doctor/home'), isNull);
      expect(guardRoute(_signedIn(UserRole.assistant), '/assistant/home'),
          isNull);
    });
  });

  group('session', () {
    test('login stores the token securely and sends it as Bearer', () async {
      final storage = MemoryTokenStorage();
      final adapter = FakeAdapter((o) {
        if (o.path == '/patient/login') {
          return jsonReply(200, {'success': true, 'token': 'jwt-1', 'data': _patient});
        }
        return jsonReply(200, {'success': true, 'data': _patient});
      });
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);

      await c.read(sessionProvider.notifier).restore();
      expect(c.read(sessionProvider).status, SessionStatus.signedOut);

      await c
          .read(sessionProvider.notifier)
          .loginPatient(email: ' a@example.com ', password: 'secret123');

      final s = c.read(sessionProvider);
      expect(s.isSignedIn, isTrue);
      expect(s.role, UserRole.patient);
      expect(s.userName, 'Ayesha');
      expect(storage.session?.token, 'jwt-1');
      expect(SessionBridge.token, 'jwt-1');

      final login = adapter.requests.first;
      expect(login.headers.containsKey('Authorization'), isFalse);
      expect((login.data as Map)['email'], 'a@example.com');
      expect((login.data as Map).containsKey('turnstileToken'), isFalse);

      await c.read(apiClientProvider).get('/patient/appointments');
      expect(adapter.requests.last.headers['Authorization'], 'Bearer jwt-1');
    });

    test('wrong password surfaces the server message and no session', () async {
      final adapter = FakeAdapter((o) => jsonReply(
          401, {'success': false, 'message': 'Invalid email or password'}));
      final c = testContainer(adapter: adapter);
      addTearDown(c.dispose);
      await c.read(sessionProvider.notifier).restore();

      await expectLater(
        c.read(sessionProvider.notifier).loginPatient(email: 'a@b.co', password: 'x'),
        throwsA(isA<ApiException>()
            .having((e) => e.message, 'message', 'Invalid email or password')
            .having((e) => e.kind, 'kind', ApiErrorKind.unauthorized)),
      );
      expect(c.read(sessionProvider).isSignedIn, isFalse);
    });

    test('an unreachable server never signs anyone in', () async {
      final adapter = FakeAdapter((o) => throw DioException.connectionError(
            requestOptions: o,
            reason: 'refused',
            error: const SocketException('refused'),
          ));
      final storage = MemoryTokenStorage();
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);
      await c.read(sessionProvider.notifier).restore();

      await expectLater(
        c.read(sessionProvider.notifier).loginDoctor(email: 'd@b.co', password: 'x'),
        throwsA(isA<ApiException>()
            .having((e) => e.kind, 'kind', ApiErrorKind.network)
            .having((e) => e.isRetryable, 'retryable', isTrue)),
      );
      expect(c.read(sessionProvider).isSignedIn, isFalse);
      expect(storage.session, isNull);
    });

    test('unapproved doctor login exposes verificationStatus', () async {
      final adapter = FakeAdapter((o) => jsonReply(403, {
            'success': false,
            'message': 'Your account is pending admin approval. Please wait for verification.',
            'verificationStatus': 'pending',
          }));
      final c = testContainer(adapter: adapter);
      addTearDown(c.dispose);
      await c.read(sessionProvider.notifier).restore();

      await expectLater(
        c.read(sessionProvider.notifier).loginDoctor(email: 'd@b.co', password: 'x'),
        throwsA(isA<ApiException>().having(
            (e) => e.data['verificationStatus'], 'verificationStatus', 'pending')),
      );
    });

    test('restore keeps the saved session and refreshes the profile', () async {
      final storage = MemoryTokenStorage(const StoredSession(
          token: 'jwt-old', role: 'doctor', user: {'name': 'Dr. Cached'}));
      final adapter = FakeAdapter((o) => jsonReply(200, {
            'success': true,
            'data': {'_id': 'd1', 'name': 'Dr. Fresh'}
          }));
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);

      await c.read(sessionProvider.notifier).restore();
      expect(c.read(sessionProvider).userName, 'Dr. Cached');

      await c.read(sessionProvider.notifier).refreshProfile();
      expect(adapter.requests.last.path, '/doctor/profile');
      expect(c.read(sessionProvider).userName, 'Dr. Fresh');
      expect(storage.session?.user['name'], 'Dr. Fresh');
    });

    test('restore while offline keeps the user signed in', () async {
      final storage = MemoryTokenStorage(const StoredSession(
          token: 'jwt-old', role: 'patient', user: _patient));
      final adapter = FakeAdapter((o) => throw DioException.connectionError(
          requestOptions: o, reason: 'offline'));
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);

      await c.read(sessionProvider.notifier).restore();
      await c.read(sessionProvider.notifier).refreshProfile();
      expect(c.read(sessionProvider).isSignedIn, isTrue);
      expect(storage.session, isNotNull);
    });

    test('an expired token signs the user out with a notice', () async {
      final storage = MemoryTokenStorage(const StoredSession(
          token: 'jwt-old', role: 'doctor', user: {'name': 'Dr. A'}));
      final adapter = FakeAdapter((o) => jsonReply(401, {
            'success': false,
            'message': 'Session expired or signed out. Please sign in again.',
            'code': 'SESSION_REVOKED',
          }));
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);

      await c.read(sessionProvider.notifier).restore();
      await c.read(sessionProvider.notifier).refreshProfile();
      await Future<void>.delayed(Duration.zero);

      final s = c.read(sessionProvider);
      expect(s.isSignedIn, isFalse);
      expect(s.token, isNull);
      expect(storage.session, isNull);
      expect(SessionBridge.token, isNull);
      // The doctor portal now redirects to the doctor login.
      expect(guardRoute(s, '/doctor/home'), '/doctor/login');
      expect(c.read(sessionProvider.notifier).takeNotice(),
          'Your session has expired. Please sign in again.');
      expect(c.read(sessionProvider.notifier).takeNotice(), isNull);
    });

    test('a suspended account is signed out with the server reason', () async {
      final storage = MemoryTokenStorage(const StoredSession(
          token: 'jwt-old', role: 'patient', user: _patient));
      final adapter = FakeAdapter((o) => jsonReply(403, {
            'success': false,
            'message': 'Your account has been suspended. Please contact admin.',
            'suspended': true,
          }));
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);

      await c.read(sessionProvider.notifier).restore();
      await c.read(sessionProvider.notifier).refreshProfile();
      await Future<void>.delayed(Duration.zero);

      expect(c.read(sessionProvider).isSignedIn, isFalse);
      expect(c.read(sessionProvider).notice,
          'Your account has been suspended. Please contact admin.');
    });

    test('logout clears the session even when the server call fails', () async {
      final storage = MemoryTokenStorage(const StoredSession(
          token: 'jwt-old', role: 'patient', user: _patient));
      final adapter = FakeAdapter((o) {
        if (o.path == '/patient/logout') {
          throw DioException.connectionError(requestOptions: o, reason: 'offline');
        }
        return jsonReply(200, {'success': true, 'data': _patient});
      });
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);

      await c.read(sessionProvider.notifier).restore();
      await c.read(sessionProvider.notifier).logout();

      expect(adapter.requests.any((r) => r.path == '/patient/logout'), isTrue);
      expect(c.read(sessionProvider).status, SessionStatus.signedOut);
      expect(c.read(sessionProvider).notice, isNull);
      expect(storage.session, isNull);
    });
  });

  group('api client', () {
    test('a hosting error page (e.g. Render "Service Suspended") says the server is unavailable',
        () async {
      final adapter = FakeAdapter((o) => htmlReply(503));
      final c = testContainer(adapter: adapter);
      addTearDown(c.dispose);

      await expectLater(
        c.read(apiClientProvider).get('/health'),
        throwsA(isA<ApiException>()
            .having((e) => e.kind, 'kind', ApiErrorKind.server)
            .having((e) => e.message, 'message', ApiClient.serverUnavailableError)),
      );
    });

    test('google sign-in sends the ID token and starts a patient session', () async {
      final adapter = FakeAdapter((o) {
        expect(o.path, '/patient/google-login');
        final body = o.data is Map ? o.data as Map : const {};
        expect(body['credential'], 'google-id-token');
        return jsonReply(200, {
          'success': true,
          'token': 'jwt-google',
          'data': {'_id': 'p1', 'name': 'Ali', 'email': 'ali@example.com'},
        });
      });
      final storage = MemoryTokenStorage();
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);
      await c.read(sessionProvider.notifier).restore();

      await c.read(sessionProvider.notifier).loginPatientWithGoogle('google-id-token');
      expect(c.read(sessionProvider).role, UserRole.patient);
      expect(storage.session?.token, 'jwt-google');
    });

    test('apple sign-in sends the token, raw nonce and name, and starts a patient session', () async {
      final adapter = FakeAdapter((o) {
        expect(o.path, '/patient/apple-login');
        final body = o.data is Map ? o.data as Map : const {};
        expect(body['identityToken'], 'apple-id-token');
        expect(body['nonce'], 'raw-nonce');
        expect(body['givenName'], 'Sara');
        expect(body.containsKey('familyName'), isFalse);
        return jsonReply(200, {
          'success': true,
          'token': 'jwt-apple',
          'data': {'_id': 'p2', 'name': 'Sara', 'email': 'x@privaterelay.appleid.com', 'signsInWithApple': true},
        });
      });
      final storage = MemoryTokenStorage();
      final c = testContainer(adapter: adapter, storage: storage);
      addTearDown(c.dispose);
      await c.read(sessionProvider.notifier).restore();

      await c
          .read(sessionProvider.notifier)
          .loginPatientWithApple(identityToken: 'apple-id-token', nonce: 'raw-nonce', givenName: 'Sara');
      expect(c.read(sessionProvider).role, UserRole.patient);
      expect(storage.session?.token, 'jwt-apple');
    });

    test('the Apple button stays hidden until APPLE_SIGN_IN is switched on', () {
      expect(AppleAuth.isAvailable, isFalse);
    });

    test('timeouts are reported as timeouts', () async {
      final adapter = FakeAdapter((o) => throw DioException.receiveTimeout(
          timeout: const Duration(seconds: 5), requestOptions: o));
      final c = testContainer(adapter: adapter);
      addTearDown(c.dispose);

      await expectLater(
        c.read(apiClientProvider).get('/doctor/approved'),
        throwsA(isA<ApiException>()
            .having((e) => e.kind, 'kind', ApiErrorKind.timeout)),
      );
    });

    test('validation errors carry the field and status', () async {
      final adapter = FakeAdapter((o) => jsonReply(409, {
            'success': false,
            'message': 'This email address is already in use. Please sign in instead.',
            'field': 'email',
          }));
      final c = testContainer(adapter: adapter);
      addTearDown(c.dispose);

      await expectLater(
        c.read(apiClientProvider).post('/patient/signup', body: {}),
        throwsA(isA<ApiException>()
            .having((e) => e.field, 'field', 'email')
            .having((e) => e.statusCode, 'status', 409)
            .having((e) => e.isRetryable, 'retryable', isFalse)),
      );
    });
  });
}
