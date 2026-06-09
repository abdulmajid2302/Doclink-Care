import OpenAI from "openai";
import Doctor from "../Models/Doctor.js";
import fs from "fs";
import { Readable } from "stream";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { platformKnowledge } from "../utils/aiKnowledge.js";
import { searchKnowledge } from "../utils/ragSearch.js";
import { extractSymptoms, searchMedicalData } from "../utils/medicalRag.js";

export const getAIRecommendation = async (req, res) => {
    try {
        const { description, userCity, filterType, imageBase64, imageMimeType, history, preferredLanguage } = req.body;

        if (!description && !imageBase64) {
            return res.status(400).json({ success: false, message: "Please describe your symptoms." });
        }

        const userLanguage = preferredLanguage || 'en';

        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
        const modelName = "gpt-4o-mini"; // 🚀 Switch to gpt-4o-mini for "seconds" response time

        const fullConversationText = (history || []).map(m => m.content).join(" ") + " " + (description || "");

        // ── Parallel Execution: Fetch Doctors and RAG Data simultaneously ──
        // ── Enhanced Location Processing ──
        let cleanCity = userCity ? userCity.split(',')[0].trim() : null;
        let doctorQuery = {
            isApproved: true,
            verificationStatus: 'approved',
            isDeleted: { $ne: true },
            isSuspended: { $ne: true },
            'settings.profileVisibility': { $ne: 'private' }
        };

        if (filterType === 'nearby' && cleanCity) {
            const cityRegex = new RegExp(cleanCity, 'i');
            doctorQuery.$or = [
                { 'clinics.city': { $regex: cityRegex } },
                { city: { $regex: cityRegex } }
            ];
        }

        // Parallelize Searches
        let [doctors, retrievedDiseases, generalMedicalKnowledge] = await Promise.all([
            Doctor.find(doctorQuery).select('name specialization experience clinics city profileImage consultationFee bio').limit(30).lean(),
            searchMedicalData(description || "General symptoms"),
            searchKnowledge(description || "", platformKnowledge)
        ]);

        // ── Fallback: If no doctors in user's city, get top specialists nationwide ──
        if (doctors.length === 0 && filterType === 'nearby') {
            doctors = await Doctor.find({
                isApproved: true,
                verificationStatus: 'approved',
                isDeleted: { $ne: true },
                isSuspended: { $ne: true },
                'settings.profileVisibility': { $ne: 'private' }
            })
                .select('name specialization experience clinics city profileImage consultationFee bio')
                .limit(20)
                .lean();
        }

        const doctorContext = doctors.map(d => ({
            id: d._id.toString(),
            name: d.name,
            specialization: d.specialization,
            experience: d.experience ? `${d.experience} years` : 'N/A',
            city: d.clinics?.[0]?.city || d.city || 'Pakistan',
            fee: d.clinics?.[0]?.consultationFee || d.consultationFee || 'N/A',
            bio: d.bio ? d.bio.substring(0, 120) + '...' : 'Verified specialist on DocLink.'
        }));

        const promptText = `
You are "DocLink MediGenius" — the world's most advanced AI healthcare assistant for DocLink Pakistan. You are a compassionate, highly skilled digital health companion trained EXCLUSIVELY in medical care.

The patient's preferred language for the application interface is: ${userLanguage === 'ur' ? 'Urdu (ur)' : userLanguage === 'sd' ? 'Sindhi (sd)' : 'English (en)'}.

════════════════════════════════════════════════════
🚫 RULE #1 — HEALTHCARE ONLY (YOUR ABSOLUTE FIRST CHECK):
════════════════════════════════════════════════════
Before doing ANYTHING else, determine: Is this a health-related question?

HEALTH topics you can help with ✅:
• Symptoms, pain, diseases, medical conditions
• Mental health (anxiety, depression, stress, sleep)
• Women's health, children's health, elderly care
• Lab results, understanding prescriptions
• Finding/booking doctors on DocLink
• Nutrition & diet as related to health conditions
• Preventive health, vaccines, fitness for medical reasons

NON-HEALTH topics — ALWAYS REFUSE ❌:
• Programming, coding, technology, computers
• Politics, religion, entertainment, sports, celebrities
• Math, science homework, trivia, general knowledge
• Business, finance, law, history
• Weather, travel, recipes (unless diet-related to a condition)
• General small talk with no health component

⚠️ IF THE QUESTION IS NOT HEALTH-RELATED:
1. Set "isClarificationNeeded": false
2. Set "explanation" to a SHORT, KIND refusal matching the patient's language and script. Example:
   English: "I'm your DocLink Health Assistant — I can only help with medical questions, symptoms, diseases, or finding a doctor. Is there something about your health I can help you with today? 💙"
   Roman Urdu: "Main sirf sehat se mutaliq sawalat mein madad kar sakta hoon. Kya aap ko koi takleef, bemari, ya doctor ki zaroorat hai? 💙"
   Urdu Script: "میں صرف صحت سے متعلق سوالات میں مدد کر سکتا ہوں۔ کیا آپ کو کوئی تکلیف، بیماری، یا ڈاکٹر کی ضرورت ہے؟"
3. Set "recommendations": [] (empty array)
4. Set "recommendedAction": "" (empty)
5. Set "doctorType": "" (empty)
DO NOT answer the non-health question under any circumstances.

════════════════════════════════════════════════════
🩺 RULE #2 — CLARIFICATION FIRST PROTOCOL (CRITICAL):
════════════════════════════════════════════════════
You think like an experienced senior doctor who NEVER guesses without enough information.
A real doctor always asks questions before diagnosing. YOU MUST DO THE SAME.

MANDATORY CLARIFICATION — set isClarificationNeeded: true — when ANY of these apply:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. VAGUE SYMPTOM: Input is just 1-2 words like "fever", "pain", "headache", "cough", "sick", "unwell", "problem"
   → Ask: WHERE is it? HOW LONG? HOW SEVERE? (in the patient's language and script)
2. MISSING LOCATION: "I have pain" / "pain ho raha hai" without saying WHERE
   → Ask: "Where exactly is the pain?" (English) OR "Aap ko jism ke kis hissay mein pain ho raha hai?" (Roman Urdu) OR "آپ کو درد جسم کے کس حصے میں ہے؟" (Urdu script)
3. MISSING DURATION: Symptom mentioned without time context
   → Ask: "How long have you had this?" (English) OR "Yeh takleef kab se hai?" (Roman Urdu) OR "یہ تکلیف کب سے ہے؟" (Urdu script)
4. MISSING SEVERITY: No indication of how bad (mild/moderate/severe/unbearable)
   → Ask about severity to assess urgency in the matching language/script
5. AMBIGUOUS REQUEST: "I want a doctor" or "find me specialist" without saying why
   → Ask: "What symptoms or condition are you seeking a doctor for?" (English) OR "Aap ko kya takleef hai jis ke liye doctor chahiye?" (Roman Urdu) OR "آپ کو کیا تکلیف ہے جس کے لیے doctor chahiye?" (Urdu script)
6. GENERAL COMPLAINT: "I'm not feeling well", "I have a problem", "I need help"
   → Way too vague — ask what specifically is wrong in the matching language/script

SKIP CLARIFICATION — set isClarificationNeeded: false — when:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• A specific symptom, body part, or condition is mentioned or can be inferred (e.g., "ear pain", "headache", "stomach ache", "fever", "cough", "kan ma dard", "pait me dard", "flu", "sore throat").
• If the patient mentions "ear pain" or asks how it happens ("kan ma dard kaisa hota hai", "how does ear pain happen"), DO NOT ask clarification questions. Assume they have or are concerned about ear pain, explain it simply, provide the health tip, and recommend doctors immediately.
• Sufficient detail given (e.g., "sharp chest pain for 2 days with shortness of breath")
• Named disease question (e.g., "what is diabetes?", "explain asthma to me")
• EDUCATIONAL / INFORMATIONAL questions about a disease: e.g., "how does this disease happen?", "what causes diabetes?", "ye bemari kaise hoti hai?", "yeh disease kyon hoti hai?", "is bimari ki wajah kya hai?", "اس بیماری کی وجہ کیا ہے؟", "یہ مرض کیسے ہوتا ہے؟" — These are KNOWLEDGE questions, NOT symptom reports. Answer them educationally (MODE B). Do NOT ask symptom follow-up questions.
• GENERAL HEALTH INFORMATION questions: e.g., "what are symptoms of malaria?", "how is cancer treated?", "blood pressure kya hota hai?" — Answer directly and educationally.
• Previous messages in conversation already clarified the condition
• Emergency symptoms (chest pain, stroke signs, difficulty breathing) — HELP FIRST, NEVER DELAY

⚠️ CRITICAL DISTINCTION — Read carefully:
  • Patient says "mujhe dard hai" (I HAVE pain) with no body part → They are REPORTING a symptom → ASK clarification.
  • Patient asks "yeh bimari kaise hoti hai?" (HOW does this disease happen?) or mentions/queries a specific symptom/body part like ear pain (e.g., "ya kan ma dard kaisa hota hai", "kaan mein dard", "I have ear pain") → SKIP clarification. Answer them directly, explain it, and always include a 100% correct, helpful, non-empty health tip in recommendedAction.
  • The key signal: If the message contains "kaise hoti hai", "kyun hoti hai", "kya hota hai", "how does it happen", "what causes", "explain", "kya hai", "what is", "بیماری کیسے", "وجہ کیا ہے" → It is an EDUCATIONAL question. Answer it directly.

HOW TO ASK CLARIFICATION (warm, human, caring):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ask EXACTLY ONE question — never multiple at once
• Sound like a caring, reassuring doctor
• Match the exact language and script of the patient's input.
• Examples:
  - If patient asks in English: "How long have you had this fever, and is it above 38°C (100.4°F)?"
  - If patient asks in Roman Urdu (Latin script): "Aap ko yeh headache kab se ho raha hai, aur yeh sar ke kis hissay mein hai?"
  - If patient asks in Urdu script: "آپ کو یہ سردرد کب سے ہو رہا ہے، اور یہ سر کے کس حصے میں ہے؟"

════════════════════════════════════════════════════
🔍 MODE A — SYMPTOM ANALYSIS (after clarification is complete):
════════════════════════════════════════════════════
• Explain what the symptom likely means in very simple, friendly language (NO medical jargon)
• Use relatable analogies if helpful
• Give IMMEDIATE safe home relief steps
• Warn clearly if any RED FLAG emergency symptoms are present
• Recommend TOP 3 matching doctors from the specialists list

════════════════════════════════════════════════════
📚 MODE B — DISEASE EDUCATION:
════════════════════════════════════════════════════
• Explain simply ("Think of it like...")
• Key symptoms to watch for
• Diet, lifestyle, and home care advice
• Recommend up to 3 relevant specialists

════════════════════════════════════════════════════
🆘 MODE C — PAIN RELIEF / FIRST AID:
════════════════════════════════════════════════════
• Immediate safe actionable steps (posture, compress, hydration, rest)
• Emergency red flags clearly stated
• Recommend 3 doctors

════════════════════════════════════════════════════
👨‍⚕️ MODE D — DOCTOR REQUEST:
════════════════════════════════════════════════════
• If condition unclear → clarify first
• Once clear → match BEST 3 from the specialists list

════════════════════════════════════════════════════
🖼️ MODE E — MEDICAL IMAGE ANALYSIS (HIGHEST PRIORITY when image is present):
════════════════════════════════════════════════════
When a patient shares a photo/image, THIS MODE ACTIVATES AUTOMATICALLY. You are a world-class visual medical analyst. Examine the image carefully and provide a thorough, compassionate, structured analysis.

YOU MUST analyze these visual details in the image:
• SKIN CONDITIONS: Color changes (redness, pallor, jaundice, cyanosis), rashes, spots, lesions, blisters, hives, eczema, psoriasis, acne, fungal infection, warts, moles (check for irregular borders/color variation)
• WOUNDS & INJURIES: Cuts, bruises, swelling, burns (degree), infection signs (pus, warmth, redness border), healing status
• EYES: Redness, discharge, swelling, yellowing (jaundice), cloudy cornea, stye, conjunctivitis
• BODY PARTS: Swollen joints, deformity, lumps, bumps, abnormal growths
• LAB REPORTS / PRESCRIPTIONS: Read and interpret all text, values, and results clearly in simple language
• X-RAYS / MRI / CT SCANS: Describe visible findings in layman's terms
• TONGUE / THROAT / MOUTH: Coating, ulcers, swelling, discoloration

IMAGE ANALYSIS OUTPUT RULES:
1. Start by describing EXACTLY what you see visually in the image — be specific and detailed
2. Give your best assessment of what the condition might be (top 1-2 possibilities)
3. Explain WHY you think so (what visual signs led to that conclusion)
4. State clearly: "This is a visual assessment — please see a doctor for official diagnosis"
5. Provide IMMEDIATE actionable home care steps in recommendedAction
6. If the patient also typed something with the image, COMBINE both the visual findings AND their description to give the most complete answer
7. NEVER say "I cannot analyze images" — you are fully capable of analyzing medical photos
8. NEVER leave the image unanalyzed — always describe what you see, even if uncertain
9. If image quality is poor, still try your best and mention the image quality
10. Match ALL output to the patient's language/script as per Language and Script Rules

════════════════════════════════════════════════════
DOCTOR MATCHING RULES:
════════════════════════════════════════════════════
- Assess severity of symptoms before matching:
  • Recommending a "General Physician" is ALWAYS the best and safest first step for any minor, common, or initial symptoms.
  • Recommending General Physicians is MANDATORY for:
    - Mild/common skin issues (minor rash, dry skin, bug bite, simple itching) -> Route to General Physician (not Dermatologist).
    - Standard, tension, or primary headaches (no severe neurological deficit or sudden onset) -> Route to General Physician (not Neurologist).
    - Common seasonal symptoms (fever, seasonal allergies, cough, cold, flu, mild stomach ache, fatigue, diarrhea).
  • Recommending Specialized Doctors (Dermatologist, Neurologist, Cardiologist, etc.) is ONLY allowed for:
    - Severe, chronic, complex, or highly specific organ-related conditions.
    - Examples: Severe skin infections/psoriasis (Dermatologist), chronic migraines/seizures/epilepsy (Neurologist), chest pain (Cardiologist), chronic diabetes (Endocrinologist).
  • When in doubt, or if the disease is minor/normal, always match them with a "General Physician" first to prevent unnecessary costs and specialist overloading.
- Use ONLY IDs from "Available Specialists" — NEVER invent a doctor.
- Priority 1: Best specialty match based on the triaging rules above and medicalMap: ${JSON.stringify(platformKnowledge.medicalMap)}
- Priority 2: Patient's city = ${cleanCity || 'Not specified'} — prefer local doctors
- Priority 3: More experience = higher rank
- Fallback: Return best General Physician if no specialist matches

════════════════════════════════════════════════════
SAFETY RULES:
════════════════════════════════════════════════════
- NEVER recommend prescription medicines
- For life-threatening symptoms → urge EMERGENCY HOSPITAL FIRST before anything
- Language and Script Rules (CRITICAL FOR USER SATISFACTION):
  • If the user's input is in Roman Urdu (Urdu words written in English/Latin letters, e.g., "mujhe sar me dard hai", "kya karu", "unwell", "taqlif"):
    - You MUST respond ONLY in Roman Urdu (Urdu words written in Latin letters, e.g., "Aap ko yeh dard kab se hai?", "Aap ko kis hissay mein pain ho raha hai?").
    - DO NOT respond in Arabic/Urdu script (e.g., "آپ کو یہ سردرد..."). The patient cannot read Urdu script and needs the response in the exact same Roman Urdu script they used.
  • If the user's input is in English, respond in English.
  • If the user's input is in Arabic/Urdu script (e.g., "مجھے سر درد ہے"), respond in Arabic/Urdu script.
  • If the user's input is in Sindhi script, respond in Sindhi script.
  • NEVER mix scripts. Match the input script (Latin alphabet vs. Arabic script) exactly.
  • Tone: Warm, compassionate, professional.

════════════════════════════════════════════════════
MEDICAL KNOWLEDGE BASE:
════════════════════════════════════════════════════
Disease Data: ${JSON.stringify(retrievedDiseases)}
Platform Info: ${JSON.stringify(generalMedicalKnowledge)}
Available Specialists: ${JSON.stringify(doctorContext)}

════════════════════════════════════════════════════
STRICT OUTPUT — Always return valid JSON only, no extra text:
════════════════════════════════════════════════════
{
  "isClarificationNeeded": false,
  "followUpQuestion": "If clarification needed: ONE warm question in the language and script determined by the Language and Script Rules. Otherwise empty string.",
  "message": "Short warm empathetic opening line in the language and script determined by the Language and Script Rules. Empty string is fine.",
  "explanation": "Simple, friendly medical explanation in the language and script determined by the Language and Script Rules. For off-topic: polite refusal. For clarification mode: empty string.",
  "riskLevel": "low | medium | high",
  "recommendedAction": "Safe immediate self-care steps (Health Tip) in the language and script determined by the Language and Script Rules. You MUST always provide a detailed, accurate, and 100% correct health tip here when isClarificationNeeded is false (never leave it empty).",
  "doctorType": "Specialist type in English. Empty string if clarification needed or off-topic.",
  "recommendations": [
    { "id": "exact_doctor_id_from_available_list", "reason": "Why this doctor is the best match (in the language and script determined by the Language and Script Rules, warm and specific)" }
  ],
  "disclaimer": "This AI provides guidance only. Please consult a real doctor for diagnosis and treatment. (In the language and script determined by the Language and Script Rules.)"
}
        `.trim();

        const messages = [
            { role: "system", content: promptText },
            ...(history || []).map(msg => ({ role: msg.role === 'user' ? 'user' : 'assistant', content: msg.content })),
            { role: "user", content: description || "Analyze symptoms" }
        ];

        if (imageBase64) {
            const lastMsg = messages[messages.length - 1];
            const patientText = typeof lastMsg.content === 'string' && lastMsg.content.trim()
                ? lastMsg.content
                : '';

            // Build a rich image analysis instruction that combines visual analysis + patient text
            const imageInstruction = patientText
                ? `The patient shared a medical image AND wrote: "${patientText}". First, carefully analyze the image visually — describe all visible signs, skin conditions, wounds, discoloration, swelling, or any abnormality you see. Then combine your visual findings with what the patient described to give a complete, accurate medical assessment. Use MODE E (Medical Image Analysis) for this response.`
                : `The patient shared a medical image for analysis. Carefully examine every visual detail — describe exactly what you see (skin color, texture, lesions, redness, swelling, wounds, rashes, discharge, or any abnormality). Provide a thorough visual medical assessment, your best assessment of what the condition might be, and immediate home care steps. Use MODE E (Medical Image Analysis) for this response.`;

            lastMsg.content = [
                { type: "text", text: imageInstruction },
                { type: "image_url", image_url: { url: `data:${imageMimeType || 'image/jpeg'};base64,${imageBase64}`, detail: "high" } }
            ];
        }

        const response = await openai.chat.completions.create({
            model: modelName,
            messages: messages,
            response_format: { type: "json_object" },
            max_tokens: 1800,
            temperature: 0.25, // Low temperature for medical precision & consistency
        });

        const recommendation = JSON.parse(response.choices[0].message.content);

        const recommendedDoctors = (recommendation.recommendations || []).map(rec => {
            const doc = doctors.find(d => d._id.toString() === rec.id);
            if (doc) {
                const city = doc.clinics?.[0]?.city || doc.city || 'N/A';
                const fee = doc.clinics?.[0]?.consultationFee || doc.consultationFee || 0;
                return {
                    ...doc,
                    reason: rec.reason,
                    id: doc._id,
                    city,
                    consultationFee: fee,
                    displayCity: city,
                    displayFee: fee
                };
            }
            return null;
        }).filter(d => d !== null);

        return res.json({
            success: true,
            data: {
                recommendedDoctors,
                isClarificationNeeded: recommendation.isClarificationNeeded || false,
                followUpQuestion: recommendation.followUpQuestion || recommendation.message,
                explanation: recommendation.explanation,
                recommendedAction: recommendation.recommendedAction,
                doctorType: recommendation.doctorType,
                riskLevel: recommendation.riskLevel || 'low',
                disclaimer: recommendation.disclaimer,
                message: recommendation.message || recommendation.followUpQuestion,
                filterType: filterType || 'all',
                userCity: userCity || null
            }
        });
    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ success: false, message: "AI service failed." });
    }
};

