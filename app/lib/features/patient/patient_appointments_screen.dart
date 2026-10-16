import 'package:flutter/material.dart';
import 'patient_dashboard.dart';

class PatientAppointmentsScreen extends StatelessWidget {
  const PatientAppointmentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PatientDashboard(initialTabIndex: 3);
  }
}
