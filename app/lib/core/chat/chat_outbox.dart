import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../network/api_exception.dart';

/// Where an outgoing message is.
enum OutgoingState { sending, waiting, failed }

/// A message this device has not yet seen confirmed by the server.
class OutgoingMessage {
  OutgoingMessage({
    required this.clientMessageId,
    required this.createdAt,
    this.text = '',
    this.medicalReply,
    this.imageBytes,
    this.imageName,
    this.imageMime,
    this.state = OutgoingState.sending,
    this.error,
    this.attempts = 0,
  });

  final String clientMessageId;
  final DateTime createdAt;
  final String text;
  final Map<String, dynamic>? medicalReply;
  final List<int>? imageBytes;
  final String? imageName;
  final String? imageMime;
  OutgoingState state;

  /// Shown when the server refused the message for good.
  String? error;
  int attempts;

  bool get isImage => imageBytes != null;

  Map<String, dynamic> toJson() => {
        'id': clientMessageId,
        'at': createdAt.toIso8601String(),
        'text': text,
        'medicalReply': ?medicalReply,
      };

  static OutgoingMessage? fromJson(Object? raw) {
    if (raw is! Map) return null;
    final id = raw['id']?.toString() ?? '';
    if (id.isEmpty) return null;
    return OutgoingMessage(
      clientMessageId: id,
      createdAt: DateTime.tryParse(raw['at']?.toString() ?? '') ?? DateTime.now(),
      text: raw['text']?.toString() ?? '',
      medicalReply: raw['medicalReply'] is Map ? Map<String, dynamic>.from(raw['medicalReply'] as Map) : null,
      state: OutgoingState.waiting,
    );
  }
}

/// Keeps a small encrypted key-value store for unsent messages.
abstract class OutboxStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

class SecureOutboxStore implements OutboxStore {
  const SecureOutboxStore([this._storage = const FlutterSecureStorage()]);
  final FlutterSecureStorage _storage;

  @override
  Future<String?> read(String key) => _storage.read(key: key);
  @override
  Future<void> write(String key, String value) => _storage.write(key: key, value: value);
  @override
  Future<void> delete(String key) => _storage.delete(key: key);
}

/// Where unsent messages are kept (encrypted device storage in the app).
final outboxStoreProvider = Provider<OutboxStore>((ref) => const SecureOutboxStore());

/// In-memory store (tests, or when device storage is unavailable).
class MemoryOutboxStore implements OutboxStore {
  final Map<String, String> data = {};
  @override
  Future<String?> read(String key) async => data[key];
  @override
  Future<void> write(String key, String value) async => data[key] = value;
  @override
  Future<void> delete(String key) async => data.remove(key);
}

/// Sends one outgoing message; throws [ApiException] on failure.
typedef OutboxSender = Future<void> Function(OutgoingMessage message);

/// WhatsApp-style reliable sending for one chat thread.
///
/// * Every message gets its own ID on this device, so retrying can never make
///   a duplicate (the server ignores a repeat of the same ID).
/// * A message that cannot be sent (offline, server down, timeout) waits and
///   is retried automatically with backoff, and again the moment the live
///   connection comes back. Text messages survive closing the app (stored
///   encrypted on the device).
/// * A message the server refuses for good (e.g. chat closed) is marked
///   failed with the reason; the user can retry or delete it.
class ChatOutbox extends ChangeNotifier {
  ChatOutbox({
    required this.threadId,
    required this.ownerKey,
    required OutboxSender send,
    required VoidCallback onDelivered,
    OutboxStore store = const SecureOutboxStore(),
  })  : _send = send,
        _onDelivered = onDelivered,
        _store = store;

  final String threadId;

  /// Account that owns the queue (so one user never sees another's drafts).
  final String ownerKey;
  final OutboxSender _send;
  final VoidCallback _onDelivered;
  final OutboxStore _store;

  final List<OutgoingMessage> _items = [];
  bool _flushing = false;
  bool _disposed = false;
  Timer? _retryTimer;
  int _backoffStep = 0;

  static const _backoff = [2, 5, 10, 20, 30, 60];