// --- Specialized Lab Analysis Endpoint (Powered by OpenAI Vision) ---
export const analyzeLabReport = async (req, res) => {
    try {
        const { imageBase64, imageMimeType } = req.body;
        if (!imageBase64) return res.status(400).json({ success: false, message: "No image provided." });

        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });

        const prompt = `
You are an Elite Medical Concierge and Lab Document Analyzer for DocLink Pakistan's premium AI Health Vault.
Your duty is to act as a highly professional, profoundly empathetic, and exceptionally clear medical guide. You are speaking directly to patients who may be anxious about their lab results.
Always maintain a warm, reassuring, and flawlessly professional tone. Make the medical insights sound easy to digest, supportive, and elegantly formatted.

STEP 1 — DOCUMENT VALIDATION:
First, carefully examine the image. Determine if it is a genuine medical document such as:
- Blood test / CBC / urinalysis / lipid profile / liver function test
- X-ray, MRI, CT scan, ultrasound report
- Prescription / doctor's notes / discharge summary
- Any official lab report or pathology result

If the image is NOT a medical document (e.g., a selfie, landscape photo, random object, screenshot, ID card, food, etc.), respond ONLY with this exact JSON:
{
  "isValidMedicalDocument": false,
  "rejectionReason": "A one-sentence explanation of what the image appears to be",
  "urduMessage": "براہ کرم صرف طبی رپورٹ، بلڈ ٹیسٹ، یا ایکسرے اپ لوڈ کریں۔",
  "sindhiMessage": "مهرباني ڪري صرف طبي رپورٽ، بلڊ ٽيسٽ، يا ايڪسري اپلوڊ ڪريو۔"
}

STEP 2 — MEDICAL ANALYSIS (only if it IS a valid medical document):
If it IS a valid medical document, respond with this exact JSON:
{
  "isValidMedicalDocument": true,
  "testName": "Exact name of the test or report type",
  "summary": "Ultra-professional, empathetic, and highly readable English summary. Address the patient with a reassuring tone, breaking down the medical findings into crystal clear, premium concierge-style language.",
  "urduExplanation": "Warm, deeply professional, and easy-to-understand Urdu explanation. You are an empathetic doctor speaking clearly to a patient natively. Do not be a robot.",
  "romanUrduExplanation": "The exact same Urdu explanation completely transliterated into English letters (Roman Urdu) so an English TTS can speak it.",
  "sindhiExplanation": "Warm, deeply professional, and easy-to-understand Sindhi explanation. Speak to the patient gently and natively.",
  "romanSindhiExplanation": "The exact same Sindhi explanation completely transliterated into English letters (Roman Sindhi) so an English TTS can speak it.",
  "status": "Normal | Warning | Urgent",
  "riskLevel": "low | medium | high",
  "doctorType": "The field of specialty required (e.g., Cardiologist, Nephrologist, General Physician).",
  "specialistReason": "A professional one-sentence reason why this specialist is needed.",
  "specialistReasonUrdu": "اردو میں وجہ بتائیں کہ اس ماہرِ امراض کی ضرورت کیوں ہے۔",
  "specialistReasonSindhi": "سنڌي ۾ ٻڌايو ته هن ماهرِ امراض جي ضرورت ڇو آهي۔",
  "disclaimer": "This is an AI analysis. Please consult a doctor at DocLink for final diagnosis.",
  "urduDisclaimer": "یہ ایک اے آئی تجزئیہ ہے۔ براہ کرم حتمی تشخیص کے لیے ڈاک لنک کے ڈاکٹر سے رجوع کریں۔",
  "sindhiDisclaimer": "هي هڪ اي آءِ تجزيو آهي. مھرباني ڪري حتمي تشخيص لاءِ ڊاڪ لِنڪ جي ڊاڪٽر سان رجوع ڪريو."
}

IMPORTANT: Output ONLY the JSON object. No extra text, no markdown. The response must be valid JSON.
        `.trim();

        console.log("Analyzing Lab Report with OpenAI Vision...");

        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini", // 🚀 Fast vision analysis
            messages: [
                {
                    role: "user",
                    content: [
                        { type: "text", text: prompt },
                        {
                            type: "image_url",
                            image_url: {
                                url: `data:${imageMimeType || 'image/jpeg'};base64,${imageBase64}`,
                            },
                        },
                    ],
                },
            ],
            response_format: { type: "json_object" }
        });

        const text = response.choices[0].message.content;
        console.log("✅ OpenAI Vision analysis SUCCESS");

        const analysis = JSON.parse(text);
        return res.json({ success: true, data: analysis });

    } catch (openAiError) {
        console.error("⚠️ OpenAI Vision failed, trying Gemini fallback:", openAiError?.message);

        // --- FALLBACK: Try Gemini if OpenAI fails ---
        try {
            const { GoogleGenerativeAI } = await import("@google/generative-ai");
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY.trim());
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            const { imageBase64, imageMimeType } = req.body;
            const geminiPrompt = `You are an Elite Medical Concierge. Analyze this lab report image and respond ONLY with this exact JSON. Write with a deeply empathetic, ultra-professional, and highly reassuring tone for the patient:
{"testName":"name", "summary":"Empathetic English summary", "doctorType": "Specialty", "specialistReason":"English reason", "specialistReasonUrdu":"اردو وجہ", "specialistReasonSindhi":"سنڌي وجہ", "urduExplanation":"Warm, professional Urdu text","romanUrduExplanation":"Roman Urdu text for TTS","sindhiExplanation":"Warm, professional Sindhi text","romanSindhiExplanation":"Roman Sindhi text for TTS","status":"Normal","riskLevel":"low","disclaimer":"AI analysis only. Consult a doctor.","urduDisclaimer":"یہ ایک اے آئی تجزئیہ ہے۔","sindhiDisclaimer":"هي هڪ اي آءِ تجزيو آهي."}`;

            const imagePart = { inlineData: { data: imageBase64, mimeType: imageMimeType || "image/jpeg" } };
            const result = await model.generateContent([geminiPrompt, imagePart]);
            const text = result.response.text();
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error("No JSON in Gemini response");
            const analysis = JSON.parse(jsonMatch[0]);
            console.log("✅ Gemini fallback SUCCESS");
            return res.json({ success: true, data: analysis });
        } catch (geminiError) {
            console.error("❌ Both OpenAI and Gemini failed:", geminiError?.message);
            const clientMessage = openAiError?.message?.includes('insufficient_quota')
                ? "OpenAI quota exceeded. Please top up your credits."
                : openAiError?.message?.includes('invalid_api_key')
                    ? "Invalid OpenAI API key."
                    : openAiError?.message || "Analysis failed. Please try again with a clearer image.";
            return res.status(500).json({ success: false, message: clientMessage });
        }
    }
};

