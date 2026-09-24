/**
 * Deterministic emergency triage for patient chat messages.
 *
 * Scans a message for critical health keywords and rates urgency.
 * No external AI or network calls — fast, predictable, and safe.
 */

const CRITICAL_TERMS = [
  "unconscious", "unresponsive", "not breathing", "can't breathe", "cannot breathe",
  "severe bleeding", "bleeding heavily", "profuse bleeding", "heart attack",
  "chest pain", "crushing chest", "stroke", "seizure", "convuls",
  "overdose", "poison", "suicide", "self-harm", "knife", "gunshot",
  "911", "ambulance", "parents not waking", "cold and clammy", "blue lips",
  "blue face", "turning blue", "anaphylaxis", "severe allergy", "swollen throat",
  "labored breathing", "gasping", "high fever", "severe headache", "stiff neck",
  "blurred vision", "slurred speech", "paralyzed", "numb on one side",
  "diabetic ketoacidosis", "ketone", "very high sugar", "blood sugar",
  "drowning", "electrocuted", "burn", "electric shock", "accident"
];

const HIGH_TERMS = [
  "severe pain", "worst pain", "extreme pain", "can't walk", "unable to walk",
  "fainting", "dizzy", "vomiting blood", "coughing blood", "blood in stool",
  "black stool", "heavy period", "miscarriage", "labor", "contraction",
  "broken bone", "fracture", "head injury", "hit my head", "fell",
  "dehydrated", "not passing urine", "no urine", "yellow skin", "yellow eyes",
  "swollen", "difficulty swallowing", "choking", "persistent high fever",
  "rash with fever", "not vaccinated", "jerking", "twitching",
  "pregnancy discharge", "sudden weight loss", "lump"
];

const MODERATE_TERMS = [
  "fever", "headache", "pain", "cough", "sneeze", "vomiting", "nausea",
  "diarrhea", "constipation", "rash", "itch", "sore throat", "stomach ache",
  "tired", "weak", "fatigue", "cold", "flu", "runny nose", "ear pain",
  "toothache", "dandruff", "acne", "itching", "sleep", "insomnia",
  "allergy", "gas", "indigestion", "heartburn", "bloating"
];

const URGENT_STOPWORDS = new Set([
  "do not", "don't ", "never", "avoid", "is not ", "isn't ", "was not ",
  "weren't", "did not", "didn't", "why", "should i", "can i", "is it safe"
]);

export const scanForUrgency = (text = "") => {
  const source = String(text || "").toLowerCase().replace(/\s+/g, " ");

  // Negation guard: "should I avoid X when I have chest pain" should not trip critical.
  let flagged = [];
  let isUrgent = false;
  let severity = "low";

  const hasNegation = [...URGENT_STOPWORDS].some((w) => source.includes(w));

  if (!hasNegation) {
    const critical = CRITICAL_TERMS.filter((term) => source.includes(term));
    if (critical.length) {
      isUrgent = true;
      severity = "critical";
      flagged = critical;
    } else {
      const high = HIGH_TERMS.filter((term) => source.includes(term));
      if (high.length) {
        isUrgent = true;
        severity = "high";
        flagged = high;
      } else {
        const moderate = MODERATE_TERMS.filter((term) => source.includes(term));
        if (moderate.length) {
          severity = "moderate";
          flagged = moderate;
        }
      }
    }
  }

  return {
    isUrgent,
    severity,
    flaggedTerms: flagged.slice(0, 8),
    assessment: isUrgent
      ? "This message contains urgent/critical health indicators. It is automatically flagged as URGENT."
      : "No urgent indicators detected."
  };
};

export default scanForUrgency;