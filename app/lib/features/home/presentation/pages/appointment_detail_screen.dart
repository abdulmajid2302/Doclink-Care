import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../../../core/utils/greeting_helper.dart';
import '../../data/models/appointment_model.dart';

/// Displays details for a selected appointment.
class AppointmentDetailScreen extends StatelessWidget {
  /// Creates an [AppointmentDetailScreen].
  const AppointmentDetailScreen({
    super.key,
    required this.appointment,
  });

  /// Appointment to display.
  final AppointmentModel appointment;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.appointmentDetails)),
      body: Padding(
        padding: const EdgeInsets.all(AppDimensions.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 32,
                  backgroundColor: AppColors.lightBlueHighlight,
                  backgroundImage: appointment.doctorImage != null &&
                          appointment.doctorImage!.isNotEmpty
                      ? CachedNetworkImageProvider(appointment.doctorImage!)
                      : null,
                  child: appointment.doctorImage == null || appointment.doctorImage!.isEmpty
                      ? Text(GreetingHelper.initialsFromName(appointment.doctorName))
                      : null,
                ),
                const SizedBox(width: AppDimensions.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        appointment.doctorName,
                        style: Theme.of(context).textTheme.displaySmall,
                      ),
                      Text(
                        appointment.specialization,
                        style: Theme.of(context).textTheme.bodyLarge,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppDimensions.xl),
            _DetailRow(
              label: AppStrings.dateLabel,
              value: GreetingHelper.formatAppointmentDate(appointment.appointmentDate),
            ),
            _DetailRow(
              label: AppStrings.timeLabel,
              value: appointment.appointmentTime ?? AppStrings.comingSoon,
            ),
            _DetailRow(
              label: AppStrings.statusLabel,
              value: appointment.status.toUpperCase(),
            ),
            if (appointment.clinicName != null && appointment.clinicName!.isNotEmpty)
              _DetailRow(
                label: AppStrings.clinicLabel,
                value: appointment.clinicName!,
              ),
          ],
        ),
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppDimensions.md),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: Theme.of(context).textTheme.bodyLarge),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.end,
              style: Theme.of(context).textTheme.headlineMedium,
            ),
          ),
        ],
      ),
    );
  }
}
