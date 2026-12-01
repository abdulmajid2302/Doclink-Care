import 'dart:math' as math;
import '../../features/patient/models/doctor_model.dart';

// ============================================================================
// STAGE 1: DENSE CLINICAL VECTOR REPRESENTATION (R^d Embedding Space)
// ============================================================================

/// Number of primary clinical dimensions in the DocLink dense embedding space.
const int kClinicalEmbeddingDimensions = 18;

/// Clinical domain vector indices:
/// 0: Cardiology      6: Psychiatry        12: General Medicine
/// 1: Dermatology     7: Gynecology        13: Surgery
/// 2: Neurology       8: ENT               14: Endocrinology
/// 3: Pediatrics      9: Ophthalmology     15: Oncology
/// 4: Dentistry      10: Urology           16: Nephrology
/// 5: Orthopedics    11: Gastroenterology  17: Pulmonology
const Map<String, int> kSpecialtyDomainIndex = {
  'heart': 0,
  'cardiac': 0,
  'cardio': 0,
  'cardiology': 0,
  'cardiologist': 0,
  'dermat': 1,
  'dermatology': 1,
  'dermatologist': 1,
  'skin': 1,
  'neuro': 2,
  'neurology': 2,
  'neurologist': 2,
  'brain': 2,
  'pediat': 3,
  'pediatrics': 3,
  'pediatrician': 3,
  'child': 3,
  'dent': 4,
  'dentist': 4,
  'dental': 4,
  'teeth': 4,
  'tooth': 4,
  'ortho': 5,
  'orthopedic': 5,
  'orthopedics': 5,
  'bone': 5,
  'joint': 5,
  'psych': 6,
  'psychiatry': 6,
  'psychiatrist': 6,
  'mental': 6,
  'gynec': 7,
  'gynecology': 7,
  'gynecologist': 7,
  'women': 7,
  'ent': 8,
  'ear': 8,
  'nose': 8,
  'throat': 8,
  'eye': 9,
  'ophthalmology': 9,
  'ophthalmologist': 9,
  'vision': 9,
  'urolog': 10,
  'urology': 10,
  'urologist': 10,
  'gastro': 11,
  'gastroenterology': 11,
  'stomach': 11,
  'digest': 11,
  'general': 12,
  'physician': 12,
  'gp': 12,
  'medicine': 12,
  'surgeon': 13,
  'surgery': 13,
  'endocr': 14,
  'endocrinology': 14,
  'diabetes': 14,
  'hormone': 14,
  'thyroid': 14,
  'oncol': 15,
  'oncology': 15,
  'cancer': 15,
  'tumor': 15,
  'nephro': 16,
  'nephrology': 16,
  'kidney': 16,
  'pulmon': 17,
  'pulmonology': 17,
  'lung': 17,
  'respiratory': 17,
};

