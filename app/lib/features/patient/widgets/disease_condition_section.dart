import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../../../core/constants/app_colors.dart';

/// Data model representing a high-frequency clinical condition
/// with photorealistic 3D anatomical visualization and matched medical specialists.
class DiseaseConditionItem {
  final String id;
  final String diseaseName;
  final String urduName;
  final String category;
  final String anatomySystem;
  final String commonSymptoms;
  final String doctorSpecialty;
  final String doctorSpecialtyLabel;
  final String imageAsset;
  final Color accentColor;
  final String clinicalOverview;
  final String recommendedTests;

  const DiseaseConditionItem({
    required this.id,
    required this.diseaseName,
    required this.urduName,
    required this.category,
    required this.anatomySystem,
    required this.commonSymptoms,
    required this.doctorSpecialty,
    required this.doctorSpecialtyLabel,
    required this.imageAsset,
    required this.accentColor,
    required this.clinicalOverview,
    required this.recommendedTests,
  });
}

/// Curated library of 24 common diseases organized by anatomical systems
/// with realistic 3D medical illustrations and verified specialist routing.
const List<DiseaseConditionItem> kCommonDiseaseConditions = [
  // ----------------------------------------------------
  // VITAL ORGANS & METABOLISM
  // ----------------------------------------------------
  DiseaseConditionItem(
    id: 'kidney',
    diseaseName: 'Kidney Stones & Flank Pain',
    urduName: 'گردے کی پتھری اور شدید درد',
    category: 'Vital Organs',
    anatomySystem: 'Renal Cortex',
    commonSymptoms: 'Severe flank pain, burning urination, cloudy urine',
    doctorSpecialty: 'Urologist',
    doctorSpecialtyLabel: 'Urologist (Kidney Specialist)',
    imageAsset: 'assets/images/disease_kidney.jpg',
    accentColor: Color(0xFF0284C7),
    clinicalOverview: 'Crystal accumulations in kidney tubules causing urinary blockage, hematuria, and intense spasms.',
    recommendedTests: 'Ultrasound KUB, Serum Creatinine, Urine R/E',
  ),
  DiseaseConditionItem(
    id: 'urinary_uti',
    diseaseName: 'Bladder Infection & UTI',
    urduName: 'پیشاب میں جلن اور مثانے کا ورم',
    category: 'Vital Organs',
    anatomySystem: 'Urinary Tract',
    commonSymptoms: 'Frequent urge, pelvic cramping, burning micturition',
    doctorSpecialty: 'Urologist',
    doctorSpecialtyLabel: 'Urologist (Bladder Care)',
    imageAsset: 'assets/images/disease_kidney.jpg',
    accentColor: Color(0xFF0369A1),
    clinicalOverview: 'Bacterial colonization of the lower urinary bladder and urethra requiring clinical culture guidance.',
    recommendedTests: 'Urine Culture & Sensitivity, Complete Blood Count',
  ),
  DiseaseConditionItem(
    id: 'heart',
    diseaseName: 'Heart Angina & Chest Pain',
    urduName: 'دل کا درد اور سینے کی گھٹن',
    category: 'Vital Organs',
    anatomySystem: 'Coronary Arteries',
    commonSymptoms: 'Chest pressure, pain radiating to arm/jaw, sweating',
    doctorSpecialty: 'Cardiologist',
    doctorSpecialtyLabel: 'Cardiologist (Heart Specialist)',
    imageAsset: 'assets/images/disease_heart.jpg',
    accentColor: Color(0xFFDC2626),
    clinicalOverview: 'Compromised myocardial blood supply through stenosed coronary vessels requiring immediate cardiological triage.',
    recommendedTests: '12-Lead ECG, Troponin-I, 2D Echocardiography',
  ),
  DiseaseConditionItem(
    id: 'hypertension',
    diseaseName: 'High Blood Pressure',
    urduName: 'ہائی بلڈ پریشر اور دباؤ',
    category: 'Vital Organs',
    anatomySystem: 'Vascular System',
    commonSymptoms: 'Pounding temples, dizziness, morning headaches, fatigue',
    doctorSpecialty: 'Cardiologist',
    doctorSpecialtyLabel: 'Cardiologist (Vascular Care)',
    imageAsset: 'assets/images/disease_heart.jpg',
    accentColor: Color(0xFFB91C1C),
    clinicalOverview: 'Elevated systemic arterial pressure exceeding 130/80 mmHg, increasing cardiac workload and stroke risk.',
    recommendedTests: '24-Hour Ambulatory BP, Lipid Profile, Renal Doppler',
  ),
  DiseaseConditionItem(
    id: 'diabetes',
    diseaseName: 'Diabetes & High Sugar',
    urduName: 'شوگر اور انسولین کی کمی',
    category: 'Vital Organs',
    anatomySystem: 'Endocrine Pancreas',
    commonSymptoms: 'Excessive thirst, frequent night urination, slow wound healing',
    doctorSpecialty: 'General Physician',
    doctorSpecialtyLabel: 'General Physician (Endocrine / Sugar)',
    imageAsset: 'assets/images/disease_stomach.jpg',
    accentColor: Color(0xFF059669),
    clinicalOverview: 'Impaired insulin secretion and cellular glucose uptake necessitating metabolic glycemic regulation.',
    recommendedTests: 'HbA1c Glycated Hemoglobin, Fasting Blood Glucose, Urine Microalbumin',
  ),
  DiseaseConditionItem(
    id: 'lungs',
    diseaseName: 'Asthma, Cough & Lungs',
    urduName: 'دمہ، کھانسی اور پھیپھڑوں کا انفیکشن',
    category: 'Vital Organs',
    anatomySystem: 'Pulmonary Bronchi',
    commonSymptoms: 'Wheezing, breathlessness, chronic nocturnal cough, chest tightness',
    doctorSpecialty: 'General Physician',
    doctorSpecialtyLabel: 'Chest & Respiratory Physician',
    imageAsset: 'assets/images/disease_lungs.jpg',
    accentColor: Color(0xFF0D9488),
    clinicalOverview: 'Chronic inflammatory hyper-responsiveness of the bronchial tree causing airflow limitation and mucus plugs.',
    recommendedTests: 'Spirometry (PFT), Chest X-Ray PA View, Sputum Analysis',
  ),
  DiseaseConditionItem(
    id: 'stomach',
    diseaseName: 'Stomach Acidity & Ulcers',
    urduName: 'معدے کی تیزابیت، گیس اور السر',
    category: 'Vital Organs',
    anatomySystem: 'Gastric Mucosa',
    commonSymptoms: 'Heartburn, epigastric burning, bloating, regurgitation',
    doctorSpecialty: 'General Physician',
    doctorSpecialtyLabel: 'General Physician (Gastric Care)',
    imageAsset: 'assets/images/disease_stomach.jpg',
    accentColor: Color(0xFFEA580C),
    clinicalOverview: 'Acid mucosal erosion in stomach lining and duodenum exacerbated by H. pylori or NSAID usage.',
    recommendedTests: 'H. Pylori Stool Antigen, Upper GI Endoscopy, Ultrasound Abdomen',
  ),
  DiseaseConditionItem(
    id: 'liver',
    diseaseName: 'Liver, Jaundice & Hepatitis',
    urduName: 'جگر کی سوزش اور یرقان',
    category: 'Vital Organs',
    anatomySystem: 'Hepatic Lobules',
    commonSymptoms: 'Yellowing of eyes/skin, dark tea-colored urine, right rib tenderness',
    doctorSpecialty: 'General Physician',
    doctorSpecialtyLabel: 'General Physician (Liver & Hepatic)',
    imageAsset: 'assets/images/disease_stomach.jpg',
    accentColor: Color(0xFFD97706),
    clinicalOverview: 'Hepatocellular inflammation, impaired bilirubin conjugation, or fatty infiltration of the liver parenchyma.',
    recommendedTests: 'Liver Function Tests (LFTs), Hepatitis B & C Serology, Ultrasound Liver',
  ),

  // ----------------------------------------------------
  // BONES, JOINTS & SPINE
  // ----------------------------------------------------
  DiseaseConditionItem(
    id: 'bones',
    diseaseName: 'Joint, Knee & Arthritis Pain',
    urduName: 'جوڑوں اور گھٹنوں کا شدید درد',
    category: 'Bones & Spine',
    anatomySystem: 'Articular Cartilage',
    commonSymptoms: 'Morning knee stiffness, popping sounds, difficulty climbing stairs',
    doctorSpecialty: 'Orthopedic',
    doctorSpecialtyLabel: 'Orthopedic (Joint Specialist)',
    imageAsset: 'assets/images/disease_bones.jpg',
    accentColor: Color(0xFFD97706),
    clinicalOverview: 'Degenerative articular cartilage loss leading to subchondral bone friction and synovial inflammation.',
    recommendedTests: 'X-Ray Knee (Standing AP/Lat), Serum Uric Acid, ESR & CRP',
  ),
  DiseaseConditionItem(
    id: 'spine',
    diseaseName: 'Spine, Slip Disc & Backache',
    urduName: 'کمر درد، مہرے اور شیاٹیکا',
    category: 'Bones & Spine',
    anatomySystem: 'Vertebral Column',
    commonSymptoms: 'Lower back stabbing pain, radiating numbness down leg (Sciatica)',
    doctorSpecialty: 'Orthopedic',
    doctorSpecialtyLabel: 'Orthopedic (Spine Specialist)',
    imageAsset: 'assets/images/disease_bones.jpg',
    accentColor: Color(0xFFB45309),
    clinicalOverview: 'Intervertebral disc herniation compressing lumbosacral nerve roots causing neurological radiculopathy.',
    recommendedTests: 'MRI Lumbar Spine, Bone Mineral Density (DEXA Scan)',
  ),

  // ----------------------------------------------------
  // SKIN, DERMATOLOGY & HAIR
  // ----------------------------------------------------
  DiseaseConditionItem(
    id: 'skin',
    diseaseName: 'Skin Rashes, Acne & Eczema',
    urduName: 'جلد کی الرجی، دانے اور خارش',
    category: 'Skin & Hair',
    anatomySystem: 'Epidermal Layers',
    commonSymptoms: 'Cystic pimples, itchy red skin patches, hives, allergic dermis',
    doctorSpecialty: 'Dermatologist',
    doctorSpecialtyLabel: 'Dermatologist (Skin Specialist)',
    imageAsset: 'assets/images/disease_skin.jpg',
    accentColor: Color(0xFFE11D48),
    clinicalOverview: 'Pilosebaceous inflammation and dermal barrier disruption from bacterial dysbiosis or allergens.',
    recommendedTests: 'Skin Patch Test, Dermoscopy, Total Serum IgE',
  ),
  DiseaseConditionItem(
    id: 'hair',
    diseaseName: 'Hair Fall, Baldness & Scalp',
    urduName: 'بالوں کا گرنا، خشکی اور گنج پن',
    category: 'Skin & Hair',
    anatomySystem: 'Hair Follicles',
    commonSymptoms: 'Crown hair thinning, sudden patches, excessive shedding, stubborn dandruff',
    doctorSpecialty: 'Dermatologist',
    doctorSpecialtyLabel: 'Dermatologist (Hair & Scalp)',
    imageAsset: 'assets/images/disease_skin.jpg',
    accentColor: Color(0xFFBE123C),
    clinicalOverview: 'Follicular miniaturization triggered by androgenic hormones, nutritional deficits, or seborrheic dermatitis.',
    recommendedTests: 'Serum Ferritin, Thyroid Panel (TSH), Vitamin D3 Level',
  ),

  // ----------------------------------------------------
  // HEAD, NEUROLOGY & SENSES
  // ----------------------------------------------------
  DiseaseConditionItem(
    id: 'brain',
    diseaseName: 'Migraine, Nerves & Paralysis',
    urduName: 'شدید سر درد، آدھے سر کا درد اور اعصاب',
    category: 'Head & Senses',
    anatomySystem: 'Neural Synapses',
    commonSymptoms: 'Throbbing one-sided headache, light sensitivity, aura, facial twitching',
    doctorSpecialty: 'Neurologist',
    doctorSpecialtyLabel: 'Neurologist (Brain & Nerves)',
    imageAsset: 'assets/images/disease_brain.jpg',
    accentColor: Color(0xFF7C3AED),
    clinicalOverview: 'Neurovascular trigeminal activation provoking cortical spreading depression and cerebral vasodilation.',
    recommendedTests: 'Brain MRI with Angiogram, EEG, Nerve Conduction Study (NCS)',
  ),
  DiseaseConditionItem(
    id: 'vertigo',
    diseaseName: 'Vertigo, Dizziness & Stroke Risk',
    urduName: 'چکر آنا، بے ہوشی اور اعصابی کمزوری',
    category: 'Head & Senses',
    anatomySystem: 'Vestibular System',
    commonSymptoms: 'Spinning sensation when turning head, loss of balance, sudden numbness',
    doctorSpecialty: 'Neurologist',
    doctorSpecialtyLabel: 'Neurologist (Neuro & Balance)',
    imageAsset: 'assets/images/disease_brain.jpg',
    accentColor: Color(0xFF6D28D9),
    clinicalOverview: 'Otoconial displacement in the inner ear semicircular canals or central posterior circulation insufficiency.',
    recommendedTests: 'Carotid Doppler Ultrasound, Audiometry, Head CT Scan',
  ),
  DiseaseConditionItem(
    id: 'eyes',
    diseaseName: 'Blurry Vision & Cataract',
    urduName: 'نظر کی کمزوری، موتیا اور آنکھ کی جلن',
    category: 'Head & Senses',
    anatomySystem: 'Optic Lens & Retina',
    commonSymptoms: 'Cloudy vision, difficulty driving at night, dry eyes, eye redness',
    doctorSpecialty: 'Eye Specialist',
    doctorSpecialtyLabel: 'Eye Specialist (Ophthalmologist)',
    imageAsset: 'assets/images/disease_eyes.jpg',
    accentColor: Color(0xFF2563EB),
    clinicalOverview: 'Lens protein opacification and refractive errors obstructing sharp retinal photon focus.',
    recommendedTests: 'Slit Lamp Biomicroscopy, Tonometry (Eye Pressure), Optical Coherence Tomography (OCT)',
  ),
  DiseaseConditionItem(
    id: 'teeth',
    diseaseName: 'Toothache, Cavities & Gums',
    urduName: 'دانت کا درد، کیڑا لگنا اور مسوڑھے',
    category: 'Head & Senses',
    anatomySystem: 'Dental Pulp & Enamel',
    commonSymptoms: 'Hot/cold sensitivity, chewing ache, bleeding gums, bad breath',
    doctorSpecialty: 'Dentist',
    doctorSpecialtyLabel: 'Dentist (Dental Surgeon)',
    imageAsset: 'assets/images/disease_teeth.jpg',
    accentColor: Color(0xFF0891B2),
    clinicalOverview: 'Enamel demineralization spreading into the dentinal tubules and vascular dental pulp tissue.',
    recommendedTests: 'Dental OPG Panoramic X-Ray, Periapical Bitewing',
  ),
  DiseaseConditionItem(
    id: 'ent',
    diseaseName: 'Ear Pain & Sinus Congestion',
    urduName: 'کان کا پکنا اور سائنوسائٹس',
    category: 'Head & Senses',
    anatomySystem: 'Paranasal Sinuses',
    commonSymptoms: 'Facial forehead pressure, ear discharge, ringing sound (Tinnitus), blocked nose',
    doctorSpecialty: 'ENT Specialist',
    doctorSpecialtyLabel: 'ENT Specialist (Ear, Nose & Sinuses)',
    imageAsset: 'assets/images/disease_ent.jpg',
    accentColor: Color(0xFF6366F1),
    clinicalOverview: 'Ostium blockage of the paranasal cavities causing secondary bacterial or viral fluid retention.',
    recommendedTests: 'CT Scan Paranasal Sinuses, Pure Tone Audiogram',
  ),
  DiseaseConditionItem(
    id: 'throat',
    diseaseName: 'Tonsils & Throat Infection',
    urduName: 'گلے کی سوزش، درد اور ٹانسلز',
    category: 'Head & Senses',
    anatomySystem: 'Pharyngeal Lymph',
    commonSymptoms: 'Painful swallowing, swollen neck glands, hoarse voice, fever',
    doctorSpecialty: 'ENT Specialist',
    doctorSpecialtyLabel: 'ENT Specialist (Throat & Vocal)',
    imageAsset: 'assets/images/disease_ent.jpg',
    accentColor: Color(0xFF4F46E5),
    clinicalOverview: 'Acute streptococcal or viral infection of the palatine tonsils causing exudative inflammation.',
    recommendedTests: 'Throat Swab Culture, Rapid Strep Test, Complete Blood Count',
  ),
  DiseaseConditionItem(
    id: 'allergy',
    diseaseName: 'Allergy, Sneezing & Pollen Flu',
    urduName: 'چھینکیں، نزلہ اور موسمی الرجی',
    category: 'Head & Senses',
    anatomySystem: 'Nasal Mucosa',
    commonSymptoms: 'Continuous morning sneezes, watery itchy eyes, runny nose, dust reaction',
    doctorSpecialty: 'ENT Specialist',
    doctorSpecialtyLabel: 'ENT Specialist (Allergy & Rhinitis)',
    imageAsset: 'assets/images/disease_ent.jpg',
    accentColor: Color(0xFF4338CA),
    clinicalOverview: 'IgE-mediated hypersensitivity response of the upper respiratory mucosa to airborne environmental triggers.',
    recommendedTests: 'Nasal Endoscopy, Allergy Skin Prick Panel, Absolute Eosinophil Count',
  ),

  // ----------------------------------------------------
  // WOMEN, MATERNITY & CHILD HEALTH
  // ----------------------------------------------------
  DiseaseConditionItem(
    id: 'maternity',
    diseaseName: 'Pregnancy & Maternity Care',
    urduName: 'حمل، زچگی اور خواتین کی صحت',
    category: 'Women & Child',
    anatomySystem: 'Uterine System',
    commonSymptoms: 'Antenatal checkups, morning nausea, ultrasound timing, pelvic pain',
    doctorSpecialty: 'Gynecologist',
    doctorSpecialtyLabel: 'Gynecologist (Maternity & Obs)',
    imageAsset: 'assets/images/disease_maternity.jpg',
    accentColor: Color(0xFFEC4899),
    clinicalOverview: 'Complete antenatal, fetal viability, and reproductive tract healthcare monitoring across gestational trimesters.',
    recommendedTests: 'Pelvic Ultrasound (Obstetric Scan), Blood Group & Rh Factor, OGTT Glucose Test',
  ),
  DiseaseConditionItem(
    id: 'pcos',
    diseaseName: 'PCOS & Hormonal Imbalance',
    urduName: 'پی سی او ایس اور نسوانی ہارمونز کی خرابی',
    category: 'Women & Child',
    anatomySystem: 'Ovarian Cortex',
    commonSymptoms: 'Irregular cycles, sudden weight gain, facial hair, mood shifts',
    doctorSpecialty: 'Gynecologist',
    doctorSpecialtyLabel: 'Gynecologist (Women\'s Hormones)',
    imageAsset: 'assets/images/disease_maternity.jpg',
    accentColor: Color(0xFFDB2777),
    clinicalOverview: 'Endocrine disorder characterized by hyperandrogenism, polycystic ovarian morphology, and anovulation.',
    recommendedTests: 'Serum FSH/LH Ratio, Pelvic Ultrasound TVS, Serum Prolactin',
  ),
  DiseaseConditionItem(
    id: 'child',
    diseaseName: 'Child Fever, Flu & Growth',
    urduName: 'بچوں کا بخار، کھانسی اور نشوونما',
    category: 'Women & Child',
    anatomySystem: 'Pediatric Immune',
    commonSymptoms: 'Pediatric fever, poor feeding, routine EPI vaccination, persistent cough',
    doctorSpecialty: 'Pediatrician',
    doctorSpecialtyLabel: 'Pediatrician (Child Specialist)',
    imageAsset: 'assets/images/disease_child.jpg',
    accentColor: Color(0xFF059669),
    clinicalOverview: 'Pediatric physiological vulnerabilities requiring specialized weight-adjusted therapeutics and growth charting.',
    recommendedTests: 'Pediatric CBC with ESR, Urine DR, Growth Velocity Percentile Chart',
  ),

  // ----------------------------------------------------
  // MENTAL HEALTH & NEUROPSYCHIATRIC
  // ----------------------------------------------------
  DiseaseConditionItem(
    id: 'mental',
    diseaseName: 'Depression, Anxiety & Stress',
    urduName: 'شدید ذہنی دباؤ، اداسی اور پریشانی',
    category: 'Mental Health',
    anatomySystem: 'Neurotransmitter',
    commonSymptoms: 'Panic attacks, chronic worry, loss of interest, heart palpitations under stress',
    doctorSpecialty: 'Psychiatrist',
    doctorSpecialtyLabel: 'Psychiatrist (Mental Wellness)',
    imageAsset: 'assets/images/disease_mental.jpg',
    accentColor: Color(0xFF8B5CF6),
    clinicalOverview: 'Neurochemical monoamine dysregulation altering limbic emotional circuits and cognitive function.',
    recommendedTests: 'GAD-7 Anxiety Scale, PHQ-9 Depression Assessment, Thyroid Function Test',
  ),
  DiseaseConditionItem(
    id: 'insomnia',
    diseaseName: 'Insomnia & Sleep Disorders',
    urduName: 'بے خوابی، نیند کی کمی اور بے چینی',
    category: 'Mental Health',
    anatomySystem: 'Circadian Rhythm',
    commonSymptoms: 'Unable to fall asleep, restless legs, waking up tired, day drowsiness',
    doctorSpecialty: 'Psychiatrist',
    doctorSpecialtyLabel: 'Psychiatrist (Sleep Medicine)',
    imageAsset: 'assets/images/disease_mental.jpg',
    accentColor: Color(0xFF7C3AED),
    clinicalOverview: 'Disruption of the hypothalamic suprachiasmatic nucleus regulating the circadian melatonin sleep-wake cycle.',
    recommendedTests: 'Pittsburgh Sleep Quality Index (PSQI), Polysomnography (Sleep Study)',
  ),
];

