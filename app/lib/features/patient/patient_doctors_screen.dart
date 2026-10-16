import 'package:flutter/material.dart';
import 'patient_dashboard.dart';

class PatientDoctorsScreen extends StatelessWidget {
  const PatientDoctorsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PatientDashboard(initialTabIndex: 1);
  }
}
