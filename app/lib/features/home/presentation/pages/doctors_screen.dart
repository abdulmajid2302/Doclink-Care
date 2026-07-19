import 'package:flutter/material.dart';

import '../../../../core/constants/strings.dart';

/// Placeholder doctors listing screen.
class DoctorsScreen extends StatelessWidget {
  /// Creates a [DoctorsScreen].
  const DoctorsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.doctors)),
      body: Center(
        child: Text(
          AppStrings.comingSoon,
          style: Theme.of(context).textTheme.displaySmall,
        ),
      ),
    );
  }
}