/// Interactive section presenting diseases with realistic 3D medical imagery,
/// anatomical system badges, body-system filter chips, and instant doctor isolation.
class DiseaseConditionSection extends StatefulWidget {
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
  State<DiseaseConditionSection> createState() => _DiseaseConditionSectionState();
}

class _DiseaseConditionSectionState extends State<DiseaseConditionSection> {
  String _selectedCategory = 'All';

  final List<String> _categories = const [
    'All',
    'Vital Organs',
    'Bones & Spine',
    'Skin & Hair',
    'Head & Senses',
    'Women & Child',
    'Mental Health',
  ];

  List<DiseaseConditionItem> get _filteredConditions {
    if (_selectedCategory == 'All') return kCommonDiseaseConditions;
    return kCommonDiseaseConditions
        .where((d) => d.category.toLowerCase() == _selectedCategory.toLowerCase())
        .toList();
  }

  void _open3DClinicalDossier(BuildContext context, DiseaseConditionItem item) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final strong = isDark ? Colors.white : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return Container(
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF0B132B) : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.4),
                blurRadius: 30,
                offset: const Offset(0, -10),
              ),
            ],
          ),
          padding: EdgeInsets.only(
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 24,
            left: 20,
            right: 20,
            top: 12,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Top drag handle
                Center(
                  child: Container(
                    width: 44,
                    height: 5,
                    decoration: BoxDecoration(
                      color: isDark ? Colors.white24 : AppColors.slate300,
                      borderRadius: BorderRadius.circular(3),
                    ),
                  ),
                ),
                const SizedBox(height: 18),

                // Hero 3D Anatomical Render Container
                Stack(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(20),
                      child: Container(
                        height: 200,
                        width: double.infinity,
                        decoration: BoxDecoration(
                          color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF1F5F9),
                        ),
                        child: Image.asset(
                          item.imageAsset,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => Container(
                            color: item.accentColor.withValues(alpha: 0.2),
                            child: Center(
                              child: Icon(LucideIcons.activity, color: item.accentColor, size: 48),
                            ),
                          ),
                        ),
                      ),
                    ),
                    Positioned.fill(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(20),
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [
                              Colors.transparent,
                              Colors.black.withValues(alpha: 0.15),
                              Colors.black.withValues(alpha: 0.85),
                            ],
                            stops: const [0.0, 0.4, 1.0],
                          ),
                        ),
                      ),
                    ),
                    Positioned(
                      top: 14,
                      left: 14,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.75),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 7,
                              height: 7,
                              decoration: BoxDecoration(
                                color: item.accentColor,
                                shape: BoxShape.circle,
                                boxShadow: [
                                  BoxShadow(color: item.accentColor, blurRadius: 6, spreadRadius: 1),
                                ],
                              ),
                            ),
                            const SizedBox(width: 6),
                            Text(
                              '${item.anatomySystem.toUpperCase()} • 3D ATLAS',
                              style: const TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                                letterSpacing: 0.6,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    Positioned(
                      bottom: 14,
                      left: 14,
                      right: 14,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.diseaseName,
                            style: const TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                              letterSpacing: -0.3,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            item.urduName,
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: Colors.white.withValues(alpha: 0.9),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),

                // Clinical Pathology Overview
                Text(
                  'CLINICAL OVERVIEW',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.8,
                    color: item.accentColor,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  item.clinicalOverview,
                  style: TextStyle(
                    fontSize: 13,
                    color: strong,
                    height: 1.4,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 14),

                // Symptoms & Recommended Diagnostics
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: isDark ? const Color(0xFF1E293B) : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: isDark ? AppColors.slate800 : AppColors.slate200,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(LucideIcons.alertCircle, size: 15, color: item.accentColor),
                          const SizedBox(width: 8),
                          Text(
                            'Key Clinical Symptoms',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: strong,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        item.commonSymptoms,
                        style: TextStyle(fontSize: 11.5, color: muted, height: 1.3),
                      ),
                      const Divider(height: 18),
                      Row(
                        children: [
                          const Icon(LucideIcons.stethoscope, size: 15, color: Color(0xFF10B981)),
                          const SizedBox(width: 8),
                          Text(
                            'Standard Diagnostic Screenings',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: strong,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        item.recommendedTests,
                        style: TextStyle(fontSize: 11.5, color: muted, height: 1.3),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 18),

                // Action Buttons
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {
                          Navigator.of(ctx).pop();
                          widget.onSelectSpecialty(item.doctorSpecialty);
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: item.accentColor,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          elevation: 4,
                        ),
                        icon: const Icon(LucideIcons.userCheck, size: 18),
                        label: Text(
                          'Consult ${item.doctorSpecialty} Now',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final strong = isDark ? Colors.white : AppColors.slate900;
    final muted = isDark ? AppColors.slate400 : AppColors.slate500;

    // Check if an active disease filter is currently selected
    DiseaseConditionItem? activeItem;
    for (final item in kCommonDiseaseConditions) {
      if (item.doctorSpecialty.toLowerCase() == widget.selectedSpecialty.toLowerCase()) {
        activeItem = item;
        break;
      }
    }

    final conditions = _filteredConditions;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Header
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 10),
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
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3.5),
                          decoration: BoxDecoration(
                            color: const Color(0xFF38B6FF).withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(LucideIcons.activity, size: 11, color: Color(0xFF38B6FF)),
                              SizedBox(width: 5),
                              Text(
                                '3D CLINICAL DISEASE ATLAS',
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
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: isDark ? AppColors.slate800 : AppColors.slate200,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            '${kCommonDiseaseConditions.length} Conditions',
                            style: TextStyle(
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              color: muted,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 5),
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
                      'Tap any condition to view realistic 3D visuals & matching verified doctors',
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
                  onPressed: widget.onClearFilter,
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    backgroundColor: isDark ? AppColors.slate800 : AppColors.slate100,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  icon: const Icon(LucideIcons.x, size: 13, color: Color(0xFFEF4444)),
                  label: const Text(
                    'Reset',
                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFFEF4444)),
                  ),
                ),
            ],
          ),
        ),

        // Body System Category Filter Tabs
        SizedBox(
          height: 34,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            itemCount: _categories.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (context, idx) {
              final cat = _categories[idx];
              final isCatSelected = cat == _selectedCategory;

              return InkWell(
                onTap: () {
                  setState(() {
                    _selectedCategory = cat;
                  });
                },
                borderRadius: BorderRadius.circular(20),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: isCatSelected
                        ? const Color(0xFF38B6FF)
                        : (isDark ? const Color(0xFF1E293B) : Colors.white),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isCatSelected
                          ? const Color(0xFF38B6FF)
                          : (isDark ? AppColors.slate800 : AppColors.slate200),
                      width: 1.0,
                    ),
                    boxShadow: isCatSelected
                        ? [
                            BoxShadow(
                              color: const Color(0xFF38B6FF).withValues(alpha: 0.35),
                              blurRadius: 10,
                              offset: const Offset(0, 2),
                            ),
                          ]
                        : null,
                  ),
                  child: Text(
                    cat == 'All' ? 'All Diseases (${kCommonDiseaseConditions.length})' : cat,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: isCatSelected ? FontWeight.w800 : FontWeight.w600,
                      color: isCatSelected ? Colors.white : (isDark ? Colors.white70 : AppColors.slate700),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 12),

        // Active Condition Highlight Banner
        if (activeItem != null)
          Container(
            margin: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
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
                    width: 40,
                    height: 40,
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
                  onPressed: widget.onClearFilter,
                  icon: const Icon(LucideIcons.x, size: 16),
                  color: muted,
                  tooltip: 'Show all doctors',
                ),
              ],
            ),
          ),

        // Horizontal Carousel of Photorealistic 3D Disease Cards
        SizedBox(
          height: 254,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            itemCount: conditions.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final item = conditions[index];
              final isSelected = item.doctorSpecialty.toLowerCase() == widget.selectedSpecialty.toLowerCase();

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
          widget.onClearFilter();
        } else {
          widget.onSelectSpecialty(item.doctorSpecialty);
        }
      },
      borderRadius: BorderRadius.circular(18),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeInOut,
        width: 176,
        padding: const EdgeInsets.all(9),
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
                    blurRadius: 18,
                    offset: const Offset(0, 5),
                  ),
                ]
              : [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: isDark ? 0.35 : 0.05),
                    blurRadius: 10,
                    offset: const Offset(0, 3),
                  ),
                ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 3D Realistic Image Container with Floating Badges
            Stack(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(13),
                  child: SizedBox(
                    width: double.infinity,
                    height: 110,
                    child: Image.asset(
                      item.imageAsset,
                      fit: BoxFit.cover,
                      filterQuality: FilterQuality.high,
                      errorBuilder: (ctx, err, stack) {
                        return Container(
                          height: 110,
                          decoration: BoxDecoration(
                            color: item.accentColor.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(13),
                          ),
                          child: Center(
                            child: Icon(LucideIcons.activity, color: item.accentColor, size: 30),
                          ),
                        );
                      },
                    ),
                  ),
                ),

                // Cinematic Dark Vignette Overlay
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(13),
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.transparent,
                          Colors.black.withValues(alpha: 0.05),
                          Colors.black.withValues(alpha: 0.75),
                        ],
                        stops: const [0.0, 0.45, 1.0],
                      ),
                    ),
                  ),
                ),

                // Floating Anatomical Subsystem Pill
                Positioned(
                  top: 7,
                  left: 7,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.72),
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: Colors.white.withValues(alpha: 0.2), width: 0.8),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 5.5,
                          height: 5.5,
                          decoration: BoxDecoration(
                            color: item.accentColor,
                            shape: BoxShape.circle,
                            boxShadow: [
                              BoxShadow(color: item.accentColor, blurRadius: 4, spreadRadius: 1),
                            ],
                          ),
                        ),
                        const SizedBox(width: 4.5),
                        Text(
                          item.anatomySystem.toUpperCase(),
                          style: const TextStyle(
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

                // 3D Dossier Inspect Button
                Positioned(
                  top: 7,
                  right: 7,
                  child: InkWell(
                    onTap: () => _open3DClinicalDossier(context, item),
                    borderRadius: BorderRadius.circular(6),
                    child: Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.72),
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.2), width: 0.8),
                      ),
                      child: const Icon(LucideIcons.scanLine, size: 12, color: Colors.white),
                    ),
                  ),
                ),

                // Selected Checkmark Badge
                if (isSelected)
                  Positioned(
                    bottom: 7,
                    right: 7,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                      decoration: BoxDecoration(
                        color: item.accentColor,
                        borderRadius: BorderRadius.circular(6),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.3),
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

            // Disease English Name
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

            // Disease Urdu Subtitle
            Text(
              item.urduName,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w600,
                color: isDark ? AppColors.slate300 : AppColors.slate600,
                height: 1.2,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 3),

            // Symptoms preview
            Text(
              item.commonSymptoms,
              style: TextStyle(
                fontSize: 8.8,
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
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4.5),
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
                    isSelected ? LucideIcons.checkCircle : LucideIcons.user,
                    size: 11,
                    color: isSelected ? Colors.white : item.accentColor,
                  ),
                  const SizedBox(width: 4),
                  Flexible(
                    child: Text(
                      isSelected ? 'Showing ${item.doctorSpecialty}' : 'Find ${item.doctorSpecialty}',
                      style: TextStyle(
                        fontSize: 9.5,
                        fontWeight: FontWeight.w800,
                        color: isSelected ? Colors.white : strong,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  const SizedBox(width: 2),
                  Icon(
                    LucideIcons.chevronRight,
                    size: 10,
                    color: isSelected ? Colors.white : muted,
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
