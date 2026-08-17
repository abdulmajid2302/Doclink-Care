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
  'lakin', 'magar', 'agar', 'jab', 'tab', 'kuch', 'koi', 'sab', 'sub', 'bohat', 'boht', 'zyada',
  'means', 'mean', 'clarify', 'actually', 'correct', 'wrong', 'sorry', 'thanks', 'thank'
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
  corticosteriod: 'corticosteroid', corticosteriod: 'corticosteroid',
  // Cardiology
  angina: 'angina', angena: 'angina', angin: 'angina',
  palpitaton: 'palpitations', palpitation: 'palpitations',
  // More GI
  hernia: 'hernia', harnia: 'hernia', harniya: 'hernia',
  fissure: 'anal fissure', fistula: 'fistula', fistula: 'fistula',
  // Dermatology
  eczema: 'eczema', excema: 'eczema', psorisis: 'psoriasis', psoraisis: 'psoriasis',
  scabies: 'scabies', scabeis: 'scabies',
  // ENT
  tonsilitis: 'tonsillitis', tonsillitis: 'tonsillitis', sinusitis: 'sinusitis',
  otitis: 'otitis media', earache: 'otitis media',
  // Ophthalmology
  cataract: 'cataract', catract: 'cataract', glaucoma: 'glaucoma', glucoma: 'glaucoma',
  // Pediatrics / neonatal
  jaundice: 'jaundice', jaundies: 'jaundice', jondis: 'jaundice',
  // Oncology
  tumour: 'tumor', tumar: 'tumor', tumur: 'tumor', malignency: 'malignancy',
  // Renal
  dialysis: 'dialysis', dyalisis: 'dialysis', dialisis: 'dialysis',
  // Misc common clinic typos
  alergy: 'allergy', alergic: 'allergy', alergies: 'allergy',
  asthamatic: 'asthma', diabetic: 'diabetes', hypertensive: 'hypertension',
  pregnency: 'pregnancy', miscarrage: 'miscarriage', aborton: 'abortion',
  fracture: 'fracture', frature: 'fracture', fractur: 'fracture',
  seizure: 'seizure', siezure: 'seizure', siezures: 'seizures',
  stroke: 'stroke', strock: 'stroke', brainstroke: 'stroke',
  covid: 'covid 19', corona: 'covid 19', coronavirus: 'covid 19',
  dengue: 'dengue fever', denge: 'dengue fever', dngue: 'dengue fever',
  typhoid: 'typhoid fever', tyfoid: 'typhoid fever', typhide: 'typhoid fever',
  malaria: 'malaria', maleria: 'malaria', malarial: 'malaria'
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
  tb: 'tuberculosis', khasi: 'tuberculosis cough',
  // Sindhi (Roman) — common in Sindh clinic talk
  khan: 'fever', khanu: 'fever', dard: 'pain', dardu: 'pain',
  wajib: 'treatment', ilaajk: 'treatment', shuger: 'diabetes',
  gurdo: 'kidney', gurdaan: 'kidney', paitjo: 'abdomen',
  bwasir: 'hemorrhoids', bavasir: 'hemorrhoids', maso: 'hemorrhoids',
  dam: 'asthma', damo: 'asthma', khansi: 'cough', zukam: 'common cold',
  hamaljo: 'pregnancy', hamalni: 'pregnancy', dawa: 'medicine',
  // Specialty words doctors use
  cardiology: 'cardiology', cardiologist: 'cardiology',
  nephrology: 'nephrology', nephrologist: 'nephrology',
  urology: 'urology', urologist: 'urology',
  gastroenterology: 'gastroenterology', gastro: 'gastroenterology',
  pulmonology: 'pulmonology', pulmonologist: 'pulmonology',
  dermatology: 'dermatology', dermatologist: 'dermatology',
  neurology: 'neurology', neurologist: 'neurology',
  orthopedics: 'orthopedics', orthopedic: 'orthopedics', ortho: 'orthopedics',
  gynecology: 'gynecology', gynaecology: 'gynecology', obgyn: 'obstetrics gynecology',
  psychiatry: 'psychiatry', psychiatrist: 'psychiatry',
  endocrinology: 'endocrinology', ent: 'otolaryngology',
  ophthalmology: 'ophthalmology', ophthalmologist: 'ophthalmology',
  pediatrics: 'pediatrics', paediatrics: 'pediatrics',
  oncology: 'oncology', oncologist: 'oncology',
  radiology: 'radiology', pathology: 'pathology',
  anesthesiology: 'anesthesiology', anaesthesia: 'anesthesia',
  generalphysician: 'general medicine', gp: 'general medicine'
};