/// Clinical symptom lexicon mapped to embedding dimensions for semantic retrieval.
const Map<String, List<String>> kSymptomLexicon = {
  // Cardiology (0)
  'heart': [
    'cardio', 'cardiac', 'palpitation', 'palpitations', 'angina', 'chest pain',
    'chest tightness', 'heart attack', 'high bp', 'arrhythmia', 'hypertension'
  ],
  // Dermatology (1)
  'skin': [
    'rash', 'itching', 'eczema', 'acne', 'pigmentation', 'hair loss', 'psoriasis',
    'dandruff'
  ],
  // Neurology (2)
  'neuro': [
    'headache', 'migraine', 'dizziness', 'seizure', 'numbness', 'stroke',
    'vertigo', 'tremor'
  ],
  // Pediatrics (3)
  'pediat': [
    'child', 'baby', 'infant', 'vaccination', 'newborn', 'measles', 'pediatric'
  ],
  // Dentistry (4)
  'dent': [
    'tooth', 'teeth', 'cavity', 'bleeding gums', 'root canal', 'braces',
    'dental ache', 'toothache'
  ],
  // Orthopedics (5)
  'ortho': [
    'bone', 'joint', 'fracture', 'arthritis', 'back pain', 'knee pain',
    'sciatica', 'spine'
  ],
  // Psychiatry (6)
  'psych': [
    'depression', 'anxiety', 'insomnia', 'panic', 'stress', 'bipolar',
    'hallucination'
  ],
  // Gynecology (7)
  'gynec': [
    'pregnancy', 'maternity', 'menstrual', 'pcos', 'fibroid', 'contraception',
    'infertility'
  ],
  // ENT (8)
  'ent': [
    'ear', 'nose', 'throat', 'sinusitis', 'tonsils', 'hearing loss', 'hoarseness'
  ],
  // Ophthalmology (9)
  'eye': [
    'vision', 'cataract', 'glaucoma', 'blurry', 'red eye', 'spectacles', 'retina'
  ],
  // Urology (10)
  'urolog': [
    'urine', 'kidney stone', 'prostate', 'burning urination', 'incontinence',
    'bladder'
  ],
  // Gastroenterology (11)
  'gastro': [
    'stomach', 'digestion', 'acid reflux', 'gerd', 'constipation', 'diarrhea',
    'liver', 'jaundice'
  ],
  // General Medicine (12)
  'general': [
    'fever', 'flu', 'cough', 'weakness', 'fatigue', 'infection', 'vomiting',
    'body ache'
  ],
  // Surgery (13)
  'surgeon': [
    'hernia', 'appendix', 'gallbladder', 'cyst', 'wound', 'surgical excision',
    'lump'
  ],
  // Endocrinology (14)
  'endocr': [
    'diabetes', 'sugar', 'thyroid', 'hormonal', 'metabolic', 'hyperthyroid',
    'insulin'
  ],
  // Oncology (15)
  'oncol': [
    'tumor', 'cancer', 'biopsy', 'chemotherapy', 'radiation', 'malignancy'
  ],
  // Nephrology (16)
  'nephro': [
    'creatinine', 'dialysis', 'renal failure', 'proteinuria', 'kidney disease'
  ],
  // Pulmonology (17)
  'pulmon': [
    'asthma', 'breathless', 'pneumonia', 'copd', 'bronchitis', 'lung'
  ],
};

/// High-dimensional dense vector representing clinical features.
class ClinicalVector {
  final List<double> values;

  ClinicalVector(List<double> raw) : values = List<double>.unmodifiable(_normalize(raw));

  static List<double> _normalize(List<double> raw) {
    double normSq = 0.0;
    for (final v in raw) {
      normSq += v * v;
    }
    final norm = math.sqrt(normSq);
    if (norm == 0.0) return List<double>.filled(raw.length, 0.0);
    return raw.map((v) => v / norm).toList();
  }

  /// Cosine similarity via dot product on L2-normalized vectors: U • V in [-1.0, 1.0]
  double dot(ClinicalVector other) {
    assert(values.length == other.values.length);
    double sum = 0.0;
    for (int i = 0; i < values.length; i++) {
      sum += values[i] * other.values[i];
    }
    return sum.clamp(-1.0, 1.0);
  }
}

/// Embeds raw query text into the clinical vector space.
ClinicalVector embedClinicalText(String text) {
  final normalized = normalizeSearchText(text);
  final raw = List<double>.filled(kClinicalEmbeddingDimensions, 0.0);
  if (normalized.isEmpty) return ClinicalVector(raw);

  // 1. Direct multi-word symptom phrase matching against normalized text
  for (final domain in kSymptomLexicon.entries) {
    final domainIndex = kSpecialtyDomainIndex[domain.key] ?? 12;
    for (final symptom in domain.value) {
      if (symptom.contains(' ')) {
        if (normalized.contains(symptom)) {
          raw[domainIndex] += 5.0;
        }
      }
    }
  }

  // 2. Stopwords set to prevent noisy sub-string collisions
  const stopwords = {
    'and', 'the', 'with', 'for', 'in', 'of', 'a', 'an', 'to', 'is', 'are', 'was',
    'has', 'have', 'had', 'severe', 'acute', 'chronic', 'mild', 'very', 'feeling',
    'dr', 'doctor', 'clinic', 'hospital'
  };

  final words = normalized
      .split(' ')
      .where((w) => w.isNotEmpty && !stopwords.contains(w))
      .toList();

  for (final word in words) {
    // 3. Direct specialty domain match
    for (final entry in kSpecialtyDomainIndex.entries) {
      if (word == entry.key ||
          (word.length >= 4 && entry.key.contains(word)) ||
          (entry.key.length >= 4 && word.contains(entry.key))) {
        raw[entry.value] += 4.0;
      }
    }

    // 4. Single-word symptom lexicon match
    for (final domain in kSymptomLexicon.entries) {
      final domainIndex = kSpecialtyDomainIndex[domain.key] ?? 12;
      for (final symptom in domain.value) {
        if (!symptom.contains(' ')) {
          if (word == symptom ||
              (word.length >= 4 && symptom.contains(word)) ||
              (symptom.length >= 4 && word.contains(symptom))) {
            raw[domainIndex] += 3.0;
          }
        }
      }
    }
  }

  return ClinicalVector(raw);
}

