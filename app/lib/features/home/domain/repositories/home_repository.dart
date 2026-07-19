import 'package:dartz/dartz.dart';

import '../../../../core/errors/failures.dart';
import '../../data/models/activity_model.dart';
import '../../data/models/appointment_model.dart';
import '../../data/models/home_stats_model.dart';

/// Contract for home dashboard data operations.
abstract class HomeRepository {
  /// Returns upcoming appointments for the dashboard.
  Future<Either<Failure, List<AppointmentModel>>> getUpcomingAppointments();

  /// Returns dashboard stats for the authenticated user.
  Future<Either<Failure, HomeStatsModel>> getUserStats();

  /// Returns recent activities for the dashboard.
  Future<Either<Failure, List<ActivityModel>>> getRecentActivities();
}
