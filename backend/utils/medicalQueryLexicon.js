/**
 * Medical query lexicon for Doctor Learning AI.
 * Typos · Roman Urdu · local terms · abbreviations · phrases · synonyms
 */

export const QUERY_STOP_WORDS = new Set([
  'want', 'know', 'about', 'process', 'will', 'done', 'how', 'tell', 'explain',
  'what', 'when', 'where', 'please', 'pealse', 'pls', 'like', 'this', 'that', 'would', 'could',
  'should', 'into', 'through', 'been', 'being', 'have', 'has', 'had', 'does', 'having',
  'the', 'and', 'for', 'with', 'from', 'your', 'mine', 'they', 'them', 'then',
  'than', 'very', 'just', 'also', 'only', 'some', 'such', 'more', 'most',
  'can', 'may', 'might', 'need', 'help', 'give', 'show', 'describe', 'understand',
  'type', 'make', 'made', 'happen', 'happens', 'happened', 'happening',
  'i', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'is', 'it', 'be', 'are', 'was', 'aer',
  'me', 'my', 'we', 'you', 'do', 'did', 'get', 'got', 'going', 'work', 'works',
  'now', 'its', "it's", 'then', 'there', 'their', 'here', 'why', 'which', 'who',
  'kya', 'hai', 'ho', 'ka', 'ki', 'ke', 'ko', 'se', 'mein', 'main', 'batao', 'bata', 'btao', 'btana',
  'bataiye', 'bataye', 'bataen', 'krna', 'karna', 'krni', 'karni', 'krne', 'karne',
  'hota', 'hoti', 'hote', 'hain', 'han', 'haan', 'nahi', 'nahe', 'konsa', 'konse',
  'wala', 'wali', 'wale', 'sy', 'say', 'sath', 'aur', 'or', 'ya', 'yaa', 'lekin',
  'lakin', 'magar', 'agar', 'jab', 'tab', 'kuch', 'koi', 'sab', 'sub', 'bohat', 'boht', 'zyada'
]);