// ============================================================================
// STAGE 2 & 3: TWO-TOWER NEURAL ARCHITECTURE (Patient Tower & Doctor Tower)
// ============================================================================

/// Patient Tower Encoding (U): Encodes real-time query, urgency, budget, location.
class PatientTowerVector {
  final String rawQuery;
  final ClinicalVector semanticVector;
  final bool isUrgent;
  final String userCity;
  final double? userLat;
  final double? userLng;
  final double maxBudget;

  PatientTowerVector({
    required this.rawQuery,
    required this.userCity,
    this.isUrgent = false,
    this.userLat,
    this.userLng,
    this.maxBudget = 5000.0,
  }) : semanticVector = embedClinicalText(rawQuery);
}

/// Doctor Tower Encoding (V): Encodes doctor's expertise, credentials, location, duty.
class DoctorTowerVector {
  final DoctorModel doctor;
  final ClinicalVector semanticVector;

  DoctorTowerVector(this.doctor)
      : semanticVector = embedClinicalText(
          '${doctor.specialty} ${doctor.bio ?? ''} ${doctor.clinicName}',
        );
}

// ============================================================================
// STAGE 4: MULTI-OBJECTIVE HEAVY RANKING VALUE OPTIMIZATION (MTML)
// ============================================================================

/// Tunable objectives balancing clinical fit, emergency speed, quality, and friction.
class HealthcareRankingWeights {
  final double wClinicalFit;   // w1: Semantic + lexical relevance
  final double wEmergencyDuty;  // w2: On-duty emergency boost
  final double wQuality;        // w3: Bayesian rating + experience
  final double wProximity;      // w4: Spatial distance decay
  final double wAffordability;  // w5: Price friction penalty

  const HealthcareRankingWeights({
    this.wClinicalFit = 45.0,
    this.wEmergencyDuty = 25.0,
    this.wQuality = 15.0,
    this.wProximity = 10.0,
    this.wAffordability = 5.0,
  });
}

