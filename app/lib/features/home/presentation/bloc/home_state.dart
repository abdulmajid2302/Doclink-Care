import '../../data/models/activity_model.dart';
import '../../data/models/appointment_model.dart';
import '../../data/models/home_stats_model.dart';

/// Base class for home dashboard states.
abstract class HomeState {
  /// Creates a [HomeState].
  const HomeState();
}

/// Initial home dashboard state.
class HomeInitial extends HomeState {
  /// Creates [HomeInitial].
  const HomeInitial();
}

/// Home dashboard loading state.
class HomeLoading extends HomeState {
  /// Creates [HomeLoading].
  const HomeLoading();
}

/// Home dashboard loaded state with API data.
class HomeLoaded extends HomeState {
  /// Creates [HomeLoaded].
  const HomeLoaded({
    required this.appointments,
    required this.stats,
    required this.activities,
  });

  /// Upcoming appointments for the dashboard.
  final List<AppointmentModel> appointments;

  /// Quick stats cards data.
  final HomeStatsModel stats;

  /// Recent activity feed items.
  final List<ActivityModel> activities;
}

/// Home dashboard error state.
class HomeError extends HomeState {
  /// Creates [HomeError].
  const HomeError(this.message);

  /// User-friendly error message.
  final String message;
}
