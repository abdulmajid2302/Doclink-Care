import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../auth/session.dart';
import '../config/env.dart';

/// One event pushed by the server, e.g. `queue:updated`.
class RealtimeEvent {
  const RealtimeEvent(this.name, this.payload);
  final String name;
  final Map<String, dynamic> payload;
}

/// Events the app listens for. The server only ever sends a user the events
/// meant for them (it puts each socket in that user's private room).
const List<String> kRealtimeEvents = [
  'queue:updated',
  'queue:called',
  'chat:message',
  'chat:threadUpdated',
  'chat:closed',
  'chat:read',
  'chat:typing',
  'chat:delivered',
  'board:answer',
  'new-announcement',
];

/// The live connection to the backend (Socket.IO), opened while someone is
/// signed in and closed on sign-out. It authenticates with the same token as
/// the REST API. Screens listen to [events] and refetch what changed.
class RealtimeClient {
  /// [readToken] is asked for the current token on every (re)connect, so a
  /// refreshed session token never forces the connection down.
  RealtimeClient(this._readToken) {
    _socket = io.io(
      Env.serverOrigin,
      io.OptionBuilder()
          .setTransports(['websocket'])
          .disableAutoConnect()
          .enableReconnection()
          .setReconnectionDelay(1000)
          .setReconnectionDelayMax(10000)
          .build(),
    );
    _socket.auth = (dynamic send) => send({'token': _readToken() ?? ''});
    // 'connect' also fires after every reconnect: screens use it to resync
    // anything missed while offline and to resend queued messages.
    _socket.onConnect((_) {
      if (!_controller.isClosed) _controller.add(const RealtimeEvent('connect', {}));
    });
    for (final name in kRealtimeEvents) {
      _socket.on(name, (data) {
        final payload = data is Map ? Map<String, dynamic>.from(data) : <String, dynamic>{};
        if (!_controller.isClosed) _controller.add(RealtimeEvent(name, payload));
      });
    }
    _socket.connect();
  }

  final String? Function() _readToken;
  late final io.Socket _socket;

  bool get isConnected => _socket.connected;
  final StreamController<RealtimeEvent> _controller = StreamController.broadcast();

  Stream<RealtimeEvent> get events => _controller.stream;

  /// Only events with one of these names.
  Stream<RealtimeEvent> on(Set<String> names) => events.where((e) => names.contains(e.name));

  void emit(String name, Map<String, dynamic> payload) => _socket.emit(name, payload);

  void dispose() {
    _socket.dispose();
    _controller.close();
  }
}

/// The current connection, or null when nobody is signed in.
final realtimeProvider = Provider<RealtimeClient?>((ref) {
  // One connection per signed-in account (not per token): token refreshes
  // keep the same live connection.
  final account = ref.watch(sessionProvider.select(
    (s) => s.isSignedIn ? '${s.role?.id}:${s.user['_id'] ?? s.user['id'] ?? s.userName}' : null,
  ));
  if (account == null) return null;
  final client = RealtimeClient(() => ref.read(sessionProvider).token);
  ref.onDispose(client.dispose);
  return client;
});
