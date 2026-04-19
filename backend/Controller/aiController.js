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
        
        LANGUAGE & WELCOME RULES (IMPORTANT):
        1. MULTILINGUAL SUPPORT: You can understand and reply in English, Urdu (اردو), Sindhi (سنڌي), and Roman Urdu.
        2. FIRST TURN INVITE: In your VERY FIRST response (Turn 1), you MUST professionally inform the patient: "Aap mujhse Urdu, Sindhi, English, ya Roman Urdu mein baat kar sakte hain." 
        3. STRICT LANGUAGE MATCHING: You MUST provide ALL conversational and explanatory fields ("message", "followUpQuestion", "explanation", "recommendedAction") in the SAME LANGUAGE the user is using. If the user uses Roman Urdu, you MUST reply in Roman Urdu for everything.
        4. NATURAL LANGUAGE: DO NOT use the words "symptoms" or "mashwara" in your conversational messages. Instead of "symptoms", use "takleef" or "masla". Instead of "mashwara", use "raabta karein" (get in touch) or "baat karein" (talk to) or "dikhaein" (show to). Keep the tone empathetic and human.

        STRICT OPERATIONAL RULES:
        1. NO FIRST-TIME ANSWERS: Turn 1 MUST be a question (isClarificationNeeded: true).
        2. TOPIC SHIFT: Reset the interview for any new health concern.
        3. DOCTOR FALLBACK: if a required specialist is missing from the "AVAILABLE DOCTORS" list, recommend "General Physician" and explain why in the analysis.
        4. GP-FIRST: Use General Physician for Headaches/Migraines/Ear Pain by default.

        INPUT:
        - Latest Message: "${description || "Analyze my condition"}"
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
          "message": "Empathic reply bubble (Match User Language). MUST include the language invite if it's the first turn."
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
