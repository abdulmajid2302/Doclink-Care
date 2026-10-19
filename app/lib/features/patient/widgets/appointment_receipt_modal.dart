import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../models/appointment_model.dart';

class AppointmentReceiptModal extends StatelessWidget {
  final AppointmentModel appointment;

  const AppointmentReceiptModal({
    super.key,
    required this.appointment,
  });

  static Future<void> show(BuildContext context, AppointmentModel appointment) {
    return showDialog(
      context: context,
      barrierDismissible: true,
      builder: (context) => AppointmentReceiptModal(appointment: appointment),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Dialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(34)),
      backgroundColor: Colors.transparent,
      elevation: 0,
      insetPadding: const EdgeInsets.symmetric(horizontal: 13.6, vertical: 13.6),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 381),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(34),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
          ),
          boxShadow: AppColors.shadowModal,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Header with Green accent
            Container(
              padding: const EdgeInsets.fromLTRB(23.8, 20.4, 23.8, 17),
              decoration: BoxDecoration(
                color: isDark ? AppColors.slate900 : Colors.white,
                border: Border(
                  bottom: BorderSide(
                    color: isDark ? Colors.white : AppColors.slate900,
                    width: 4,
                  ),
                ),
                borderRadius: const BorderRadius.vertical(top: Radius.circular(34)),
              ),
              child: Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: isDark ? AppColors.slate800 : AppColors.slate100,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      LucideIcons.check,
                      color: isDark ? AppColors.slate400 : AppColors.slate600,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'OFFICIAL RECEIPT',
                          style: TextStyle(
                            fontSize: 8,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.8,
                            color: isDark ? Colors.white : AppColors.slate900,
                          ),
                        ),
                        Text(
                          'Appointment Verified',
                          style: const TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.35,
                            color: AppColors.slate500,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: Icon(
                      LucideIcons.x,
                      color: isDark ? AppColors.slate400 : AppColors.slate600,
                    ),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
            ),

            // Receipt body
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Doctor Details
                    Row(
                      children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: AppColors.primary.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: const Icon(LucideIcons.stethoscope, color: AppColors.primary, size: 24),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                appointment.doctorName,
                                style: TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w900,
                                  color: isDark ? Colors.white : AppColors.slate900,
                                ),
                              ),
                              Text(
                                appointment.doctorSpecialty,
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.primary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 17),
                    const Divider(height: 1),
                    const SizedBox(height: 17),

                    // Information Grid
                    _buildInfoRow('APPOINTMENT ID', appointment.id, isDark, isMonospace: true),
                    const SizedBox(height: 6.8),
                    _buildInfoRow('PATIENT NAME', appointment.patientName, isDark),
                    const SizedBox(height: 6.8),
                    _buildInfoRow('CONTACT', appointment.patientPhone, isDark),
                    const SizedBox(height: 6.8),
                    _buildInfoRow('DATE & TIME', '${appointment.date} • ${appointment.timeSlot}', isDark),
                    const SizedBox(height: 6.8),
                    _buildInfoRow('TYPE', appointment.consultationType, isDark),
                    const SizedBox(height: 6.8),
                    _buildInfoRow('CLINIC', '${appointment.clinicName}, ${appointment.city}', isDark),

                    const SizedBox(height: 17),
                    const Divider(height: 1),
                    const SizedBox(height: 17),

                    // Fee & Status breakdown
                    Container(
                      padding: const EdgeInsets.all(11.9),
                      decoration: BoxDecoration(
                        color: isDark ? AppColors.slate800 : AppColors.slate50,
                        borderRadius: BorderRadius.circular(10.2),
                        border: Border.all(
                          color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
                        ),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'TOTAL CONSULTATION FEE',
                                style: TextStyle(
                                  fontSize: 9,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.9,
                                  color: AppColors.slate500,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'Rs. ${appointment.fee}',
                                style: TextStyle(
                                  fontSize: 17,
                                  fontWeight: FontWeight.w900,
                                  color: isDark ? Colors.white : AppColors.slate900,
                                ),
                              ),
                            ],
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8.5, vertical: 3.4),
                            decoration: BoxDecoration(
                              color: isDark ? AppColors.slate800 : AppColors.slate100,
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(
                                color: isDark ? AppColors.slate700 : AppColors.slate200,
                              ),
                            ),
                            child: Row(
                              children: [
                                Icon(
                                  LucideIcons.shieldCheck,
                                  color: isDark ? AppColors.slate400 : AppColors.slate600,
                                  size: 14,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  appointment.status.toUpperCase(),
                                  style: TextStyle(
                                    fontSize: 8,
                                    fontWeight: FontWeight.w900,
                                    color: isDark ? AppColors.slate200 : AppColors.slate800,
                                    letterSpacing: 0.8,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Footer action
            Padding(
              padding: const EdgeInsets.fromLTRB(23.8, 0, 23.8, 17),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(LucideIcons.check, size: 13.6),
                  label: const Text(
                    'DONE',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.0,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: isDark ? Colors.white : AppColors.slate900,
                    foregroundColor: isDark ? AppColors.slate900 : Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 13.6),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13.6)),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value, bool isDark, {bool isMonospace = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 9,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.9,
            color: AppColors.slate500,
          ),
        ),
        const SizedBox(width: 12),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: TextStyle(
              fontSize: 10.2,
              fontWeight: FontWeight.w900,
              fontFamily: isMonospace ? 'monospace' : null,
              color: isDark ? AppColors.slate100 : AppColors.slate800,
            ),
          ),
        ),
      ],
    );
  }
}
