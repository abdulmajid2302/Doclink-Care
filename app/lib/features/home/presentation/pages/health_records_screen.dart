import 'package:flutter/material.dart';

import '../../../../core/constants/strings.dart';

/// Placeholder health records screen.
class HealthRecordsScreen extends StatelessWidget {
  /// Creates a [HealthRecordsScreen].
  const HealthRecordsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.healthRecords)),
      body: Center(
        child: Text(
          AppStrings.comingSoon,
          style: Theme.of(context).textTheme.displaySmall,
        ),
      ),
    );
  }
}