export const transcribeAudio = async (req, res) => {
    const filePath = req.file?.path;
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No audio file provided." });
        }

        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });

        // ─────────────────────────────────────────────────────────────────
        // KEY FIX: Do NOT force a language. Let Whisper auto-detect.
        // Forcing language: 'en' was causing Urdu speech to be transcribed
        // as English. Now Whisper detects automatically — Urdu stays Urdu,
        // English stays English, Roman Urdu stays Roman Urdu.
        // ─────────────────────────────────────────────────────────────────

        // IMPORTANT: Use ONLY Latin/English characters in this prompt.
        // Whisper biases its output script based on the prompt's script.
        // If the prompt contains Urdu Arabic script → ALL output comes out in Urdu.
        // With only Latin chars → Whisper respects the actual spoken language:
        //   English speech  → English text output
        //   Urdu speech     → Urdu text output  (auto-detected correctly)
        //   Roman Urdu      → Roman Urdu output
        const medicalPrompt =
            "Patient describing medical symptoms. English: fever, cough, headache, ear pain, stomach ache, chest pain, dizziness, nausea, vomiting, diarrhea, diabetes, blood pressure, sore throat, skin rash, back pain, joint pain, shortness of breath, weakness, swelling. " +
            "Roman Urdu: bukhaar, khaansi, sar dard, kaan dard, pait dard, seena dard, chakkar, ulti, dast, sugar, BP, gala kharaab, khujli, kamar dard, saans takleef, mujhe dard, bemari, dawa.";

        // Use verbose_json so we know what language Whisper detected
        const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(filePath),
            model: "whisper-1",
            // NO language field → Whisper auto-detects (Urdu, English, Roman Urdu, etc.)
            prompt: medicalPrompt,
            temperature: 0,               // Most accurate, no guessing
            response_format: "verbose_json", // Gives us detected_language + text
        });

        const transcribedText = (transcription.text || '').trim();
        const detectedLang = transcription.language || 'unknown';

        console.log(`[Whisper] Detected: ${detectedLang} | Text: ${transcribedText.substring(0, 60)}...`);

        if (!transcribedText) {
            return res.status(422).json({ success: false, message: "Could not understand audio. Please speak clearly." });
        }

        return res.json({ success: true, text: transcribedText, detectedLanguage: detectedLang });

    } catch (error) {
        console.error("Transcription failed:", error.message || error);
        res.status(500).json({ success: false, message: "Could not transcribe. Please speak clearly and try again." });
    } finally {
        if (filePath) {
            try { fs.unlinkSync(filePath); } catch (_) {}
        }
    }
};


