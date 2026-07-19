import 'package:flutter/material.dart';

import '../../../../core/constants/strings.dart';

/// Placeholder appointments listing screen.
class AppointmentsScreen extends StatelessWidget {
  /// Creates an [AppointmentsScreen].
  const AppointmentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.appointments)),
      body: Center(
        child: Text(
          AppStrings.comingSoon,
          style: Theme.of(context).textTheme.displaySmall,
        ),
      ),
    );
  }
}
