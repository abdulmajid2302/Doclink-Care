import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';

/// Data model representing a common disease or health problem
/// with its realistic medical illustration and matching specialist.
class DiseaseConditionItem {
  final String id;
  final String diseaseName;
  final String urduName;
  final String commonSymptoms;
  final String doctorSpecialty;
  final String doctorSpecialtyLabel;
  final String imageAsset;
  final Color accentColor;

  const DiseaseConditionItem({
    required this.id,
    required this.diseaseName,
    required this.urduName,
    required this.commonSymptoms,
    required this.doctorSpecialty,
    required this.doctorSpecialtyLabel,
    required this.imageAsset,
    required this.accentColor,
  });
}

/// Curated list of high-frequency health conditions and their realistic 3D medical assets.
const List<DiseaseConditionItem> kCommonDiseaseConditions = [
  DiseaseConditionItem(
    id: 'kidney',
    diseaseName: 'Kidney Pain & Stones',
    urduName: 'گردے کا درد اور پتھری',
    commonSymptoms: 'Burning urination, flank pain, kidney stones',
    doctorSpecialty: 'Urologist',
    doctorSpecialtyLabel: 'Urologist (Kidney Specialist)',
    imageAsset: 'assets/images/disease_kidney.jpg',
    accentColor: Color(0xFF0284C7),
  ),
  DiseaseConditionItem(
    id: 'skin',
    diseaseName: 'Skin Rashes & Acne',
    urduName: 'جلد کی الرجی اور دانے',
    commonSymptoms: 'Severe itching, acne pimples, eczema, hair fall',
    doctorSpecialty: 'Dermatologist',
    doctorSpecialtyLabel: 'Dermatologist (Skin Specialist)',
    imageAsset: 'assets/images/disease_skin.jpg',
    accentColor: Color(0xFFE11D48),
  ),
  DiseaseConditionItem(
    id: 'heart',
    diseaseName: 'Chest Pain & High BP',
    urduName: 'دل کا درد اور بلڈ پریشر',
    commonSymptoms: 'Chest pressure, rapid heartbeat, shortness of breath',
    doctorSpecialty: 'Cardiologist',
    doctorSpecialtyLabel: 'Cardiologist (Heart Specialist)',
    imageAsset: 'assets/images/disease_heart.jpg',
    accentColor: Color(0xFFDC2626),
  ),
  DiseaseConditionItem(
    id: 'bones',
    diseaseName: 'Joint & Knee Pain',
    urduName: 'جوڑوں اور گھٹنوں کا درد',
    commonSymptoms: 'Arthritis, knee swelling, backache, fractures',
    doctorSpecialty: 'Orthopedic',
    doctorSpecialtyLabel: 'Orthopedic (Bone Specialist)',
    imageAsset: 'assets/images/disease_bones.jpg',
    accentColor: Color(0xFFD97706),
  ),
  DiseaseConditionItem(
    id: 'child',
    diseaseName: 'Child Fever & Illness',
    urduName: 'بچوں کا بخار اور کھانسی',
    commonSymptoms: 'Infant fever, routine vaccination, baby nutrition',
    doctorSpecialty: 'Pediatrician',
    doctorSpecialtyLabel: 'Pediatrician (Child Specialist)',
    imageAsset: 'assets/images/disease_child.jpg',
    accentColor: Color(0xFF059669),
  ),
  DiseaseConditionItem(
    id: 'brain',
    diseaseName: 'Migraine & Nerve Pain',
    urduName: 'شدید سر درد اور اعصابی کمزوری',
    commonSymptoms: 'Chronic migraines, numbness, dizziness, seizures',
    doctorSpecialty: 'Neurologist',
    doctorSpecialtyLabel: 'Neurologist (Brain & Nerves)',
    imageAsset: 'assets/images/disease_brain.jpg',
    accentColor: Color(0xFF7C3AED),
  ),
  DiseaseConditionItem(
    id: 'teeth',
    diseaseName: 'Toothache & Cavities',
    urduName: 'دانت کا درد اور مسوڑھے',
    commonSymptoms: 'Cavities, bleeding gums, sensitivity, tooth extraction',
    doctorSpecialty: 'Dentist',
    doctorSpecialtyLabel: 'Dentist (Dental Surgeon)',
    imageAsset: 'assets/images/disease_teeth.jpg',
    accentColor: Color(0xFF0891B2),
  ),
  DiseaseConditionItem(
    id: 'eyes',
    diseaseName: 'Blurry Vision & Cataract',
    urduName: 'نظر کی کمزوری اور آنکھ کی تکلیف',
    commonSymptoms: 'Blurry vision, eye glasses, cataract, eye redness',
    doctorSpecialty: 'Eye Specialist',
    doctorSpecialtyLabel: 'Eye Specialist (Ophthalmologist)',
    imageAsset: 'assets/images/disease_eyes.jpg',
    accentColor: Color(0xFF2563EB),
  ),
  DiseaseConditionItem(
    id: 'stomach',
    diseaseName: 'Stomach Pain & Acidity',
    urduName: 'معدے کی تیزابیت اور درد',
    commonSymptoms: 'Indigestion, severe gas, ulcer pain, constipation',
    doctorSpecialty: 'General Physician',
    doctorSpecialtyLabel: 'General Physician (Medicine)',
    imageAsset: 'assets/images/disease_stomach.jpg',
    accentColor: Color(0xFFEA580C),
  ),
  DiseaseConditionItem(
    id: 'ent',
    diseaseName: 'Ear, Sinus & Throat Pain',
    urduName: 'کان، گلے اور ناک کا انفیکشن',
    commonSymptoms: 'Sinus blockage, ear discharge, tonsillitis, throat pain',
    doctorSpecialty: 'ENT Specialist',
    doctorSpecialtyLabel: 'ENT Specialist (Ear, Nose & Throat)',
    imageAsset: 'assets/images/disease_ent.jpg',
    accentColor: Color(0xFF6366F1),
  ),
  DiseaseConditionItem(
    id: 'maternity',
    diseaseName: 'Pregnancy & Maternity Care',
    urduName: 'حمل اور خواتین کی صحت',
    commonSymptoms: 'Ultrasound screening, pregnancy, periods, PCOS care',
    doctorSpecialty: 'Gynecologist',
    doctorSpecialtyLabel: 'Gynecologist (Women\'s Health)',
    imageAsset: 'assets/images/disease_maternity.jpg',
    accentColor: Color(0xFFEC4899),
  ),
  DiseaseConditionItem(
    id: 'lungs',
    diseaseName: 'Asthma, Cough & Breathing',
    urduName: 'دمہ، کھانسی اور سانس کی تکلیف',
    commonSymptoms: 'Shortness of breath, chest congestion, chronic cough',
    doctorSpecialty: 'General Physician',
    doctorSpecialtyLabel: 'Chest & Respiratory Physician',
    imageAsset: 'assets/images/disease_lungs.jpg',
    accentColor: Color(0xFF0D9488),
  ),
  DiseaseConditionItem(
    id: 'mental',
    diseaseName: 'Depression, Stress & Sleep',
    urduName: 'ذہنی دباؤ، بے خوابی اور پریشانی',
    commonSymptoms: 'Panic attacks, sleep insomnia, mental anxiety, mood',
    doctorSpecialty: 'Psychiatrist',
    doctorSpecialtyLabel: 'Psychiatrist (Mental Wellness)',
    imageAsset: 'assets/images/disease_mental.jpg',
    accentColor: Color(0xFF8B5CF6),
  ),
];