/** Common misspellings → correct English medical term */
export const MEDICAL_TYPO_MAP = {
  // Surgery / procedures
  surger: 'surgery', sirgernry: 'surgery', sirgery: 'surgery', surjery: 'surgery',
  surgerry: 'surgery', surgury: 'surgery', sergery: 'surgery', sergary: 'surgery',
  opration: 'surgery', operaton: 'surgery', opreation: 'surgery', operaton: 'surgery',
  surgry: 'surgery', sergry: 'surgery', cirugy: 'surgery',
  laproscopic: 'laparoscopic', laproscopy: 'laparoscopy', laproscpy: 'laparoscopy',
  ureterscopy: 'ureteroscopy', ureterscopy: 'ureteroscopy', ureterscpy: 'ureteroscopy',
  colonscopy: 'colonoscopy', endoscoy: 'endoscopy', endoscpy: 'endoscopy',
  anasthesia: 'anesthesia', anasthesia: 'anesthesia', anasthesia: 'anesthesia',
  ceaserean: 'caesarean', cesarean: 'caesarean', csection: 'caesarean section',
  // Diabetes / endocrine
  diabeties: 'diabetes', diabete: 'diabetes', diabets: 'diabetes', diabetis: 'diabetes',
  diabetees: 'diabetes', diabeties: 'diabetes', suger: 'diabetes', shugar: 'diabetes',
  thyriod: 'thyroid', thyrod: 'thyroid', hypothyriod: 'hypothyroidism',
  // Cardiovascular
  hypertention: 'hypertension', hypertenion: 'hypertension', hipertension: 'hypertension',
  hypotention: 'hypotension', arrythmia: 'arrhythmia', arhythmia: 'arrhythmia',
  myocardial: 'myocardial', myocaridal: 'myocardial',
  // Respiratory
  pneumonie: 'pneumonia', pneomonia: 'pneumonia', pnemonia: 'pneumonia',
  asthama: 'asthma', astma: 'asthma', astham: 'asthma',
  tuberclosis: 'tuberculosis', tuberclosis: 'tuberculosis', tuberculos: 'tuberculosis',
  copd: 'copd', bronchitis: 'bronchitis', broncitis: 'bronchitis',
  // GI / surgery conditions
  appendicitus: 'appendicitis', apendicitis: 'appendicitis', appendisitis: 'appendicitis',
  cholecystitis: 'cholecystitis', cholelithiasis: 'cholelithiasis',
  hemorroids: 'hemorrhoids', hemmorhoids: 'hemorrhoids', hemoroids: 'hemorrhoids',
  hemorrhoids: 'hemorrhoids', haemorrhoids: 'hemorrhoids',
  piels: 'hemorrhoids', piel: 'hemorrhoids', piles: 'hemorrhoids', pile: 'hemorrhoids',
  pilse: 'hemorrhoids', pyles: 'hemorrhoids', hemeroids: 'hemorrhoids',
  gastritus: 'gastritis', gastritis: 'gastritis', ulcerr: 'ulcer', ulser: 'ulcer',
  // Kidney / urology
  nephritis: 'nephritis', pyelonephritis: 'pyelonephritis',
  prostatitis: 'prostatitis', prostrate: 'prostate', prostata: 'prostate',
  // Infections
  hepatits: 'hepatitis', hepetitis: 'hepatitis', hepatitus: 'hepatitis',
  meningitus: 'meningitis', sepis: 'sepsis', septicaemia: 'sepsis',
  uti: 'urinary tract infection',
  // Neuro / psych
  migrane: 'migraine', migrene: 'migraine', migrain: 'migraine',
  epilpsy: 'epilepsy', epilipsy: 'epilepsy',
  depresion: 'depression', depresson: 'depression',
  // Ortho / other
  artritis: 'arthritis', athritis: 'arthritis', osteoperosis: 'osteoporosis',
  anemia: 'anemia', aneamia: 'anemia', aneimia: 'anemia',
  lukemia: 'leukemia', lukemia: 'leukemia',
  // General word typos in doctor questions
  pealse: 'please', plz: 'please', plzz: 'please',
  pprcess: 'process', proccess: 'process', procces: 'process', porcess: 'process',
  procedur: 'procedure', procedue: 'procedure', proceduer: 'procedure',
  sympton: 'symptom', symtom: 'symptom', symtoms: 'symptoms', symptons: 'symptoms',
  diease: 'disease', desease: 'disease', diseas: 'disease',
  treatement: 'treatment', tratment: 'treatment', treetment: 'treatment',
  diagnos: 'diagnosis', diagnois: 'diagnosis', dignosis: 'diagnosis',
  medicaton: 'medication', medicaton: 'medication', mediction: 'medication',
  prescrib: 'prescription', presription: 'prescription',
  infecton: 'infection', infecion: 'infection', infecton: 'infection',
  inflamation: 'inflammation', inflammtion: 'inflammation',
  pregnent: 'pregnancy', pregnency: 'pregnancy', pregnanacy: 'pregnancy',
  miscarraige: 'miscarriage', misscarriage: 'miscarriage',
  vaccin: 'vaccine', vacine: 'vaccine', vacination: 'vaccination',
  antibiotc: 'antibiotic', antibiotik: 'antibiotic', antibotic: 'antibiotic',
  analgesic: 'analgesic', anelgesic: 'analgesic',
  corticosteriod: 'corticosteroid', corticosteriod: 'corticosteroid'
};

