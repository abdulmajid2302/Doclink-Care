/// Base class for home dashboard events.
abstract class HomeEvent {
  /// Creates a [HomeEvent].
  const HomeEvent();
}

/// Loads all dashboard data from the API.
class GetHomeDataEvent extends HomeEvent {
  /// Creates a [GetHomeDataEvent].
  const GetHomeDataEvent();
}

/// Refreshes dashboard data after pull-to-refresh.
class RefreshHomeDataEvent extends HomeEvent {
  /// Creates a [RefreshHomeDataEvent].
  const RefreshHomeDataEvent();
}