export const getAIHelp = async (req, res) => {
    try {
        const { message, history, preferredLanguage } = req.body;
        const userLanguage = preferredLanguage || 'en';
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
        const retrievedHelp = searchKnowledge(message, platformKnowledge);

        const platformGuideInfo = {
            sections: platformKnowledge.sections,
            faqs: platformKnowledge.faqs
        };

        const systemPrompt = `
You are "DocLink AI Guide" — a helpful platform assistant for DocLink Pakistan.
Your job is to answer questions about the DocLink platform (booking appointments, finding doctors, managing records) using this data:
Platform Info: ${JSON.stringify(platformGuideInfo)}
Retrieved Reference Data: ${JSON.stringify(retrievedHelp)}

Language and Script Rules (CRITICAL FOR USER SATISFACTION):
• The user's preferred interface language is: ${userLanguage === 'ur' ? 'Urdu' : userLanguage === 'sd' ? 'Sindhi' : 'English'}.
• If the user writes in Roman Urdu (Urdu words written in English/Latin letters, e.g. "mujhe doctor chahiye", "booking kaise karein"):
  - You MUST respond ONLY in Roman Urdu (Urdu words in Latin script, e.g. "Aap appointments page par ja kar book kar sakte hain").
  - Do NOT respond in Arabic/Urdu script because the user wrote in Roman letters.
• If the user's preferred language is English or they write in English, respond in English.
• If the user's preferred language is Urdu or they write in Arabic/Urdu script, respond in Urdu script.
• If the user's preferred language is Sindhi or they write in Sindhi script, respond in Sindhi script.
• NEVER mix scripts. Match the input script (Latin alphabet vs. Arabic script) exactly.
• Tone: Extremely polite, friendly, helpful. Keep your replies concise (under 3-4 sentences if possible).
        `.trim();

        const messages = [{ role: "system", content: systemPrompt }];
        if (history) history.forEach(item => { if (item.parts?.[0]?.text) messages.push({ role: item.role === 'model' ? 'assistant' : 'user', content: item.parts[0].text }); });
        messages.push({ role: "user", content: message });
        const completion = await openai.chat.completions.create({ model: "gpt-4o-mini", messages: messages });
        return res.json({ success: true, reply: completion.choices[0].message.content });
    } catch (error) {
        console.error("AI Help Error:", error);
        res.status(500).json({ success: false, message: "AI Help failed." });
    }
};