/** Text-level phrase replacements (applied before token split) */
export const PHRASE_TEXT_REPLACEMENTS = [
  [/\bopen\s+(?:sirgernry|sirgery|surger|surjery|surgury|surgery)\b/gi, 'open surgery'],
  [/\b(?:piels|piel|pyles|pilse|bawaseer|baawaseer|masay|maasay|bwasir|bavasir|maso)\b/gi, 'hemorrhoids'],
  [/\b(?:hemorroids|hemmorhoids|hemoroids|hemeroids)\b/gi, 'hemorrhoids'],
  [/\b(?:kidney|gurda|gurday)\s+(?:pathri|patheri|stone|stones)\b/gi, 'kidney stone'],
  [/\b(?:high|tez)\s+bp\b/gi, 'hypertension'],
  [/\b(?:shugar|sugar)\s+(?:ka|ki)?\s*(?:ilaj|ilaaj|treatment)?\b/gi, 'diabetes treatment'],
  [/\b(?:heart|dil)\s+(?:attack|atack)\b/gi, 'myocardial infarction'],
  [/\b(?:blood|khoon)\s+(?:pressure|presher)\b/gi, 'blood pressure'],
  [/\bc\s*section\b/gi, 'caesarean section'],
  [/\b(?:urs|u\.r\.s\.?)\s+(?:surgery|procedure)?\b/gi, 'ureteroscopy'],
  [/\bkidney\s+urs\b/gi, 'kidney ureteroscopy'],
  [/\b(?:typhoid|tyfoid|typhide)\s+(?:fever|ka|ki|ilaj)?\b/gi, 'typhoid fever'],
  [/\b(?:dengue|denge|dngue)\s+(?:fever|ka|ki|ilaj)?\b/gi, 'dengue fever'],
  [/\b(?:malaria|maleria)\s+(?:fever|ka|ki|ilaj|treatment)?\b/gi, 'malaria treatment'],
  [/\b(?:hepatitis|hepetitis)\s+([abce])\b/gi, 'hepatitis $1'],
  [/\b(?:caesarean|c\s*section|c\s*sec)\b/gi, 'caesarean section'],
  [/\b(?:dil|heart)\s+(?:ka|ki)?\s*(?:dard|attack|problem)\b/gi, 'heart disease'],
  [/\b(?:sugar|shugar|diabetes)\s+(?:control|management|ilaj|treatment)\b/gi, 'diabetes management'],
  [/\b(?:bp|blood\s+pressure)\s+(?:control|management|high|low)\b/gi, 'blood pressure management'],
  [/\b(?:appendix|appendicitis)\s+(?:pain|surgery|operation)?\b/gi, 'acute appendicitis'],
  [/\b(?:gurda|kidney)\s+(?:pathri|stone|failure|dard)\b/gi, 'kidney disease'],
  [/\b(?:bukhar|fever|khan)\s+(?:ka|ki)?\s*(?:ilaj|treatment|reason)\b/gi, 'fever management'],
  [/\b(?:qabz|constipation)\s+(?:ka|ki)?\s*(?:ilaj|treatment)\b/gi, 'constipation treatment'],
  [/\b(?:dast|diarrhea|diarrhoea)\s+(?:ka|ki)?\s*(?:ilaj|treatment)\b/gi, 'diarrhea treatment']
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
  'hepatitis c', 'hiv aids', 'covid 19', 'tuberculosis treatment',
  'anal fissure', 'anal fistula', 'inguinal hernia', 'umbilical hernia',
  'acute cholecystitis', 'gallstone disease', 'fatty liver disease',
  'cirrhosis liver', 'portal hypertension', 'variceal bleeding',
  'acute otitis media', 'chronic sinusitis', 'acute tonsillitis',
  'cataract surgery', 'glaucoma treatment', 'diabetic retinopathy',
  'acute gout', 'rheumatoid arthritis', 'osteoarthritis knee',
  'spinal cord injury', 'traumatic brain injury', 'subdural hematoma',
  'acute pyelonephritis', 'benign prostatic hyperplasia', 'renal colic',
  'ectopic pregnancy', 'preeclampsia', 'eclampsia', 'gestational diabetes',
  'neonatal sepsis', 'bronchiolitis infant', 'febrile seizure',
  'anaphylaxis management', 'anaphylactic shock', 'status asthmaticus',
  'acute myocardial infarction', 'unstable angina', 'cardiac arrest',
  'deep vein thrombosis', 'pulmonary embolism', 'acute stroke',
  'septic shock', 'diabetic foot ulcer', 'pressure injury',
  'skin abscess', 'necrotizing fasciitis', 'cellulitis treatment',
  'peptic ulcer bleeding', 'upper gi bleed', 'lower gi bleed',
  'acute liver failure', 'hepatic encephalopathy', 'acute pancreatitis',
  'inflammatory bowel disease', 'crohn disease', 'ulcerative colitis',
  'iron deficiency anemia', 'sickle cell disease', 'thalassemia major',
  'hypothyroidism treatment', 'hyperthyroidism treatment', 'diabetic ketoacidosis',
  'hyponatremia management', 'hyperkalemia emergency', 'diabetic hyperosmolar state'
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
  hbv: 'hepatitis b', hcv: 'hepatitis c',
  mri: 'magnetic resonance imaging', ct: 'computed tomography',
  ecg: 'electrocardiogram', echo: 'echocardiography',
  iv: 'intravenous', im: 'intramuscular', sc: 'subcutaneous',
  po: 'oral medication', prn: 'as needed', bd: 'twice daily',
  tds: 'three times daily', qds: 'four times daily', od: 'once daily',
  stat: 'immediate', ivf: 'intravenous fluids', npo: 'nil per oral',
  cbc: 'complete blood count', lft: 'liver function test', rft: 'renal function test',
  abg: 'arterial blood gas', cxr: 'chest xray', usg: 'ultrasound'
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

/** Levenshtein distance for fuzzy typo matching (doctor chat typos). */
const levenshtein = (a, b) => {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
};

const FUZZY_LOOKUP_KEYS = [
  ...Object.keys(MEDICAL_TYPO_MAP),
  ...Object.keys(ROMAN_URDU_MEDICAL),
  ...Object.keys(MEDICAL_ABBREVS),
  ...Object.keys(MEDICAL_SYNONYMS)
];

/**
 * Resolve one token: exact typo map → Roman Urdu/Sindhi → abbreviation → fuzzy match.
 */
export const resolveMedicalToken = (word) => {
  const w = String(word || '').toLowerCase().trim();
  if (!w || w.length < 3) return null;
  if (MEDICAL_TYPO_MAP[w]) return MEDICAL_TYPO_MAP[w];
  if (ROMAN_URDU_MEDICAL[w]) return ROMAN_URDU_MEDICAL[w];
  if (MEDICAL_ABBREVS[w]) return MEDICAL_ABBREVS[w];
  if (MEDICAL_SYNONYMS[w]) return w;

  if (w.length >= 4 && w.length <= 14) {
    let bestKey = null;
    let bestDist = w.length <= 6 ? 2 : 3;
    for (const key of FUZZY_LOOKUP_KEYS) {
      if (Math.abs(key.length - w.length) > bestDist) continue;
      const dist = levenshtein(w, key);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }
    if (bestKey) {
      return MEDICAL_TYPO_MAP[bestKey] || ROMAN_URDU_MEDICAL[bestKey] || MEDICAL_ABBREVS[bestKey] || bestKey;
    }
  }
  return null;
};

/** Pick the best clean string for PubMed/Tavily (avoid junk AND synonyms noise). */
export const buildCoreSearchQuery = (keywords, coreKeywords) => {
  const pool = (coreKeywords.length ? coreKeywords : keywords).filter(Boolean);
  const phrase = pool.find((k) => k.includes(' ') && k.length >= 8);
  if (phrase) return phrase;

  const whoHit = pool.find((k) => WHO_TOPIC_PRIORITY.includes(k.split(/\s+/)[0]));
  if (whoHit) return whoHit.split(/\s+/)[0];

  const meaningful = pool.filter(
    (k) => !k.includes(' ')
      && k.length >= 4
      && !WHO_GENERIC_TERMS.has(k)
      && !QUERY_STOP_WORDS.has(k)
  );
  if (meaningful.length) return meaningful.slice(0, 3).join(' ');

  return pool.slice(0, 3).join(' ') || '';
};
