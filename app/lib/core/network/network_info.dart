import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/foundation.dart';

/// Provides network connectivity status for repository guards.
abstract class NetworkInfo {
  /// Returns `true` when the device has an active network connection.
  Future<bool> get isConnected;
}

bool _isDesktopPlatform() {
  if (kIsWeb) {
    return false;
  }
  return defaultTargetPlatform == TargetPlatform.windows ||
      defaultTargetPlatform == TargetPlatform.linux ||
      defaultTargetPlatform == TargetPlatform.macOS;
}

/// [NetworkInfo] implementation backed by [Connectivity].
class NetworkInfoImpl implements NetworkInfo {
  /// Creates a [NetworkInfoImpl] with optional [connectivity] instance.
  NetworkInfoImpl({Connectivity? connectivity})
      : _connectivity = connectivity ?? Connectivity();

  final Connectivity _connectivity;

  @override
  Future<bool> get isConnected async {
    try {
      final result = await _connectivity.checkConnectivity();
      if (_hasActiveConnection(result)) {
        return true;
      }

      // Desktop often reports no connectivity while the network works.
      // Let Dio perform the real request instead of blocking early.
      return _isDesktopPlatform();
    } catch (_) {
      return true;
    }
  }

  bool _hasActiveConnection(dynamic result) {
    if (result is List<ConnectivityResult>) {
      return result.isNotEmpty &&
          result.any((status) => status != ConnectivityResult.none);
    }
    return result != ConnectivityResult.none;
  }
}
