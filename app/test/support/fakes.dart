import 'dart:convert';
import 'dart:typed_data';

import 'package:app/core/auth/session.dart';
import 'package:app/core/auth/token_storage.dart';
import 'package:app/core/chat/chat_outbox.dart';
import 'package:app/core/network/api_client.dart';
import 'package:app/core/realtime/realtime.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// In-memory replacement for the device keystore.
class MemoryTokenStorage implements TokenStorage {
  MemoryTokenStorage([this.session]);

  StoredSession? session;

  @override
  Future<StoredSession?> read() async => session;

  @override
  Future<void> write(StoredSession value) async => session = value;

  @override
  Future<void> clear() async => session = null;

  String device = 'test-device-0123456789abcdef';

  @override
  Future<String> deviceId() async => device;
}

typedef FakeHandler = ResponseBody Function(RequestOptions options);

/// Answers Dio requests from a function instead of the network.
class FakeAdapter implements HttpClientAdapter {
  FakeAdapter(this.handler);

  FakeHandler handler;
  final List<RequestOptions> requests = [];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    return handler(options);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody jsonReply(int status, Map<String, dynamic> body) =>
    ResponseBody.fromString(
      jsonEncode(body),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );

ResponseBody htmlReply(int status) => ResponseBody.fromString(
      '<html><title>Just a moment...</title></html>',
      status,
      headers: {
        Headers.contentTypeHeader: ['text/html; charset=UTF-8'],
      },
    );

/// A container whose API client talks to [adapter] and whose storage is
/// [storage], with everything else real.
ProviderContainer testContainer({
  required FakeAdapter adapter,
  MemoryTokenStorage? storage,
}) {
  late ProviderContainer container;
  container = ProviderContainer(
    overrides: [
      tokenStorageProvider.overrideWithValue(storage ?? MemoryTokenStorage()),
      // No live socket in tests (it would try to reach a real server).
      realtimeProvider.overrideWithValue(null),
      outboxStoreProvider.overrideWithValue(MemoryOutboxStore()),
      apiClientProvider.overrideWith((ref) {
        final dio = Dio()..httpClientAdapter = adapter;
        return ApiClient(
          baseUrl: 'http://test.local/api',
          timeout: const Duration(seconds: 5),
          readToken: () => ref.read(sessionProvider).token,
          onSessionInvalid: (e) =>
              ref.read(sessionProvider.notifier).handleSessionInvalid(e),
          onTokenRefreshed: (t) =>
              ref.read(sessionProvider.notifier).adoptRefreshedToken(t),
          dio: dio,
        );
      }),
    ],
  );
  return container;
}
