import 'package:flutter/material.dart';

import '../../../../core/constants/dimensions.dart';
import '../../data/onboarding_content.dart';

/// Renders legal and help content until CMS endpoints are wired.
class LegalScreen extends StatelessWidget {
  /// Creates [LegalScreen].
  const LegalScreen({super.key, required this.content});

  final LegalPageContent content;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(content.title)),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppDimensions.lg),
        child: Text(
          content.body,
          style: Theme.of(context).textTheme.bodyLarge,
        ),
      ),
    );
  }
}
