import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/l10n/app_lang.dart';

class VitalsLogModal extends StatefulWidget {
  final String initialType;
  final Function(String type, String value, String notes) onSave;

  const VitalsLogModal({
    super.key,
    this.initialType = 'bp',
    required this.onSave,
  });

  static Future<void> show({
    required BuildContext context,
    String initialType = 'bp',
    required Function(String type, String value, String notes) onSave,
  }) {
    return showDialog(
      context: context,
      barrierDismissible: true,
      builder: (ctx) => VitalsLogModal(
        initialType: initialType,
        onSave: onSave,
      ),
    );
  }

  @override
  State<VitalsLogModal> createState() => _VitalsLogModalState();
}

class _VitalsLogModalState extends State<VitalsLogModal> {
  late String _selectedType;
  final TextEditingController _valueController = TextEditingController();
  final TextEditingController _notesController = TextEditingController();

  final Map<String, Map<String, dynamic>> _vitalsMeta = {
    'bp': {
      'title': 'Blood Pressure',
      'unit': 'mmHg',
      'hint': 'e.g. 120/80',
      'normal': 'Normal range: 90/60 – 120/80 mmHg',
      'icon': LucideIcons.activity,
      'color': Color(0xFF38B6FF),
    },
    'sugar': {
      'title': 'Blood Sugar',
      'unit': 'mg/dL',
      'hint': 'e.g. 95',
      'normal': 'Fasting: 70–100 mg/dL · Post-meal: <140',
      'icon': LucideIcons.droplet,
      'color': Color(0xFF7ED957),
    },
    'heart': {
      'title': 'Heart Rate (Pulse)',
      'unit': 'bpm',
      'hint': 'e.g. 72',
      'normal': 'Resting normal: 60–100 bpm',
      'icon': LucideIcons.heartPulse,
      'color': Color(0xFFEF4444),
    },
    'temp': {
      'title': 'Body Temperature',
      'unit': '°F',
      'hint': 'e.g. 98.6',
      'normal': 'Normal baseline: 97.8°F – 99.1°F',
      'icon': LucideIcons.thermometer,
      'color': Color(0xFFF59E0B),
    },
    'spo2': {
      'title': 'Blood Oxygen (SpO2)',
      'unit': '%',
      'hint': 'e.g. 98',
      'normal': 'Healthy saturation: 95% – 100%',
      'icon': LucideIcons.wind,
      'color': Color(0xFF38B6FF),
    },
  };

  @override
  void initState() {
    super.initState();
    _selectedType = widget.initialType;
  }

  @override
  void dispose() {
    _valueController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  void _save() {
    final val = _valueController.text.trim();
    if (val.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Please enter a reading value'.tr),
          backgroundColor: AppColors.emergency,
        ),
      );
      return;
    }

    final meta = _vitalsMeta[_selectedType]!;
    final unit = meta['unit'] as String;
    final formattedValue = '$val $unit';

    widget.onSave(_selectedType, formattedValue, _notesController.text.trim());
    Navigator.of(context).pop();

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('${meta['title']} recorded successfully!'),
        backgroundColor: AppColors.secondary,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final strong = isDark ? Colors.white : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;
    final currentMeta = _vitalsMeta[_selectedType]!;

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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.primary.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.primary.withValues(alpha: 0.3)),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.activity, size: 12, color: AppColors.primary),
                        SizedBox(width: 5),
                        Text(
                          'HEALTH GUARD VITALS'.tr,
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.5,
                            color: AppColors.primary,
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

              Text(
                'Log Health Reading'.tr,
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  letterSpacing: -0.5,
                  color: strong,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Track your personal biometric vitals for clinical analysis'.tr,
                style: TextStyle(fontSize: 12, color: muted),
              ),

              const SizedBox(height: 18),

              // Category Selector Tabs
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: _vitalsMeta.entries.map((entry) {
                    final isSelected = entry.key == _selectedType;
                    final m = entry.value;
                    final IconData icon = m['icon'];

                    return Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: InkWell(
                        onTap: () => setState(() => _selectedType = entry.key),
                        borderRadius: BorderRadius.circular(16),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? AppColors.primary
                                : (isDark ? AppColors.slate800 : AppColors.slate100),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: isSelected
                                  ? AppColors.primary
                                  : (isDark ? AppColors.slate700 : AppColors.slate200),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                icon,
                                size: 13,
                                color: isSelected ? Colors.white : AppColors.primary,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                m['title'].tr,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: isSelected
                                      ? Colors.white
                                      : (isDark ? Colors.white : AppColors.slate800),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ),

              const SizedBox(height: 20),

              // Input Card for Selected Vital
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800 : const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: isDark ? AppColors.slate700 : AppColors.slate200,
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'ENTER READING ({unit})'.trf({'unit': currentMeta['unit']}),
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.8,
                            color: AppColors.primary,
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2.5),
                          decoration: BoxDecoration(
                            color: AppColors.secondary.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            'Active Guard'.tr,
                            style: TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w900,
                              color: AppColors.secondary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),

                    TextField(
                      controller: _valueController,
                      style: TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        color: strong,
                      ),
                      decoration: InputDecoration(
                        hintText: currentMeta['hint'],
                        hintStyle: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: muted.withValues(alpha: 0.6),
                        ),
                        suffixText: currentMeta['unit'],
                        suffixStyle: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: AppColors.primary,
                        ),
                        border: InputBorder.none,
                      ),
                    ),

                    const Divider(height: 16),

                    Row(
                      children: [
                        const Icon(LucideIcons.info, size: 12, color: AppColors.primary),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            currentMeta['normal'].tr,
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w600,
                              color: muted,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 16),

              // Notes Input Field
              Text(
                'CLINICAL NOTES (OPTIONAL)'.tr,
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.8,
                  color: muted,
                ),
              ),
              const SizedBox(height: 6),

              Container(
                decoration: BoxDecoration(
                  color: isDark ? AppColors.slate800 : Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isDark ? AppColors.slate700 : AppColors.slate200,
                  ),
                ),
                child: TextField(
                  controller: _notesController,
                  maxLines: 2,
                  style: TextStyle(
                    fontSize: 12.5,
                    color: strong,
                    fontWeight: FontWeight.w500,
                  ),
                  decoration: InputDecoration(
                    hintText: 'e.g. measured before breakfast, felt slight dizziness...'.tr,
                    hintStyle: TextStyle(fontSize: 12, color: muted),
                    contentPadding: const EdgeInsets.all(12),
                    border: InputBorder.none,
                  ),
                ),
              ),

              const SizedBox(height: 22),

              // Action Buttons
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
                      onPressed: _save,
                      icon: const Icon(LucideIcons.save, size: 16),
                      label: Text(
                        'Save Reading'.tr,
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