/** Roman Urdu / Urdu script transliteration → English medical terms */
export const ROMAN_URDU_MEDICAL = {
  // Endocrine / metabolic
  shugar: 'diabetes', sugar: 'diabetes', diabet: 'diabetes', madhumeh: 'diabetes',
  thyriod: 'thyroid', ghettu: 'goiter',
  // Cardiovascular
  bp: 'blood pressure', bloodpresher: 'blood pressure', highbp: 'hypertension',
  dil: 'heart', dila: 'heart', dilka: 'heart', dilki: 'heart',
  dhadkan: 'palpitations', seene: 'chest', seenay: 'chest',
  // Kidney / urology
  gurda: 'kidney', gurday: 'kidney', gurde: 'kidney', gurdon: 'kidney',
  pathri: 'kidney stone', patheri: 'kidney stone', paitri: 'kidney stone',
  peshab: 'urine', peshabki: 'urinary', masana: 'bladder',
  // GI / piles (very common in Pakistan clinic talk)
  bawaseer: 'hemorrhoids', baawaseer: 'hemorrhoids', bawaseer: 'hemorrhoids',
  masay: 'hemorrhoids', maasay: 'hemorrhoids', masse: 'hemorrhoids',
  qabz: 'constipation', dast: 'diarrhea', dastlagna: 'diarrhea',
  ulti: 'vomiting', qay: 'vomiting', qe: 'vomiting',
  pait: 'abdomen', pet: 'abdomen', paitdard: 'abdominal pain', petdard: 'abdominal pain',
  jigar: 'liver', pittay: 'gallbladder', appendix: 'appendicitis',
  // Surgery / treatment
  operation: 'surgery', apretion: 'surgery', opration: 'surgery',
  ilaj: 'treatment', ilaaj: 'treatment', elaj: 'treatment',
  dawai: 'medicine', dawa: 'medicine', dwai: 'medicine', goli: 'medication',
  injection: 'injection', teeka: 'vaccination', tika: 'vaccination',
  // Infections / fever
  bukhar: 'fever', bukhaar: 'fever', taizbukhar: 'high fever',
  zukaam: 'common cold', nazla: 'rhinitis', khansi: 'cough',
  dama: 'asthma', damaa: 'asthma', sans: 'breathing', saans: 'breathing',
  tezabiat: 'hypertension', kamzori: 'weakness', thakawat: 'fatigue',
  // Neuro / psych
  sar: 'head', sardard: 'headache', sir: 'head', sir_dard: 'headache',
  chakkar: 'vertigo', behoshi: 'syncope', anxiety: 'anxiety',
  depression: 'depression', pareshani: 'anxiety',
  // Ortho / skin
  haddi: 'bone', joint: 'joint', joron: 'joints', gout: 'gout',
  kharish: 'itching', daane: 'rash', chhale: 'blisters',
  // OB/GYN
  hamal: 'pregnancy', hamla: 'pregnancy', bachay: 'childbirth',
  mahwari: 'menstruation', periods: 'menstruation',
  // Common local terms
  cancer: 'cancer', sugar: 'diabetes', thyroid: 'thyroid',
  hepatitis: 'hepatitis', jaundice: 'jaundice', ictus: 'stroke',
  malaria: 'malaria', dengue: 'dengue', typhoid: 'typhoid',
  tb: 'tuberculosis', khasi: 'tuberculosis cough'
};

/** Text-level phrase replacements (applied before token split) */
export const PHRASE_TEXT_REPLACEMENTS = [
  [/\bopen\s+(?:sirgernry|sirgery|surger|surjery|surgury|surgery)\b/gi, 'open surgery'],
  [/\b(?:piels|piel|pyles|pilse|bawaseer|baawaseer|masay|maasay)\b/gi, 'hemorrhoids'],
  [/\b(?:kidney|gurda|gurday)\s+(?:pathri|patheri|stone|stones)\b/gi, 'kidney stone'],
  [/\b(?:high|tez)\s+bp\b/gi, 'hypertension'],
  [/\b(?:shugar|sugar)\s+(?:ka|ki)?\s*(?:ilaj|ilaaj|treatment)?\b/gi, 'diabetes treatment'],
  [/\b(?:heart|dil)\s+(?:attack|atack)\b/gi, 'myocardial infarction'],
  [/\b(?:blood|khoon)\s+(?:pressure|presher)\b/gi, 'blood pressure'],
  [/\bc\s*section\b/gi, 'caesarean section'],
  [/\b(?:urs|u\.r\.s\.?)\s+(?:surgery|procedure)?\b/gi, 'ureteroscopy'],
  [/\bkidney\s+urs\b/gi, 'kidney ureteroscopy']
];