/// Computes the heavy-ranking multi-objective value score for a candidate doctor.
double computeTwoTowerScore({
  required PatientTowerVector patient,
  required DoctorTowerVector doctorTower,
  HealthcareRankingWeights weights = const HealthcareRankingWeights(),
}) {
  final doctor = doctorTower.doctor;

  // Head 1: P(ClinicalFit) via Dense Vector Cosine Similarity + Lexical Boost
  final cosineSim = patient.semanticVector.dot(doctorTower.semanticVector);
  final denseScore = math.max(0.0, cosineSim);
  final lexicalMatch = doctorMatchesSearch(doctor, patient.rawQuery);
  final lexicalScore = lexicalMatch.match ? math.max(0.5, lexicalMatch.score / 100.0) : 0.0;

  final double clinicalFitScore;
  if (patient.rawQuery.trim().isEmpty) {
    clinicalFitScore = 1.0;
  } else if (lexicalScore > 0 && denseScore > 0) {
    clinicalFitScore = math.min(1.0, (lexicalScore * 0.4) + (denseScore * 0.6) + 0.2);
  } else if (denseScore > 0) {
    clinicalFitScore = denseScore;
  } else {
    clinicalFitScore = lexicalScore;
  }

  // Head 2: P(EmergencyUrgency)
  // When patient is urgent, emergency duty heavily dictates ranking.
  // For standard non-urgent discovery, emergency duty is a small tiebreaker (0.2)
  // only if there is clinical relevance so irrelevant specialties don't outrank.
  final emergencyDutyScore = doctor.isAvailableEmergency ? 1.0 : 0.0;
  final emergencyRelevance = patient.isUrgent
      ? 1.0
      : (clinicalFitScore > 0.1 ? 0.2 : 0.0);
  final urgencyMultiplier = patient.isUrgent ? 2.0 : 1.0;

  // Head 3: P(Quality) - Bayesian Smoothed Rating + Experience Log-Scale
  // Prevents 1 review of 5.0 from outranking 200 reviews of 4.9
  final bayesianRating = (doctor.rating * doctor.numReviews + 4.5 * 10) / (doctor.numReviews + 10);
  final normalizedRating = (bayesianRating / 5.0).clamp(0.0, 1.0);
  final experienceScore = math.min(doctor.experience / 25.0, 1.0);
  final qualityScore = (normalizedRating * 0.7) + (experienceScore * 0.3);

  // Head 4: P(Proximity) - Exponential spatial distance decay
  double proximityScore = 0.5;
  if (doctor.distance != null) {
    proximityScore = math.exp(-0.12 * doctor.distance!);
  } else if (patient.userCity.isNotEmpty) {
    final sameCity = normalizeSearchText(doctor.city) == normalizeSearchText(patient.userCity);
    proximityScore = sameCity ? 0.9 : 0.3;
  }

  // Head 5: P(Affordability) - Normalized budget ratio
  final feeRatio = doctor.fees / math.max(patient.maxBudget, 1000.0);
  final affordabilityScore = (1.0 - (feeRatio * 0.4)).clamp(0.0, 1.0);

  // Multi-Objective Total Score Formula:
  final totalScore = (weights.wClinicalFit * clinicalFitScore) +
      (weights.wEmergencyDuty * emergencyDutyScore * urgencyMultiplier * emergencyRelevance) +
      (weights.wQuality * qualityScore) +
      (weights.wProximity * proximityScore) +
      (weights.wAffordability * affordabilityScore);

  return totalScore;
}

// ============================================================================
// CANDIDATE GENERATION & HYBRID SEARCH RUNTIME
// ============================================================================

/// Lexical Specialty Aliases dictionary preserving 100% web frontend parity.
const Map<String, List<String>> specialtyAliases = {
  'cardio': ['cardio', 'cardiology', 'cardiologist', 'cardiac', 'heart'],
  'dermat': ['dermat', 'dermatology', 'dermatologist', 'skin', 'hair'],
  'skin': ['dermat', 'dermatology', 'dermatologist', 'skin', 'hair'],
  'neuro': ['neuro', 'neurology', 'neurologist', 'brain', 'nerve'],
  'pediat': ['pediat', 'pediatrics', 'pediatrician', 'child', 'children', 'baby'],
  'dent': ['dent', 'dentist', 'dental', 'tooth', 'teeth'],
  'ortho': ['ortho', 'orthopedic', 'orthopedics', 'orthopaedic', 'bone', 'joint'],
  'psych': ['psych', 'psychiatry', 'psychiatrist', 'mental'],
  'gynec': ['gynec', 'gynecologist', 'gynaec', 'gynaecologist', 'women', 'obgyn'],
  'ent': ['ent', 'ear', 'nose', 'throat', 'otolaryngology'],
  'eye': ['eye', 'ophthal', 'ophthalmologist', 'ophthalmology', 'vision'],
  'urolog': ['urolog', 'urology', 'urologist', 'kidney', 'bladder'],
  'gastro': ['gastro', 'gastroenterology', 'stomach', 'digest'],
  'general': ['general physician', 'general medicine', 'physician', 'gp'],
  'surgeon': ['surgeon', 'surgery', 'surgical'],
  'endocr': ['endocr', 'endocrinology', 'diabetes', 'hormone', 'thyroid'],
  'oncol': ['oncol', 'oncology', 'cancer'],
  'nephro': ['nephro', 'nephrology', 'kidney'],
  'radio': ['radio', 'radiology', 'xray', 'x-ray'],
};

class DoctorSearchMatch {
  final bool match;
  final double score;

  const DoctorSearchMatch({required this.match, required this.score});
}

