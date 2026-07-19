import 'appointment_model.dart';

/// Quick stats displayed on the home dashboard.
class HomeStatsModel {
  /// Creates a [HomeStatsModel].
  const HomeStatsModel({
    required this.upcomingCount,
    required this.recordsCount,
    required this.doctorsCount,
  });

  /// Number of upcoming appointments.
  final int upcomingCount;

  /// Number of completed health records / appointments.
  final int recordsCount;

  /// Number of unique doctors visited or booked.
  final int doctorsCount;

  /// Empty stats placeholder.
  factory HomeStatsModel.empty() {
    return const HomeStatsModel(
      upcomingCount: 0,
      recordsCount: 0,
      doctorsCount: 0,
    );
  }

  /// Builds stats from a list of [appointments].
  factory HomeStatsModel.fromAppointments(List<AppointmentModel> appointments) {
    final upcoming = appointments.where((item) => item.isUpcoming).length;
    final records = appointments.where((item) => item.status == 'completed').length;
    final doctors = appointments
        .map((item) => item.doctorName.trim())
        .where((name) => name.isNotEmpty)
        .toSet()
        .length;

    return HomeStatsModel(
      upcomingCount: upcoming,
      recordsCount: records,
      doctorsCount: doctors,
    );
  }
}
