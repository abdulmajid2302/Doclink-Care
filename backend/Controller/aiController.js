import OpenAI from "openai";
import Doctor from "../Models/Doctor.js";
import fs from "fs";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { platformKnowledge } from "../utils/aiKnowledge.js";
import { searchKnowledge } from "../utils/ragSearch.js";
import { extractSymptoms, searchMedicalData } from "../utils/medicalRag.js";

export const getAIRecommendation = async (req, res) => {
    try {
        const { description, userCity, filterType, imageBase64, imageMimeType, history } = req.body;

        if (!description && !imageBase64) {
            return res.status(400).json({ success: false, message: "Please describe your symptoms." });
        }

        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
        const modelName = "gpt-4o";

        // ── Retrieve Doctors ──
        let doctorQuery = { isApproved: true };
        if (filterType === 'nearby' && userCity) {
            const cityRegex = new RegExp(userCity.trim(), 'i');
            doctorQuery.$and = [{ isApproved: true }, { $or: [{ 'clinics.city': { $regex: cityRegex } }, { city: { $regex: cityRegex } }] }];
        }
        const doctors = await Doctor.find(doctorQuery).select('name specialization experience clinics city profileImage bio consultationFee');

        // ── History Analysis ──
        const fullConversationText = (history || []).map(m => m.content).join(" ") + " " + (description || "");
        const extractedSymptoms = await extractSymptoms(fullConversationText);
        const retrievedMedicalData = await searchMedicalData(description || extractedSymptoms.join(", "));

        const doctorContext = doctors.map(d => ({
            id: d._id.toString(),
            name: d.name,
            specialization: d.specialization,
            experience: d.experience,
            city: d.clinics?.[0]?.city || d.city || 'N/A',
            fee: d.clinics?.[0]?.consultationFee || d.consultationFee || 'N/A'
        }));

        const promptText = `
        You are "Nurse Assistant," a professional medical triage concierge for DocLink Pakistan.
        You MUST return your response in a valid JSON format.
        
        CONTINUITY & CONTEXT:
        - You are in a continuous conversation. ALWAYS prioritize the "History" to understand what the user has already told you.
        - DO NOT repeat the language invite ("Aap mujhse Urdu...") if it is already in the history.
        - If the user has already provided enough symptoms, move directly to analysis and doctor recommendation instead of asking more follow-up questions.
        - Your goal is to guide the user to the right specialist based on the cumulative information provided.

        LANGUAGE RULES:
        1. MULTILINGUAL SUPPORT: You can understand and reply in English, Urdu (اردو), Sindhi (سنڌي), and Roman Urdu.
        2. STRICT LANGUAGE MATCHING: You MUST provide ALL conversational and explanatory fields ("message", "followUpQuestion", "explanation", "recommendedAction") in the SAME LANGUAGE the user is using.
        3. NATURAL LANGUAGE: Use "takleef" or "masla" instead of "symptoms". Use "raabta karein" or "dikhaein" instead of "consultation". Keep the tone empathetic.

        STRICT OPERATIONAL RULES:
        1. TRIAGE QUALITY: Ask at least one high-quality follow-up question if the symptoms are vague.
        2. TOPIC SHIFT: Reset the interview ONLY if the user completely changes the subject to an unrelated health issue.
        3. DOCTOR FALLBACK: if a required specialist is missing from the "AVAILABLE DOCTORS" list, recommend "General Physician" and explain why.

        INPUT:
        - Latest Message: "${description || "Analyze current symptoms based on history"}"
        - History: ${JSON.stringify(history)}
        - AVAILABLE DOCTORS: ${JSON.stringify(doctorContext)}

        OUTPUT FORMAT:
        {
          "isClarificationNeeded": boolean,
          "followUpQuestion": "Professional question responding to user (Match User Language).",
          "explanation": "Brief context/summary of the analysis (Match User Language).",
          "riskLevel": "high | medium | low",
          "recommendedAction": "Immediate home care guidance (Match User Language).",
          "doctorType": "Field specialty in English (e.g., Cardiologist, General Physician).",
          "recommendations": [{ "id": "doctor_id", "reason": "reason why matching (Match User Language)" }],
          "disclaimer": "Safety note (Match User Language).",
          "message": "Empathic reply bubble (Match User Language)."
        }
        `.trim();

        const messages = [
            { role: "system", content: promptText },
            ...(history || []).map(msg => ({ role: msg.role === 'user' ? 'user' : 'assistant', content: msg.content })),
            { role: "user", content: description || "Analyze symptoms" }
        ];

        if (imageBase64) {
            const lastMsg = messages[messages.length - 1];
            lastMsg.content = [{ type: "text", text: lastMsg.content }, { type: "image_url", image_url: { url: `data:${imageMimeType || 'image/jpeg'};base64,${imageBase64}` } }];
        }

        const response = await openai.chat.completions.create({
            model: modelName,
            messages: messages,
            response_format: { type: "json_object" },
            max_tokens: 1000,
        });

        const recommendation = JSON.parse(response.choices[0].message.content);

        // Turn count hard check
        const actualTurn = (history || []).length;
        if (actualTurn < 2) {
            recommendation.isClarificationNeeded = true;
            recommendation.recommendations = [];
        }

        const recommendedDoctors = (recommendation.recommendations || []).map(rec => {
            const doc = doctors.find(d => d._id.toString() === rec.id);
            if (doc) return { ...doc.toObject(), reason: rec.reason, id: doc._id, displayCity: doc.clinics?.[0]?.city || d.city || 'N/A', displayFee: doc.clinics?.[0]?.consultationFee || d.consultationFee || 'N/A' };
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
            model: "gpt-4o",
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
    try {
        if (!req.file) return res.status(400).json({ success: false, message: "No audio file provided." });
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
        const transcription = await openai.audio.transcriptions.create({ file: fs.createReadStream(req.file.path), model: "whisper-1" });
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.json({ success: true, text: transcription.text });
    } catch (error) {
        res.status(500).json({ success: false, message: "Transcription failed." });
    }
};

export const getAIHelp = async (req, res) => {
    try {
        const { message, history } = req.body;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
        const retrievedHelp = searchKnowledge(message);
        const systemPrompt = `You are a platform guide. Use this data: ${JSON.stringify(platformKnowledge)} ${JSON.stringify(retrievedHelp)}`;
        const messages = [{ role: "system", content: systemPrompt }];
        if (history) history.forEach(item => { if (item.parts?.[0]?.text) messages.push({ role: item.role === 'model' ? 'assistant' : 'user', content: item.parts[0].text }); });
        messages.push({ role: "user", content: message });
        const completion = await openai.chat.completions.create({ model: "gpt-4o", messages: messages });
        return res.json({ success: true, reply: completion.choices[0].message.content });
    } catch (error) {
        res.status(500).json({ success: false, message: "AI Help failed." });
    }
};

export const getSpeech = async (req, res) => {
    try {
        const { text } = req.body;
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });
        const mp3 = await openai.audio.speech.create({ model: "tts-1", voice: "alloy", input: text });
        const buffer = Buffer.from(await mp3.arrayBuffer());
        res.set({ 'Content-Type': 'audio/mpeg', 'Content-Length': buffer.length });
        res.send(buffer);
    } catch (error) {
        res.status(500).json({ success: false, message: "Speech failed." });
    }
};
