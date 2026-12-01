import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'session.dart';

/// Signs the user out after 30 minutes without interaction, like the web's
/// `IdleSessionGuard` (`IDLE_LOGOUT_MS`). Any touch, scroll or key press
/// counts as activity. Time spent with the app in the background counts as
/// idle time too, so a phone left unlocked on a table is signed out on return.
class IdleSessionGuard extends ConsumerStatefulWidget {
  const IdleSessionGuard({
    super.key,
    required this.child,
    this.timeout = const Duration(minutes: 60),
  });

  final Widget child;
  final Duration timeout;

  @override
  ConsumerState<IdleSessionGuard> createState() => _IdleSessionGuardState();
}

class _IdleSessionGuardState extends ConsumerState<IdleSessionGuard>
    with WidgetsBindingObserver {
  Timer? _timer;
  DateTime _lastActive = DateTime.now();
  ProviderSubscription<SessionState>? _sessionSub;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    HardwareKeyboard.instance.addHandler(_onKey);
    // Start counting when a session begins, stop when it ends.
    _sessionSub = ref.listenManual<SessionState>(
      sessionProvider,
      (previous, next) {
        if (next.isSignedIn && !(previous?.isSignedIn ?? false)) {
          _markActive();
        } else if (!next.isSignedIn) {
          _timer?.cancel();
        }
      },
      fireImmediately: true,
    );
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    HardwareKeyboard.instance.removeHandler(_onKey);
    _sessionSub?.close();
    _timer?.cancel();
    super.dispose();
  }

  bool _onKey(KeyEvent event) {
    _markActive();
    return false; // never consume the key
  }

  void _markActive() {
    _lastActive = DateTime.now();
    _timer?.cancel();
    if (!ref.read(sessionProvider).isSignedIn) return;
    _timer = Timer(widget.timeout, _expire);
  }

  void _expire() {
    if (!mounted) return;
    ref.read(sessionProvider.notifier).signOutForInactivity();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Timers do not run reliably while the app is in the background, so the
    // idle time is re-checked against the clock when the app comes back.
    if (state != AppLifecycleState.resumed) return;
    if (!ref.read(sessionProvider).isSignedIn) return;
    final idle = DateTime.now().difference(_lastActive);
    if (idle >= widget.timeout) {
      _expire();
    } else {
      _timer?.cancel();
      _timer = Timer(widget.timeout - idle, _expire);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: (_) => _markActive(),
      onPointerMove: (_) => _markActive(),
      onPointerSignal: (_) => _markActive(),
      child: widget.child,
    );
  }
}