class _FieldWeight {
  final String val;
  final double weight;
  const _FieldWeight(this.val, this.weight);
}

/// Normalizes text by removing punctuation, converting to lowercase, and collapsing whitespace.
String normalizeSearchText(String? str) {
  if (str == null || str.isEmpty) return '';
  return str
      .toLowerCase()
      .replaceAll(RegExp(r'[.,/#!$%^&*;:{}=\-_`~()]'), '')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
}

/// Expands search terms using specialty aliases.
List<String> expandSearchTerms(String query) {
  final normalized = normalizeSearchText(query);
  if (normalized.isEmpty) return const [];

  final terms = normalized.split(' ').where((s) => s.isNotEmpty).toSet();
  terms.add(normalized);

  for (final aliases in specialtyAliases.values) {
    final hit = aliases.any(
      (alias) => normalized.contains(alias) || alias.contains(normalized),
    );
    if (hit) {
      terms.addAll(aliases);
    }
  }

  return terms.toList();
}

/// Returns true when query partially matches a doctor's specialty/specialization.
bool matchesSpecialtyQuery(String? specialty, String query) {
  final spec = normalizeSearchText(specialty);
  final q = normalizeSearchText(query);
  if (spec.isEmpty || q.isEmpty || q.length < 2) return false;

  if (spec.contains(q) || q.contains(spec)) return true;

  final specWords = spec.split(RegExp(r'[\s,&/()\-]+')).where((s) => s.isNotEmpty).toList();
  final queryTerms = expandSearchTerms(q);

  return queryTerms.any((term) {
    if (term.length < 2) return false;
    if (spec.contains(term)) return true;
    return specWords.any(
      (word) =>
          word.startsWith(term) ||
          term.startsWith(word) ||
          (term.length >= 3 && word.contains(term)),
    );
  });
}

/// Matches a doctor against search query using the web frontend algorithm with relevance scoring.
DoctorSearchMatch doctorMatchesSearch(DoctorModel doctor, String query) {
  final q = normalizeSearchText(query);
  if (q.isEmpty) return const DoctorSearchMatch(match: true, score: 1.0);

  final specialty = doctor.specialty;
  final name = normalizeSearchText(doctor.name);
  final city = normalizeSearchText(doctor.city);
  final clinic = normalizeSearchText(doctor.clinicName);
  final location = normalizeSearchText(doctor.address);
  final bio = normalizeSearchText(doctor.bio);

  if (matchesSpecialtyQuery(specialty, q)) {
    return const DoctorSearchMatch(match: true, score: 90.0);
  }

  final queryWords = q.split(' ').where((s) => s.isNotEmpty).toList();
  const synonyms = ['dr', 'doctor', 'doc'];

  double relevanceScore = 0;
  final fields = [
    _FieldWeight(name, 10),
    _FieldWeight(normalizeSearchText(specialty), 8),
    _FieldWeight(city, 5),
    _FieldWeight(clinic, 4),
    _FieldWeight(location, 3),
    _FieldWeight(bio, 2),
  ];

  final matchesAll = queryWords.every((qWord) {
    bool found = synonyms.contains(qWord);

    for (final field in fields) {
      final val = field.val;
      if (val.isEmpty || found) continue;
      if (val == qWord) {
        relevanceScore += field.weight * 50;
        found = true;
      } else if (val.startsWith(qWord)) {
        relevanceScore += field.weight * 20;
        found = true;
      } else if (val.contains(qWord)) {
        relevanceScore += field.weight * 5;
        found = true;
      }
    }

    if (!found && matchesSpecialtyQuery(specialty, qWord)) {
      relevanceScore += 40;
      found = true;
    }

    return found;
  });

  return DoctorSearchMatch(match: matchesAll, score: relevanceScore);
}

/// Checks if query looks like a specialty search for intelligent empty-state feedback.
bool isLikelySpecialtySearch(String query, [List<String> knownSpecialties = const []]) {
  final q = normalizeSearchText(query);
  if (q.length < 2) return false;

  if (knownSpecialties.any((spec) => matchesSpecialtyQuery(spec, q))) return true;

  return specialtyAliases.entries.any((entry) {
    final key = entry.key;
    final aliases = entry.value;
    if (q.contains(key) || key.contains(q)) return true;
    return aliases.any((alias) => q.contains(alias) || alias.contains(q));
  });
}

