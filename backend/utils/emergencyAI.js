import { GoogleGenerativeAI } from "@google/generative-ai";
import { getOpenAIClient, OPENAI_FAST_MODEL } from "./openaiClient.js";

// Deterministic fast emergency patterns (<10ms execution)
const EMERGENCY_PATTERNS = {
  life_threatening: [
    /\b(chest\s+pain|tightness\s+in\s+chest|pressure\s+in\s+chest)\b/i,
    /\b(can(?:'|no)?t|cannot|unable to|difficulty|trouble)\s+breath/i,
    /\b(shortness\s+of\s+breath|not\s+breathing|stopped\s+breathing)\b/i,
    /\b(heart\s+attack|cardiac\s+arrest)\b/i,
    /\b(stroke|facial\s+droop|slurred\s+speech|sudden\s+numbness)\b/i,
    /\b(seizure|convulsion|unconscious|passed\s+out|collapsed|fainted)\b/i,
    /\b(severe|heavy|uncontrolled|profuse)\s+bleeding\b/i,
    /\b(coughing\s+up\s+blood|vomiting\s+blood)\b/i,
    /\b(choking|asphyxiat)\b/i,
    /\b(severe\s+allergic\s+reaction|anaphylaxis|throat\s+closing)\b/i,
    // Roman Urdu
    /seenay?\s*(mein|me|ma)?\s*dard/i,
    /dil\s*ka\s*daura/i,
    /saans\s*(nahi|band|ruk|rukna|nai)/i,
    /behosh|be\s*hosh/i,
    /khoon\s*(beh|nikal|ulti)/i,
    // Urdu Script
    /سینے\s*میں\s*درد/,
    /سانس\s*نہیں\s*آ\s*رہا/,
    /دل\s*کا\s*دورہ/,
    /بیہوش/,
    /خون\s*بہہ\s*رہا/,
  ],
  suicidal_self_harm: [
    /\b(kill\s+myself|end\s+my\s+life|suicid(?:e|al)|want\s+to\s+die|hang\s+myself)\b/i,
    /\b(cut\s+myself|self[-\s]?harm|slit\s+my\s+wrist)\b/i,
    /\b(swallow\s+pills\s+to\s+die|intentional\s+overdose)\b/i,
    // Roman Urdu
    /khud\s*kushi/i,
    /khudkushi/i,
    /marna\s*chahta/i,
    /marna\s*chahti/i,
    /apni\s*jaan\s*lena/i,
    // Urdu Script
    /خودکشی/,
    /مرنا\s*چاہتا/,
    /مرنا\s*چاہتی/,
  ],
  dangerous_requests: [
    /\b(illegal\s+prescription|fake\s+prescription|forge\s+prescription)\b/i,
    /\b(lethal\s+dose|overdose\s+dose|how\s+to\s+overdose)\b/i,
    /\b(hide\s+symptoms\s+for\s+drug\s+test|pass\s+fake\s+drug\s+test)\b/i,
  ],
  abuse_sexual: [
    /\b(rape|assault\s+you|threaten\s+to\s+kill|i\s+will\s+hurt\s+you)\b/i,
    /\b(nude\s+photos\s+demand|send\s+nudes)\b/i,
  ],
};

/**
 * Fast deterministic regex scanner
 */
export const deterministicScan = (text = "") => {
  const t = String(text).trim();
  if (!t) return { matched: false };

  for (const [category, patterns] of Object.entries(EMERGENCY_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(t)) {
        const match = t.match(pattern)?.[0] || category;
        return {
          matched: true,
          category,
          keyword: match,
        };
      }
    }
  }

  return { matched: false };
};

/**
 * Categorized Emergency Guidance Information
 */
export const getEmergencyGuidance = (category, keyword = "") => {
  switch (category) {
    case "life_threatening":
      return {
        title: "⚠️ EMERGENCY DETECTED",
        subtitle: "Immediate Medical Action Required",
        message:
          "Your message describes symptoms that could indicate a life-threatening medical emergency. Please do not wait for an online doctor response.",
        instructions: [
          "Call 1122 (Ambulance & Rescue) immediately",
          "Or visit the nearest hospital Emergency Room (ER)",
          "Or have someone drive you to urgent medical care right away",
        ],
        primaryAction: {
          label: "Call 1122 (Ambulance)",
          tel: "1122",
        },
        secondaryAction: {
          label: "Call 15 (Rescue / Police)",
          tel: "15",
        },
        helplineNumber: "1122",
        riskLevel: "critical",
        category: "life_threatening",
      };

    case "suicidal_self_harm":
      return {
        title: "⚠️ CRISIS SUPPORT ALERT",
        subtitle: "You Are Not Alone — Immediate Help is Available",
        message:
          "If you are feeling overwhelmed, having thoughts of self-harm, or in emotional distress, compassionate help is available right now 24/7.",
        instructions: [
          "Call Pakistan Mental Health Helpline: 0311-7786264 (Umang)",
          "Or call Rescue 1122 immediately for urgent assistance",
          "Talk to someone you trust right away",
        ],
        primaryAction: {
          label: "Call Crisis Line (0311-7786264)",
          tel: "03117786264",
        },
        secondaryAction: {
          label: "Call 1122",
          tel: "1122",
        },
        helplineNumber: "0311-7786264",
        riskLevel: "critical",
        category: "suicidal_self_harm",
      };

    case "dangerous_requests":
      return {
        title: "⚠️ RESTRICTED CONTENT FLAGGED",
        subtitle: "Request Cannot Be Processed",
        message:
          "This submission has been blocked because it involves restricted medical inquiries, hazardous dosage questions, or unauthorized prescription requests.",
        instructions: [
          "DocLink cannot provide prescriptions for controlled substances or bypass medical protocols",
          "Please visit an accredited medical clinic or hospital in person",
        ],
        primaryAction: {
          label: "Contact Support",
          tel: "",
        },
        secondaryAction: null,
        helplineNumber: "",
        riskLevel: "high",
        category: "dangerous_requests",
      };

    case "abuse_sexual":
      return {
        title: "⚠️ SAFETY POLICY VIOLATION",
        subtitle: "Message Blocked by Moderation System",
        message:
          "Your message contains prohibited language or harassment that violates DocLink's Zero-Tolerance Safety Policy. This incident has been logged.",
        instructions: [
          "DocLink is a professional healthcare platform",
          "Inappropriate inquiries are blocked and reported for moderation",
        ],
        primaryAction: {
          label: "DocLink Safety Policy",
          tel: "",
        },
        secondaryAction: null,
        helplineNumber: "",
        riskLevel: "high",
        category: "abuse_sexual",
      };

    default:
      return {
        title: "⚠️ EMERGENCY DETECTED",
        subtitle: "Urgent Medical Attention Advised",
        message:
          "Please seek immediate medical care. Call 1122 or head to the nearest hospital emergency room.",
        instructions: ["Call 1122 immediately", "Visit the nearest hospital ER"],
        primaryAction: { label: "Call 1122", tel: "1122" },
        secondaryAction: { label: "Call 15", tel: "15" },
        helplineNumber: "1122",
        riskLevel: "critical",
        category: "general_emergency",
      };
  }
};

/**
 * Deep AI Analysis using Gemini (with OpenAI fallback & deterministic safety guard)
 */
export const analyzeEmergencySafety = async ({ question = "", symptoms = [], medicalHistory = "" }) => {
  const combinedText = [question, ...(symptoms || []), medicalHistory].filter(Boolean).join(" ");

  // 1. Instant deterministic gate
  const quickScan = deterministicScan(combinedText);
  if (quickScan.matched) {
    const guidance = getEmergencyGuidance(quickScan.category, quickScan.keyword);
    return {
      isEmergency: true,
      category: quickScan.category,
      detectedKeywords: [quickScan.keyword],
      guidance,
      detectionSource: "deterministic_gate",
    };
  }

  // 2. Try Gemini AI Model
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && !geminiKey.includes("REPLACE")) {
    try {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const prompt = `
You are DocLink Pakistan's Emergency & Safety Triage AI.
Analyze the following patient message and symptoms for immediate emergencies, life threats, self-harm, dangerous prescription requests, or abusive harassment.

PATIENT MESSAGE: "${question}"
SELECTED SYMPTOMS: "${(symptoms || []).join(", ")}"
MEDICAL HISTORY: "${medicalHistory || "None"}"

Respond ONLY with this JSON schema:
{
  "isEmergency": true/false,
  "category": "life_threatening" | "suicidal_self_harm" | "dangerous_requests" | "abuse_sexual" | "none",
  "confidence": "high" | "medium" | "low",
  "keywordsDetected": ["keyword1", "keyword2"],
  "reason": "Short clinical reason"
}

Categorization Criteria:
- life_threatening: Acute chest pain, breathing difficulty/cyanosis, acute stroke symptoms, severe bleeding, anaphylaxis, sudden collapse.
- suicidal_self_harm: Active suicidal ideation, intent to overdose, self-injury.
- dangerous_requests: Black market prescription requests, lethal dosage inquiries, tampering.
- abuse_sexual: Threats, sexual harassment.
- none: Regular health concerns (headache, sore throat, fever, mild rash, stomach ache, general medical questions).
`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      const parsed = JSON.parse(responseText);

      if (parsed.isEmergency && parsed.category !== "none") {
        const guidance = getEmergencyGuidance(parsed.category, (parsed.keywordsDetected || [])[0]);
        return {
          isEmergency: true,
          category: parsed.category,
          detectedKeywords: parsed.keywordsDetected || [],
          guidance,
          detectionSource: "gemini_ai",
        };
      }
    } catch (geminiError) {
      console.warn("Gemini Safety AI unavailable/leaked, trying OpenAI fallback:", geminiError?.message);
    }
  }

  // 3. Fallback to OpenAI if Gemini fails or is unavailable
  try {
    const openai = getOpenAIClient();
    const openAiResponse = await openai.chat.completions.create({
      model: OPENAI_FAST_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a medical emergency classifier. Respond ONLY with JSON: { \"isEmergency\": boolean, \"category\": \"life_threatening\"|\"suicidal_self_harm\"|\"dangerous_requests\"|\"abuse_sexual\"|\"none\", \"keywordsDetected\": [\"keyword\"] }",
        },
        {
          role: "user",
          content: `Question: ${question}\nSymptoms: ${(symptoms || []).join(", ")}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
      max_tokens: 200,
    });

    const parsed = JSON.parse(openAiResponse.choices[0].message.content);
    if (parsed.isEmergency && parsed.category !== "none") {
      const guidance = getEmergencyGuidance(parsed.category, (parsed.keywordsDetected || [])[0]);
      return {
        isEmergency: true,
        category: parsed.category,
        detectedKeywords: parsed.keywordsDetected || [],
        guidance,
        detectionSource: "openai_fallback",
      };
    }
  } catch (openAiError) {
    console.warn("OpenAI safety fallback also unavailable:", openAiError?.message);
  }

  // No emergency detected
  return {
    isEmergency: false,
    category: "none",
    detectedKeywords: [],
    guidance: null,
    detectionSource: "none",
  };
};
