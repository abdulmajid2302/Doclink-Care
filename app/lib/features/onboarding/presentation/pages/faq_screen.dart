import 'package:flutter/material.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/constants/colors.dart';
import '../../../../core/constants/dimensions.dart';
import '../../../../core/constants/strings.dart';
import '../../data/onboarding_content.dart';

/// FAQ accordion screen from the public DocLink marketing experience.
class FaqScreen extends StatefulWidget {
  /// Creates [FaqScreen].
  const FaqScreen({super.key});

  @override
  State<FaqScreen> createState() => _FaqScreenState();
}

class _FaqScreenState extends State<FaqScreen> {
  int? _expandedIndex;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppStrings.faqs)),
      body: Container(
        color: AppColors.deepBlue,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.all(AppDimensions.lg),
              child: Text(
                AppStrings.faqs,
                style: Theme.of(context).textTheme.displayMedium?.copyWith(
                      color: AppColors.white,
                    ),
              ),
            ),
            Expanded(
              child: ListView.separated(
                padding: const EdgeInsets.all(AppDimensions.lg),
                itemCount: FaqContent.items.length,
                separatorBuilder: (context, index) => const SizedBox(height: AppDimensions.sm),
                itemBuilder: (context, index) {
                  final item = FaqContent.items[index];
                  final expanded = _expandedIndex == index;
                  return Material(
                    color: AppColors.white,
                    borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
                      onTap: () => setState(() {
                        _expandedIndex = expanded ? null : index;
                      }),
                      child: Padding(
                        padding: const EdgeInsets.all(AppDimensions.lg),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    item.question,
                                    style: Theme.of(context).textTheme.headlineMedium,
                                  ),
                                ),
                                Icon(
                                  expanded ? Icons.expand_less : Icons.expand_more,
                                  color: AppColors.brandBlue,
                                ),
                              ],
                            ),
                            if (expanded) ...[
                              const SizedBox(height: AppDimensions.sm),
                              AnimatedSize(
                                duration: AppConstants.animationNormal,
                                child: Text(
                                  item.answer,
                                  style: Theme.of(context).textTheme.bodyLarge,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