/// Resolves human-friendly display label for matched specialty.
String getMatchingSpecialtyLabel(String query, [List<String> knownSpecialties = const []]) {
  final q = normalizeSearchText(query);
  if (q.isEmpty) return query;

  for (final spec in knownSpecialties) {
    if (matchesSpecialtyQuery(spec, q)) return spec;
  }

  for (final entry in specialtyAliases.entries) {
    if (entry.value.any((alias) => q.contains(alias) || alias.contains(q))) {
      for (final spec in knownSpecialties) {
        if (matchesSpecialtyQuery(spec, entry.key)) return spec;
      }
      final key = entry.key;
      return key.isEmpty ? key : '${key[0].toUpperCase()}${key.substring(1)}';
    }
  }

  return query.trim();
}

/// Represents a human-friendly medical specialty description tailored
/// for everyday patients, including those with limited formal education.
class SpecialtyDescriptor {
  final String key; // e.g. 'all', 'Dermatologist', 'Urologist', etc.
  final String easyName; // e.g. 'Skin & Hair', 'Kidney & Bladder', etc.
  final String formalName; // e.g. 'Dermatologist', 'Urologist', etc.
  final String simpleExplanation; // e.g. 'Acne, itching, rashes, hair fall'
  final String emoji; // e.g. '🧴', '💧', '❤️'
  final String? imageAsset; // e.g. 'assets/images/disease_kidney.jpg'

  const SpecialtyDescriptor({
    required this.key,
    required this.easyName,
    required this.formalName,
    required this.simpleExplanation,
    required this.emoji,
    this.imageAsset,
  });

  String get dropdownLabel => key == 'all' ? 'All Specialties' : '$easyName ($formalName)';
  String get fullTitle => key == 'all' ? 'All Specialties (All Doctors)' : '$easyName • $formalName';
  String get badgeLabel => key == 'all' ? 'ALL SPECIALISTS' : '${easyName.toUpperCase()} • ${formalName.toUpperCase()}';
}

/// Comprehensive list of patient-friendly specialties mapping complex medical
/// terms to simple, understandable body parts and everyday health concerns.
const List<SpecialtyDescriptor> kSpecialtyDescriptors = [
  SpecialtyDescriptor(
    key: 'all',
    easyName: 'All Specialties',
    formalName: 'All Doctors',
    simpleExplanation: 'View every specialist doctor available',
    emoji: '🌟',
  ),
  SpecialtyDescriptor(
    key: 'Dermatologist',
    easyName: 'Skin & Hair',
    formalName: 'Dermatologist',
    simpleExplanation: 'Acne, itching, rashes, hair fall, skin allergy',
    emoji: '🧴',
    imageAsset: 'assets/images/disease_skin.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Urologist',
    easyName: 'Kidney & Bladder',
    formalName: 'Urologist',
    simpleExplanation: 'Kidney stones, urine burning, bladder pain',
    emoji: '💧',
    imageAsset: 'assets/images/disease_kidney.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Cardiologist',
    easyName: 'Heart & Chest',
    formalName: 'Cardiologist',
    simpleExplanation: 'Chest pain, high blood pressure, palpitations',
    emoji: '❤️',
    imageAsset: 'assets/images/disease_heart.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Orthopedic',
    easyName: 'Bones & Joints',
    formalName: 'Orthopedic',
    simpleExplanation: 'Knee pain, fractures, backache, arthritis',
    emoji: '🦴',
    imageAsset: 'assets/images/disease_bones.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Pediatrician',
    easyName: 'Children & Kids',
    formalName: 'Pediatrician',
    simpleExplanation: 'Child fever, vaccinations, baby health, cough',
    emoji: '👶',
    imageAsset: 'assets/images/disease_child.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Neurologist',
    easyName: 'Brain & Nerves',
    formalName: 'Neurologist',
    simpleExplanation: 'Headaches, migraines, seizures, nerve numbness',
    emoji: '🧠',
    imageAsset: 'assets/images/disease_brain.jpg',
  ),
  SpecialtyDescriptor(
    key: 'General Physician',
    easyName: 'General & Fever',
    formalName: 'Physician',
    simpleExplanation: 'Fever, flu, weakness, cough, infection',
    emoji: '🩺',
    imageAsset: 'assets/images/disease_stomach.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Dentist',
    easyName: 'Teeth & Dental',
    formalName: 'Dentist',
    simpleExplanation: 'Toothache, bleeding gums, cavities, braces',
    emoji: '🦷',
    imageAsset: 'assets/images/disease_teeth.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Psychiatrist',
    easyName: 'Mind & Mental Health',
    formalName: 'Psychiatrist',
    simpleExplanation: 'Stress, anxiety, sleep problems, depression',
    emoji: '🧘',
    imageAsset: 'assets/images/disease_mental.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Gynecologist',
    easyName: 'Women\'s Health',
    formalName: 'Gynecologist',
    simpleExplanation: 'Pregnancy, periods, maternity, PCOS care',
    emoji: '🌸',
    imageAsset: 'assets/images/disease_maternity.jpg',
  ),
  SpecialtyDescriptor(
    key: 'ENT Specialist',
    easyName: 'Ear, Nose & Throat',
    formalName: 'ENT Specialist',
    simpleExplanation: 'Ear pain, throat infection, sinus, hearing',
    emoji: '👂',
    imageAsset: 'assets/images/disease_ent.jpg',
  ),
  SpecialtyDescriptor(
    key: 'Eye Specialist',
    easyName: 'Eyes & Vision',
    formalName: 'Eye Specialist',
    simpleExplanation: 'Blurry vision, glasses, cataracts, eye pain',
    emoji: '👁️',
    imageAsset: 'assets/images/disease_eyes.jpg',
  ),
];