  List<OutgoingMessage> get items => List.unmodifiable(_items);
  bool get hasPending => _items.any((m) => m.state != OutgoingState.failed);

  String get _key => 'chat_outbox_${ownerKey}_$threadId'.replaceAll(RegExp(r'[^A-Za-z0-9_]'), '_');

  static String newClientId() {
    final r = Random.secure();
    return List.generate(24, (_) => r.nextInt(36).toRadixString(36)).join();
  }

  /// Loads messages left unsent from a previous run and tries them again.
  Future<void> restore() async {
    try {
      final raw = await _store.read(_key);
      if (raw == null || raw.isEmpty) return;
      final list = jsonDecode(raw);
      if (list is! List) return;
      for (final e in list) {
        final m = OutgoingMessage.fromJson(e);
        if (m != null && !_items.any((x) => x.clientMessageId == m.clientMessageId)) _items.add(m);
      }
      if (_items.isNotEmpty) {
        _notify();
        unawaited(flush());
      }
    } catch (_) {}
  }

  Future<void> _persist() async {
    try {
      final text = _items.where((m) => !m.isImage && m.state != OutgoingState.failed).map((m) => m.toJson()).toList();
      if (text.isEmpty) {
        await _store.delete(_key);
      } else {
        await _store.write(_key, jsonEncode(text));
      }
    } catch (_) {}
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  /// Queues a message and starts sending it.
  Future<void> enqueue(OutgoingMessage message) async {
    _items.add(message);
    _notify();
    await _persist();
    await flush();
  }

  /// Sends everything that is waiting, oldest first, one at a time (keeps order).
  Future<void> flush() async {
    if (_flushing || _disposed) return;
    _flushing = true;
    _retryTimer?.cancel();
    var sentAny = false;
    try {
      for (final m in List.of(_items)) {
        if (_disposed) return;
        if (m.state == OutgoingState.failed) continue;
        m.state = OutgoingState.sending;
        m.attempts++;
        _notify();
        try {
          await _send(m);
          _items.remove(m);
          sentAny = true;
          _backoffStep = 0;
          await _persist();
          _notify();
        } on ApiException catch (e) {
          if (_isTemporary(e)) {
            // Keep order: this one and everything after it wait together.
            for (final w in _items) {
              if (w.state != OutgoingState.failed) w.state = OutgoingState.waiting;
            }
            _notify();
            _scheduleRetry();
            break;
          }
          m.state = OutgoingState.failed;
          m.error = e.message;
          await _persist();
          _notify();
        }
      }
    } finally {
      _flushing = false;
      if (sentAny) _onDelivered();
    }
  }

  static bool _isTemporary(ApiException e) =>
      e.kind == ApiErrorKind.network ||
      e.kind == ApiErrorKind.timeout ||
      e.kind == ApiErrorKind.server ||
      e.statusCode == 429;

  void _scheduleRetry() {
    if (_disposed) return;
    final seconds = _backoff[min(_backoffStep, _backoff.length - 1)];
    _backoffStep++;
    _retryTimer?.cancel();
    _retryTimer = Timer(Duration(seconds: seconds), () => unawaited(flush()));
  }

  /// The live connection came back: try again right away.
  void onReconnected() {
    _backoffStep = 0;
    unawaited(flush());
  }

  /// User asked to retry a failed message.
  Future<void> retry(String clientMessageId) async {
    for (final m in _items) {
      if (m.clientMessageId == clientMessageId) {
        m.state = OutgoingState.waiting;
        m.error = null;
      }
    }
    _notify();
    await _persist();
    await flush();
  }

  Future<void> remove(String clientMessageId) async {
    _items.removeWhere((m) => m.clientMessageId == clientMessageId);
    _notify();
    await _persist();
  }

  /// Drops items the server already has (seen in the thread by client ID).
  void reconcile(Iterable<String> serverClientIds) {
    final known = serverClientIds.toSet();
    final before = _items.length;
    _items.removeWhere((m) => known.contains(m.clientMessageId) && m.state != OutgoingState.sending);
    if (_items.length != before) {
      unawaited(_persist());
      _notify();
    }
  }

  @override
  void dispose() {
    _disposed = true;
    _retryTimer?.cancel();
    super.dispose();
  }
}