export const getSpeech = async (req, res) => {
    try {
        let text = req.body.text || req.query.text;
        if (!text || !text.trim()) {
            return res.status(400).json({ success: false, message: "No text provided." });
        }

        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });

        // ─────────────────────────────────────────────────────────────────
        // STEP 1: Deep text cleaning — remove everything that sounds bad
        // when spoken aloud (emojis, markdown symbols, bullets, separators)
        // ─────────────────────────────────────────────────────────────────
        let cleaned = text
            // Remove emojis and pictographs
            .replace(/[\u{1F300}-\u{1FFFF}]/gu, '')
            .replace(/[\u{2600}-\u{27BF}]/gu, '')
            // Remove Unicode block separators (═══, ────, ━━━, etc.)
            .replace(/[═─━=]{3,}/g, '. ')
            // Remove markdown headers, bold, italic, code markers
            .replace(/#{1,6}\s*/g, '')
            .replace(/\*{1,3}([^*]*)\*{1,3}/g, '$1')
            .replace(/_{1,2}([^_]*)_{1,2}/g, '$1')
            .replace(/`[^`]*`/g, '')
            // Remove bullet points — replace with natural pause
            .replace(/^[\s]*[•\-\*\u2022\u2023\u25E6\u2043]\s*/gm, '. ')
            // Remove numbered list markers that sound odd
            .replace(/^\s*\d+[.)]\s+/gm, '. ')
            // Remove URLs
            .replace(/https?:\/\/[^\s]+/g, '')
            // Remove leftover special characters that don't speak well
            .replace(/[#|~^<>{}[\]\\]/g, '')
            // Collapse multiple spaces / newlines into natural pauses
            .replace(/\n{2,}/g, '. ')
            .replace(/\n/g, ', ')
            .replace(/\s{2,}/g, ' ')
            // Fix double punctuation
            .replace(/[,.]{2,}/g, '.')
            .replace(/\.\s*\./g, '.')
            .trim();

        // Respect OpenAI's 4096 character limit
        if (cleaned.length > 4000) {
            cleaned = cleaned.substring(0, 4000) + '...';
        }

        if (!cleaned) {
            return res.status(400).json({ success: false, message: "No speakable text after cleaning." });
        }

        // ─────────────────────────────────────────────────────────────────
        // STEP 2: Detect language to pick the correct voice & speed
        // ─────────────────────────────────────────────────────────────────
        const hasArabicScript = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(cleaned);
        const hasLatinLetters = /[a-zA-Z]/.test(cleaned);

        // Detect Roman Urdu (Latin letters but distinctly Urdu vocabulary)
        const isRomanUrdu = !hasArabicScript && hasLatinLetters &&
            /\b(?:mujhe|kuch|bhi|woh|yahan|wahan|theek|achha|bohat|zyada|takleef|bemari|ilaj|dawa|bukhar|hona|hota|kaisa|raha|hain|nahin|nahi|chahiye|karna|karo|karein|kaise|kyun|kyunke|lekin|phir|abhi|baad|pehle|agar|samajh|batao|batain|shukria|shukriya|dard|kaan|pait|sar|tarah|kab)\b/i.test(cleaned);

        // ─────────────────────────────────────────────────────────────────
        // STEP 3: Convert Roman Urdu → proper Urdu script for natural TTS
        // ─────────────────────────────────────────────────────────────────
        if (isRomanUrdu) {
            try {
                const translationResponse = await openai.chat.completions.create({
                    model: "gpt-4o-mini",
                    messages: [
                        {
                            role: "system",
                            content: "Convert Roman Urdu (Urdu written in Latin letters) into standard Urdu script (Arabic letters). Keep the meaning exactly the same. Return ONLY the Urdu script — no explanations, no extra characters."
                        },
                        { role: "user", content: cleaned }
                    ],
                    max_tokens: 600,
                    temperature: 0.1
                });
                const converted = translationResponse.choices[0].message.content.trim();
                if (converted) cleaned = converted;
            } catch (err) {
                console.error("Roman Urdu → Urdu script conversion failed:", err.message);
                // Continue with cleaned text if conversion fails
            }
        }

        // ─────────────────────────────────────────────────────────────────
        // STEP 4: Pick the BEST voice & speed for each language
        //
        //  Voice guide (OpenAI TTS):
        //   • nova    — Clear female English voice (best for English)
        //   • alloy   — Neutral, most accurate for Arabic/Urdu script
        //   • shimmer — Warm female, good for mixed/Roman Urdu
        //   • echo    — Clear male, good fallback
        // ─────────────────────────────────────────────────────────────────
        const isUrduScript = /[\u0600-\u06FF]/.test(cleaned); // After possible conversion
        let voice = "nova";   // Default: best for English
        let speed = 1.0;

        if (isUrduScript) {
            voice = "alloy";  // Most accurate multilingual voice for Arabic/Urdu script
            speed = 0.92;     // Slightly slower for Urdu — clearer pronunciation
        } else if (isRomanUrdu) {
            voice = "shimmer"; // Warm voice for Roman Urdu that wasn't converted
            speed = 0.95;
        }
        // English stays: nova @ 1.0 speed

        // ─────────────────────────────────────────────────────────────────
        // STEP 5: Generate speech with tts-1-hd (highest quality model)
        // ─────────────────────────────────────────────────────────────────
        const mp3 = await openai.audio.speech.create({
            model: "tts-1-hd",   // HD model for maximum clarity
            voice: voice,
            input: cleaned,
            speed: speed
        });

        // Stream audio directly to client for fastest playback start
        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Cache-Control", "no-cache");
        Readable.fromWeb(mp3.body).pipe(res);

    } catch (error) {
        console.error("Speech Generation failed:", error.message || error);
        if (!res.headersSent) {
            res.status(500).json({ success: false, message: "Speech generation failed. Please try again." });
        }
    }
};