/// Resolves a simple, understandable name (e.g. "Skin & Hair", "Kidney & Bladder")
/// for any formal medical specialty string.
String getEasySpecialtyName(String? specialty) {
  if (specialty == null || specialty.isEmpty || specialty.toLowerCase() == 'all') {
    return 'All Doctors';
  }
  final s = normalizeSearchText(specialty);

  // 1. Direct key or formal name match
  for (final desc in kSpecialtyDescriptors) {
    if (desc.key == 'all') continue;
    final k = normalizeSearchText(desc.key);
    final f = normalizeSearchText(desc.formalName);
    if (k == s || f == s) {
      return desc.easyName;
    }
  }

  // 2. High-precision keyword check
  if (s.contains('dermat') || s.contains('skin') || s.contains('hair')) return 'Skin & Hair';
  if (s.contains('urolog') || s.contains('nephro') || s.contains('kidney') || s.contains('bladder') || s.contains('urine')) return 'Kidney & Bladder';
  if (s.contains('cardio') || s.contains('heart') || s.contains('cardiac')) return 'Heart & Chest';
  if (s.contains('ortho') || s.contains('bone') || s.contains('joint')) return 'Bones & Joints';
  if (s.contains('pediat') || s.contains('child') || s.contains('baby')) return 'Children & Kids';
  if (s.contains('neuro') || s.contains('brain') || s.contains('nerve')) return 'Brain & Nerves';
  if (s.contains('dent') || s.contains('tooth') || s.contains('teeth')) return 'Teeth & Dental';
  if (s.contains('psych') || s.contains('mental') || s.contains('mind')) return 'Mind & Mental Health';
  if (s.contains('gynec') || s.contains('women') || s.contains('obgyn')) return 'Women\'s Health';
  if (s.contains('ent') || s.contains('ear') || s.contains('nose') || s.contains('throat')) return 'Ear, Nose & Throat';
  if (s.contains('eye') || s.contains('ophthal') || s.contains('vision')) return 'Eyes & Vision';
  if (s.contains('general') || s.contains('physician') || s.contains('fever') || s.contains('gp')) return 'General & Fever';
  if (s.contains('gastro') || s.contains('stomach') || s.contains('digest')) return 'Stomach & Digestion';

  return specialty;
}

