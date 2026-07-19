import 'package:flutter/material.dart';

import '../../../../core/constants/strings.dart';

/// Placeholder booking screen for upcoming appointment flows.
class BookingScreen extends StatelessWidget {
  /// Creates a [BookingScreen].
  const BookingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.booking)),
      body: Center(
        child: Text(
          AppStrings.comingSoon,
          style: Theme.of(context).textTheme.displaySmall,
        ),
      ),
    );
  }
}
