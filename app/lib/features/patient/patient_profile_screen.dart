import 'package:flutter/material.dart';
import 'patient_dashboard.dart';

class PatientProfileScreen extends StatelessWidget {
  const PatientProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PatientDashboard(initialTabIndex: 4);
  }
}