/// Resolves a patient-friendly combined label: "Skin & Hair (Dermatologist)", "Kidney & Bladder (Urologist)"
String getEasySpecialtyLabel(String? specialty) {
  if (specialty == null || specialty.isEmpty || specialty.toLowerCase() == 'all') {
    return 'All Specialties (All Doctors)';
  }
  final easy = getEasySpecialtyName(specialty);
  if (easy.toLowerCase() == specialty.toLowerCase()) return specialty;
  return '$easy ($specialty)';
}

/// Resolves an uppercase badge string: "SKIN & HAIR • DERMATOLOGIST"
String getEasySpecialtyBadge(String? specialty) {
  if (specialty == null || specialty.isEmpty || specialty.toLowerCase() == 'all') {
    return 'ALL SPECIALISTS';
  }
  final easy = getEasySpecialtyName(specialty);
  return '${easy.toUpperCase()} • ${specialty.toUpperCase()}';
}

/// Primary hybrid entry point combining Two-Tower dense embedding matching,
/// candidate generation, and multi-objective heavy ranking.
List<DoctorModel> filterAndRankDoctors({
  required List<DoctorModel> doctors,
  required String query,
  String specialty = 'all',
  bool showEmergencyOnly = false,
  bool showNearbyOnly = false,
  String? userCity,
  double? userLat,
  double? userLng,
  bool isUrgent = false,
  double maxBudget = 5000.0,
  HealthcareRankingWeights weights = const HealthcareRankingWeights(),
}) {
  final trimmedQuery = query.trim();
  final patientTower = PatientTowerVector(
    rawQuery: trimmedQuery,
    userCity: userCity ?? '',
    userLat: userLat,
    userLng: userLng,
    isUrgent: isUrgent || showEmergencyOnly,
    maxBudget: maxBudget,
  );

  final scoredCandidates = <({DoctorModel doctor, double score})>[];

  for (final doc in doctors) {
    // 1. Hard Filter: Specialty (if selected from category chip)
    if (specialty != 'all' && specialty.isNotEmpty) {
      if (!matchesSpecialtyQuery(doc.specialty, specialty)) {
        continue;
      }
    }

    // 2. Hard Filter: Emergency Duty
    if (showEmergencyOnly && !doc.isAvailableEmergency) {
      continue;
    }

    // 3. Hard Filter: Nearby Proximity (strictly within 2.0 km / 2000 meters)
    if (showNearbyOnly) {
      final docDist = doc.distance;
      if (docDist != null) {
        if (docDist > 2.0) {
          continue; // Strictly filter out doctors beyond 2.0 km (2000m)
        }
      } else if (userCity != null && userCity.isNotEmpty) {
        // Fallback if distance is uncomputed: match user city
        final docCity = normalizeSearchText(doc.city);
        final uCity = normalizeSearchText(userCity);
        if (docCity != uCity && !docCity.contains(uCity) && !uCity.contains(docCity)) {
          continue;
        }
      }
    }

    // 4. Candidate Retrieval Pass
    final doctorTower = DoctorTowerVector(doc);
    bool isCandidate = true;

    if (trimmedQuery.isNotEmpty) {
      final lexicalMatch = doctorMatchesSearch(doc, trimmedQuery);
      final denseSim = patientTower.semanticVector.dot(doctorTower.semanticVector);
      isCandidate = lexicalMatch.match || denseSim > 0.15;
    }

    if (!isCandidate) continue;

    // 5. Two-Tower Multi-Objective Heavy Ranking
    final finalScore = computeTwoTowerScore(
      patient: patientTower,
      doctorTower: doctorTower,
      weights: weights,
    );

    scoredCandidates.add((doctor: doc, score: finalScore));
  }

  // 6. Sort Candidates:
  // When showNearbyOnly is active, proximity takes precedence (closest distance first <= 2.0km),
  // with MTML heavy ranking score as the secondary tie-breaker.
  if (showNearbyOnly) {
    scoredCandidates.sort((a, b) {
      final distA = a.doctor.distance ?? 999.0;
      final distB = b.doctor.distance ?? 999.0;
      final cmp = distA.compareTo(distB);
      if (cmp != 0) return cmp;
      return b.score.compareTo(a.score);
    });
  } else {
    scoredCandidates.sort((a, b) => b.score.compareTo(a.score));
  }

  return scoredCandidates.map((e) => e.doctor).toList();
}