/// Interactive section presenting diseases with realistic 3D medical imagery.
/// Clicking a disease instantly isolates and displays its specified doctors.
class DiseaseConditionSection extends StatelessWidget {
  final String selectedSpecialty;
  final ValueChanged<String> onSelectSpecialty;
  final VoidCallback onClearFilter;

  const DiseaseConditionSection({
    super.key,
    required this.selectedSpecialty,
    required this.onSelectSpecialty,
    required this.onClearFilter,
  });

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final strong = isDark ? Colors.white : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;

    // Check if an active disease filter is currently selected
    DiseaseConditionItem? activeItem;
    for (final item in kCommonDiseaseConditions) {
      if (item.doctorSpecialty.toLowerCase() == selectedSpecialty.toLowerCase()) {
        activeItem = item;
        break;
      }
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 12),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFF38B6FF).withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(LucideIcons.activity, size: 10, color: Color(0xFF38B6FF)),
                              SizedBox(width: 4),
                              Text(
                                'FIND BY HEALTH CONDITION',
                                style: TextStyle(
                                  fontSize: 8.5,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 0.8,
                                  color: Color(0xFF38B6FF),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Common Diseases & Symptoms',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.5,
                        color: strong,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Tap any condition to view specified doctors',
                      style: TextStyle(
                        fontSize: 11,
                        color: muted,
                      ),
                    ),
                  ],
                ),
              ),
              if (activeItem != null)
                TextButton.icon(
                  onPressed: onClearFilter,
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    backgroundColor: isDark ? AppColors.slate800 : AppColors.slate100,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  icon: const Icon(LucideIcons.xCircle, size: 13, color: AppColors.red600),
                  label: const Text(
                    'Clear Filter',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: AppColors.red600),
                  ),
                ),
            ],
          ),
        ),

        // Active selection banner if filtered
        if (activeItem != null)
          Container(
            margin: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: isDark
                    ? [const Color(0xFF0F2537), const Color(0xFF1E293B)]
                    : [const Color(0xFFE0F2FE), const Color(0xFFF0FDF4)],
              ),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: activeItem.accentColor.withValues(alpha: 0.4),
                width: 1.2,
              ),
            ),
            child: Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(10),
                  child: Image.asset(
                    activeItem.imageAsset,
                    width: 38,
                    height: 38,
                    fit: BoxFit.cover,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'FILTERED BY: ${activeItem.diseaseName.toUpperCase()}',
                        style: TextStyle(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.5,
                          color: activeItem.accentColor,
                        ),
                      ),
                      const SizedBox(height: 1),
                      Text(
                        'Showing verified ${activeItem.doctorSpecialtyLabel} doctors',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: strong,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: onClearFilter,
                  icon: const Icon(LucideIcons.x, size: 16),
                  color: muted,
                  tooltip: 'Show all doctors',
                ),
              ],
            ),
          ),

        // Horizontal List of Disease Cards with Realistic Images
        SizedBox(
          height: 185,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            itemCount: kCommonDiseaseConditions.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final item = kCommonDiseaseConditions[index];
              final isSelected = item.doctorSpecialty.toLowerCase() == selectedSpecialty.toLowerCase();

              return _buildDiseaseCard(
                context: context,
                item: item,
                isSelected: isSelected,
                isDark: isDark,
                strong: strong,
                muted: muted,
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildDiseaseCard({
    required BuildContext context,
    required DiseaseConditionItem item,
    required bool isSelected,
    required bool isDark,
    required Color strong,
    required Color muted,
  }) {
    return InkWell(
      onTap: () {
        if (isSelected) {
          onClearFilter();
        } else {
          onSelectSpecialty(item.doctorSpecialty);
        }
      },
      borderRadius: BorderRadius.circular(18),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeInOut,
        width: 156,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: isSelected
              ? (isDark ? const Color(0xFF0F2C44) : const Color(0xFFF0F9FF))
              : (isDark ? AppColors.slate900 : Colors.white),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: isSelected
                ? item.accentColor
                : (isDark ? AppColors.slate800 : AppColors.slate200),
            width: isSelected ? 2.0 : 1.0,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: item.accentColor.withValues(alpha: 0.35),
                    blurRadius: 16,
                    offset: const Offset(0, 4),
                  ),
                ]
              : [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.04),
                    blurRadius: 10,
                    offset: const Offset(0, 3),
                  ),
                ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Image with glowing badge
            Stack(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.asset(
                    item.imageAsset,
                    width: double.infinity,
                    height: 82,
                    fit: BoxFit.cover,
                    errorBuilder: (ctx, err, stack) {
                      return Container(
                        height: 82,
                        decoration: BoxDecoration(
                          color: item.accentColor.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Center(
                          child: Icon(LucideIcons.activity, color: item.accentColor, size: 28),
                        ),
                      );
                    },
                  ),
                ),
                if (isSelected)
                  Positioned(
                    top: 6,
                    right: 6,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                      decoration: BoxDecoration(
                        color: item.accentColor,
                        borderRadius: BorderRadius.circular(8),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.25),
                            blurRadius: 4,
                          ),
                        ],
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(LucideIcons.check, size: 9, color: Colors.white),
                          SizedBox(width: 3),
                          Text(
                            'ACTIVE',
                            style: TextStyle(
                              fontSize: 7.5,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),

            // Disease Name
            Text(
              item.diseaseName,
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                color: isSelected ? item.accentColor : strong,
                height: 1.2,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),

            const SizedBox(height: 2),

            // Symptoms
            Text(
              item.commonSymptoms,
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w500,
                color: muted,
                height: 1.2,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),

            const Spacer(),

            // Doctor Specialist CTA Pill
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
              decoration: BoxDecoration(
                color: isSelected
                    ? item.accentColor
                    : (isDark ? AppColors.slate800 : AppColors.slate100),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    LucideIcons.userCheck,
                    size: 9.5,
                    color: isSelected ? Colors.white : (isDark ? Colors.white70 : AppColors.slate700),
                  ),
                  const SizedBox(width: 4),
                  Flexible(
                    child: Text(
                      '${item.doctorSpecialty}s',
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                        color: isSelected ? Colors.white : (isDark ? Colors.white70 : AppColors.slate700),
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
