import 'package:connectivity_plus/connectivity_plus.dart';

/// Provides network connectivity status for repository guards.
abstract class NetworkInfo {
  /// Returns `true` when the device has an active network connection.
  Future<bool> get isConnected;
}

/// [NetworkInfo] implementation backed by [Connectivity].
class NetworkInfoImpl implements NetworkInfo {
  /// Creates a [NetworkInfoImpl] with optional [connectivity] instance.
  NetworkInfoImpl({Connectivity? connectivity})
      : _connectivity = connectivity ?? Connectivity();

  final Connectivity _connectivity;

  @override
  Future<bool> get isConnected async {
    final result = await _connectivity.checkConnectivity();
    return result != ConnectivityResult.none;
  }
}
