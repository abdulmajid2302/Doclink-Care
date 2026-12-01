import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';

class FeedbackModal extends StatefulWidget {
  final String doctorName;
  final String? doctorSpecialty;
  final String appointmentId;
  final Function(int rating, String comment) onSubmit;

  const FeedbackModal({
    super.key,
    required this.doctorName,
    this.doctorSpecialty,
    required this.appointmentId,
    required this.onSubmit,
  });

  static Future<void> show({
    required BuildContext context,
    required String doctorName,
    String? doctorSpecialty,
    required String appointmentId,
    required Function(int rating, String comment) onSubmit,
  }) {
    return showDialog(
      context: context,
      barrierDismissible: true,
      builder: (ctx) => FeedbackModal(
        doctorName: doctorName,
        doctorSpecialty: doctorSpecialty,
        appointmentId: appointmentId,
        onSubmit: onSubmit,
      ),
    );
  }

  @override
  State<FeedbackModal> createState() => _FeedbackModalState();
}

class _FeedbackModalState extends State<FeedbackModal> {
  int _rating = 0;
  final TextEditingController _commentController = TextEditingController();
  final List<String> _selectedTags = [];

  final List<String> _quickTags = [
    'Thorough Checkup',
    'Listened Patiently',
    'Clear Diagnosis',
    'Friendly & Professional',
    'Minimal Wait Time',
    'Helpful Advice',
  ];

  final List<String> _ratingLabels = [
    'Tap to rate',
    'Poor',
    'Fair',
    'Good',
    'Very Good',
    'Excellent!',
  ];

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  void _submit() {
    if (_rating == 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Please select a star rating'.tr),
          backgroundColor: AppColors.emergency,
        ),
      );
      return;
    }

    String finalComment = _commentController.text.trim();
    if (_selectedTags.isNotEmpty) {
      final tagsString = _selectedTags.join(', ');
      finalComment = finalComment.isEmpty
          ? 'Feedback: $tagsString'
          : '$finalComment\nKey Highlights: $tagsString';
    }

    widget.onSubmit(_rating, finalComment);
    Navigator.of(context).pop();

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Thank you! Your review for {name} was submitted.'.trf({'name': widget.doctorName})),
        backgroundColor: AppColors.secondary,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final strong = isDark ? Colors.white : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;
    final activeRating = _rating;

    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      child: Container(
        width: double.infinity,
        constraints: const BoxConstraints(maxWidth: 480),
        decoration: BoxDecoration(
          color: isDark ? AppColors.cardDark : Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: isDark ? AppColors.cardBorderDark : AppColors.cardBorderLight,
            width: 1.2,
          ),
          boxShadow: AppColors.shadowModal,
        ),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(22),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // Header with close button
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.elite.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.elite.withValues(alpha: 0.3)),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.star, size: 12, color: AppColors.elite),
                        SizedBox(width: 5),
                        Text(
                          'VISIT FEEDBACK'.tr,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.5,
                            color: AppColors.elite,
                          ),
                        ),
                      ],
                    ),
                  ),
                  InkWell(
                    onTap: () => Navigator.of(context).pop(),
                    borderRadius: BorderRadius.circular(20),
                    child: Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: isDark ? AppColors.slate800 : AppColors.slate100,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(LucideIcons.x, size: 16, color: muted),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 16),

              // Title & Doctor Info
              Text(
                'How was your visit?'.tr,
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  letterSpacing: -0.5,
                  color: strong,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'with ${widget.doctorName}${widget.doctorSpecialty != null ? ' • ${widget.doctorSpecialty}' : ''}',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: AppColors.primary,
                ),
                textAlign: TextAlign.center,
              ),

              const SizedBox(height: 20),

              // Interactive 5 Star Rating Row
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(5, (index) {
                  final starNum = index + 1;
                  final isFilled = starNum <= activeRating;

                  return GestureDetector(
                    onTap: () => setState(() => _rating = starNum),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 6),
                      child: AnimatedScale(
                        scale: isFilled ? 1.15 : 1.0,
                        duration: const Duration(milliseconds: 150),
                        child: Icon(
                          LucideIcons.star,
                          size: 34,
                          color: isFilled
                              ? AppColors.elite
                              : (isDark ? AppColors.slate700 : AppColors.slate300),
                        ),
                      ),
                    ),
                  );
                }),
              ),

              const SizedBox(height: 8),

              // Rating text descriptor
              Text(
                _ratingLabels[activeRating].tr,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: activeRating > 0 ? AppColors.elite : muted,
                ),
              ),

              const SizedBox(height: 18),

              // Quick feedback highlight chips
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'WHAT WENT WELL?'.tr,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: muted,
                  ),
                ),
              ),
              const SizedBox(height: 8),

              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: _quickTags.map((tag) {
                  final isSelected = _selectedTags.contains(tag);
                  return FilterChip(
                    label: Text(tag.tr),
                    selected: isSelected,
                    onSelected: (selected) {
                      setState(() {
                        if (selected) {
                          _selectedTags.add(tag);
                        } else {
                          _selectedTags.remove(tag);
                        }
                      });
                    },
                    selectedColor: AppColors.primary.withValues(alpha: 0.15),
                    backgroundColor: isDark ? AppColors.slate800 : AppColors.slate100,
                    labelStyle: TextStyle(
                      fontSize: 11,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isSelected
                          ? AppColors.primary
                          : (isDark ? AppColors.slate300 : AppColors.slate700),
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: BorderSide(
                        color: isSelected
                            ? AppColors.primary.withValues(alpha: 0.4)
                            : Colors.transparent,
                      ),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                  );
                }).toList(),
              ),

              const SizedBox(height: 16),

              // Detailed Comment Text Field
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'DETAILED EXPERIENCE (OPTIONAL)'.tr,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: muted,
                  ),
                ),
              ),
              const SizedBox(height: 6),

              Container(
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800 : AppColors.slate50,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isDark ? AppColors.slate700 : AppColors.slate200,
                  ),
                ),
                child: TextField(
                  controller: _commentController,
                  maxLines: 3,
                  style: TextStyle(
                    fontSize: 13,
                    color: strong,
                    fontWeight: FontWeight.w500,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Share more details about your doctor visit, consultation, or clinical care...'.tr,
                    hintStyle: TextStyle(fontSize: 12, color: muted),
                    contentPadding: const EdgeInsets.all(12),
                    border: InputBorder.none,
                  ),
                ),
              ),

              const SizedBox(height: 22),

              // Submit & Cancel Buttons
              Row(
                children: [
                  Expanded(
                    flex: 2,
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        side: BorderSide(
                          color: isDark ? AppColors.slate700 : AppColors.slate300,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      child: Text(
                        'Cancel'.tr,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: muted,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    flex: 3,
                    child: ElevatedButton.icon(
                      onPressed: _submit,
                      icon: const Icon(LucideIcons.check, size: 16),
                      label: Text(
                        'Submit Review'.tr,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.3,
                        ),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 13),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                        elevation: 3,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