export const MEDICAL_PHRASES = [
  'open surgery', 'laparoscopic surgery', 'minimally invasive surgery',
  'heart surgery', 'brain surgery', 'kidney stone', 'kidney stones',
  'blood pressure', 'heart failure', 'heart attack', 'urinary tract infection',
  'chronic kidney disease', 'myocardial infarction', 'diabetes mellitus',
  'caesarean section', 'c section', 'general anesthesia', 'spinal anesthesia',
  'acute appendicitis', 'coronary artery bypass', 'deep vein thrombosis',
  'pulmonary embolism', 'rheumatoid arthritis', 'chronic obstructive pulmonary disease',
  'hemorrhoids', 'kidney ureteroscopy', 'type 2 diabetes', 'type 1 diabetes',
  'iron deficiency anemia', 'acute coronary syndrome', 'atrial fibrillation',
  'diabetic ketoacidosis', 'community acquired pneumonia', 'peptic ulcer disease',
  'inflammatory bowel disease', 'irritable bowel syndrome', 'acute pancreatitis',
  'benign prostatic hyperplasia', 'urinary tract infection', 'acute kidney injury',
  'rheumatic heart disease', 'valvular heart disease', 'congestive heart failure',
  'acute stroke', 'ischemic stroke', 'hemorrhagic stroke', 'status epilepticus',
  'diabetic foot', 'diabetic nephropathy', 'diabetic retinopathy',
  'neonatal jaundice', 'preterm labor', 'postpartum hemorrhage',
  'ectopic pregnancy', 'polycystic ovary syndrome', 'endometriosis',
  'skin infection', 'cellulitis', 'diabetic ulcer', 'pressure ulcer',
  'malaria treatment', 'dengue fever', 'typhoid fever', 'hepatitis b',
  'hepatitis c', 'hiv aids', 'covid 19', 'tuberculosis treatment'
];

export const MEDICAL_ABBREVS = {
  urs: 'ureteroscopy', uti: 'urinary tract infection', copd: 'copd',
  ckd: 'chronic kidney disease', mi: 'myocardial infarction', hf: 'heart failure',
  dm: 'diabetes mellitus', htn: 'hypertension', af: 'atrial fibrillation',
  dvt: 'deep vein thrombosis', pe: 'pulmonary embolism', cabg: 'coronary artery bypass',
  pci: 'percutaneous coronary intervention', tia: 'transient ischemic attack',
  cva: 'stroke', gerd: 'gastroesophageal reflux', ibd: 'inflammatory bowel disease',
  ibs: 'irritable bowel syndrome', bph: 'benign prostatic hyperplasia',
  pcos: 'polycystic ovary syndrome', dka: 'diabetic ketoacidosis',
  cap: 'community acquired pneumonia', ards: 'acute respiratory distress syndrome',
  saa: 'subarachnoid hemorrhage', ich: 'intracerebral hemorrhage',
  esrd: 'end stage renal disease', aki: 'acute kidney injury',
  nsaid: 'nsaid', ssri: 'ssri', tb: 'tuberculosis', hiv: 'hiv',
  hbv: 'hepatitis b', hcv: 'hepatitis c', mri: 'mri', ct: 'ct scan',
  ecg: 'electrocardiogram', echo: 'echocardiography'
};

