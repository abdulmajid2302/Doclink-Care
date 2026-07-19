import '../../../../core/constants/strings.dart';
import 'appointment_model.dart';

/// Recent activity item shown on the home dashboard.
class ActivityModel {
  /// Creates an [ActivityModel].
  const ActivityModel({
    required this.type,
    required this.title,
    required this.subtitle,
    required this.time,
  });

  /// Activity category such as `booking` or `completed`.
  final String type;

  /// Primary activity title.
  final String title;

  /// Secondary activity description.
  final String subtitle;

  /// Activity timestamp.
  final DateTime time;

  /// Builds an [ActivityModel] from API JSON.
  factory ActivityModel.fromJson(Map<String, dynamic> json) {
    return ActivityModel(
      type: json['type']?.toString() ?? 'update',
      title: json['title']?.toString() ?? AppStrings.activityUpdated,
      subtitle: json['subtitle']?.toString() ?? '',
      time: DateTime.tryParse(json['time']?.toString() ?? '') ?? DateTime.now(),
    );
  }

  /// Builds an [ActivityModel] from an [AppointmentModel].
  factory ActivityModel.fromAppointment(AppointmentModel appointment) {
    final type = switch (appointment.status) {
      'completed' => 'completed',
      'cancelled' => 'cancelled',
      'confirmed' => 'confirmed',
      _ => 'booking',
    };

    final title = switch (appointment.status) {
      'completed' => AppStrings.activityCompleted,
      'cancelled' => AppStrings.activityCancelled,
      'confirmed' => AppStrings.confirmed,
      _ => AppStrings.activityBooked,
    };

    return ActivityModel(
      type: type,
      title: title,
      subtitle: appointment.doctorName,
      time: appointment.createdAt ?? appointment.appointmentDate ?? DateTime.now(),
    );
  }
}
