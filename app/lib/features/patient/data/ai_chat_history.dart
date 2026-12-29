import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// One line of a saved conversation. Text only — images and analysis payloads
/// are never written to disk, which keeps the record small and avoids keeping
/// a copy of a lab photo on the phone.
class AiChatMessage {
  const AiChatMessage({required this.isUser, required this.content});

  final bool isUser;
  final String content;

  factory AiChatMessage.fromJson(Map<String, dynamic> json) => AiChatMessage(
    isUser: json['u'] == true,
    content: (json['c'] ?? '').toString(),
  );

  Map<String, dynamic> toJson() => {'u': isUser, 'c': content};
}

/// One saved conversation from the AI assistant.
class AiChatSession {
  const AiChatSession({
    required this.id,
    required this.title,
    required this.updatedAt,
    required this.messages,
  });

  final String id;
  final String title;
  final DateTime updatedAt;
  final List<AiChatMessage> messages;

  factory AiChatSession.fromJson(Map<String, dynamic> json) => AiChatSession(
    id: (json['id'] ?? '').toString(),
    title: (json['title'] ?? '').toString(),
    updatedAt: DateTime.fromMillisecondsSinceEpoch(
      (json['at'] as num?)?.toInt() ?? 0,
    ),
    messages: [
      for (final m in (json['m'] as List?) ?? const [])
        if (m is Map<String, dynamic>) AiChatMessage.fromJson(m),
    ],
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'title': title,
    'at': updatedAt.millisecondsSinceEpoch,
    'm': [for (final m in messages) m.toJson()],
  };
}

/// Where the history is kept. Kept behind an interface so tests can run against
/// the in-memory double without touching the platform keystore.
abstract class AiChatStore {
  Future<List<AiChatSession>> read(String patientId);
  Future<void> write(String patientId, List<AiChatSession> sessions);
  Future<void> clear(String patientId);
}

/// Encrypted at rest: `flutter_secure_storage` puts the value behind the
/// Android Keystore / iOS Keychain, so the bytes on disk are useless without
/// the device's own credentials. The entry is namespaced by account so one
/// patient's history can never be handed to another who signs in on the same
/// phone — and it survives sign-out, so signing back in restores it.
class SecureAiChatStore implements AiChatStore {
  const SecureAiChatStore([this._storage = const FlutterSecureStorage()]);

  final FlutterSecureStorage _storage;

  static const String _prefix = 'doclink_ai_chats_v1';

  String _key(String patientId) => '$_prefix:$patientId';

  @override
  Future<List<AiChatSession>> read(String patientId) async {
    final String? raw;
    try {
      raw = await _storage.read(key: _key(patientId));
    } catch (_) {
      // Keystore unavailable (rare: device locked out, storage full).
      return const [];
    }
    if (raw == null || raw.isEmpty) return const [];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const [];
      return [
        for (final item in decoded)
          if (item is Map<String, dynamic>) AiChatSession.fromJson(item),
      ];
    } on FormatException {
      // Unreadable entry: drop it once rather than fail every time the modal
      // opens. The patient can always start a fresh conversation.
      try {
        await _storage.delete(key: _key(patientId));
      } catch (_) {}
      return const [];
    }
  }

  @override
  Future<void> write(String patientId, List<AiChatSession> sessions) async {
    if (sessions.isEmpty) {
      await clear(patientId);
      return;
    }
    try {
      await _storage.write(
        key: _key(patientId),
        value: jsonEncode([for (final s in sessions) s.toJson()]),
      );
    } catch (_) {
      // Losing a save must never break the conversation itself.
    }
  }

  @override
  Future<void> clear(String patientId) async {
    try {
      await _storage.delete(key: _key(patientId));
    } catch (_) {}
  }
}

/// In-memory double for tests: same contract, nothing touches the keystore.
class InMemoryAiChatStore implements AiChatStore {
  InMemoryAiChatStore([Map<String, List<AiChatSession>>? seed]) : data = {...?seed};

  final Map<String, List<AiChatSession>> data;

  @override
  Future<List<AiChatSession>> read(String patientId) async =>
      [...?data[patientId]];

  @override
  Future<void> write(String patientId, List<AiChatSession> sessions) async {
    if (sessions.isEmpty) {
      data.remove(patientId);
      return;
    }
    data[patientId] = [...sessions];
  }

  @override
  Future<void> clear(String patientId) async {
    data.remove(patientId);
  }
}

/// Keeps the saved conversations bounded and in order.
///
/// Reads and writes are chained so two saves that overlap cannot drop one
/// another: each operation waits for the previous one to finish.
class AiChatHistory {
  AiChatHistory({AiChatStore? store}) : _store = store ?? const SecureAiChatStore();

  final AiChatStore _store;

  static const int maxSessions = 15;
  static const int maxMessages = 60;

  Future<void> _chain = Future<void>.value();

  Future<T> _serial<T>(Future<T> Function() run) {
    final next = _chain.then((_) => run());
    _chain = next.then((_) {}, onError: (_) {});
    return next;
  }

  /// Newest first, so the conversation to reopen is always the first item.
  Future<List<AiChatSession>> load(String patientId) =>
      _serial(() async {
        final sessions = await _store.read(patientId);
        sessions.sort((a, b) => b.updatedAt.compareTo(a.updatedAt));
        return sessions;
      });

  /// Insert or replace one conversation, then trim to the newest [maxSessions].
  Future<void> save(String patientId, AiChatSession session) => _serial(() async {
    if (patientId.isEmpty || session.messages.isEmpty) return;
    final sessions = await _store.read(patientId);
    sessions.removeWhere((s) => s.id == session.id);
    sessions.add(session);
    sessions.sort((a, b) => b.updatedAt.compareTo(a.updatedAt));
    await _store.write(patientId, sessions.take(maxSessions).toList());
  });

  Future<void> forget(String patientId, String sessionId) => _serial(() async {
    final sessions = await _store.read(patientId);
    sessions.removeWhere((s) => s.id == sessionId);
    await _store.write(patientId, sessions);
  });

  Future<void> clearAll(String patientId) => _serial(() => _store.clear(patientId));

  /// Drops everything above [maxMessages] from a thread before it is stored,
  /// so a long conversation cannot outgrow the secure storage entry.
  static List<AiChatMessage> trimMessages(List<AiChatMessage> messages) =>
      messages.length <= maxMessages
      ? messages
      : messages.sublist(messages.length - maxMessages);
}