export const MEDICAL_SYNONYMS = {
  hemorrhoids: ['piles', 'hemorrhoid disease', 'anal hemorrhoids'],
  'open surgery': ['laparotomy', 'open surgical procedure'],
  surgery: ['surgical procedure', 'operative management'],
  ureteroscopy: ['kidney stone endoscopy', 'URS'],
  diabetes: ['diabetes mellitus', 'glycemic control'],
  hypertension: ['high blood pressure', 'antihypertensive'],
  pneumonia: ['lower respiratory infection', 'chest infection'],
  appendicitis: ['acute appendicitis', 'appendectomy'],
  'kidney stone': ['nephrolithiasis', 'urolithiasis'],
  asthma: ['bronchial asthma', 'inhaled corticosteroid'],
  tuberculosis: ['TB', 'mycobacterium tuberculosis'],
  constipation: ['bowel constipation', 'laxative treatment'],
  diarrhea: ['acute diarrhea', 'gastroenteritis'],
  migraine: ['migraine headache', 'triptan therapy'],
  epilepsy: ['seizure disorder', 'antiepileptic drugs'],
  depression: ['major depressive disorder', 'antidepressant'],
  pregnancy: ['antenatal care', 'obstetric management'],
  jaundice: ['hyperbilirubinemia', 'neonatal jaundice'],
  anemia: ['iron deficiency anemia', 'hemoglobin low'],
  stroke: ['cerebrovascular accident', 'acute stroke management'],
  cancer: ['malignancy', 'oncology treatment'],
  fever: ['pyrexia', 'antipyretic'],
  cough: ['acute cough', 'bronchitis'],
  ulcer: ['peptic ulcer', 'gastric ulcer'],
  prostate: ['benign prostatic hyperplasia', 'prostatitis'],
  thyroid: ['hypothyroidism', 'hyperthyroidism'],
  dengue: ['dengue fever', 'dengue hemorrhagic fever'],
  malaria: ['plasmodium infection', 'antimalarial treatment'],
  typhoid: ['salmonella typhi', 'enteric fever'],
  hepatitis: ['viral hepatitis', 'liver inflammation'],
  fracture: ['bone fracture', 'orthopedic fixation'],
  wound: ['wound care', 'wound infection'],
  allergy: ['allergic reaction', 'anaphylaxis'],
  obesity: ['weight management', 'bariatric'],
  dialysis: ['hemodialysis', 'peritoneal dialysis'],
  transplant: ['organ transplant', 'kidney transplant'],
  vaccination: ['immunization', 'vaccine schedule'],
  antibiotic: ['antimicrobial stewardship', 'antibiotic therapy'],
  pain: ['analgesia', 'pain management'],
  infection: ['bacterial infection', 'sepsis'],
  tumor: ['neoplasm', 'mass lesion'],
  biopsy: ['tissue biopsy', 'histopathology']
};

export const WHO_TOPIC_PRIORITY = [
  'kidney', 'diabetes', 'hypertension', 'cancer', 'tuberculosis', 'malaria', 'hepatitis',
  'stroke', 'obesity', 'asthma', 'depression', 'pneumonia', 'hiv', 'influenza', 'covid',
  'dengue', 'typhoid', 'anemia', 'epilepsy', 'migraine', 'diarrhea', 'pregnancy',
  'malaria', 'measles', 'cholera', 'rabies', 'tetanus', 'meningitis', 'ebola'
];

export const WHO_GENERIC_TERMS = new Set([
  'open', 'close', 'happen', 'surgery', 'procedure', 'treatment', 'clinical',
  'management', 'general', 'patient', 'patients', 'doctor', 'doctors', 'hemorrhoids',
  'piles', 'process', 'having', 'medicine', 'medication', 'symptom', 'symptoms',
  'disease', 'disorder', 'condition', 'diagnosis', 'therapy', 'care'
]);

export const NEGATIVE_TITLE_RULES = [
  { need: ['open', 'surgery'], reject: /\bopen bite\b/i },
  { need: ['kidney', 'ureteroscopy'], reject: /\btunicate\b/i },
  { need: ['surgery'], reject: /^(editorial comment|revealing secrets)\.?$/i },
  { need: ['hemorrhoids', 'piles'], reject: /\bdesgarros de piel\b|\bskin.?to.?skin\b|\bmarsi\b|\bpiel\b/i },
  { need: ['hemorrhoids', 'piles'], reject: /\bskin tear\b/i }
];
