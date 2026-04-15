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

        // Must have at least a description OR an image
        if (!description && !imageBase64) {
            return res.status(400).json({ success: false, message: "Please describe your symptoms or upload a photo so we can help." });
        }

        if (!process.env.OPENAI_API_KEY) {
            console.error("Missing OPENAI_API_KEY in environment variables");
            return res.status(500).json({ success: false, message: "Our AI service is currently undergoing maintenance. Please try again later." });
        }

        const openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY.trim(),
        });
        // Use vision-capable model
        const modelName = "gpt-4o";
        // ── Build doctor query (with optional city filter) ──
        let doctorQuery = {
            isApproved: true,
            // (Wait, some doctors might just have root city even if no clinics)
            // But we already required clinics, let's keep it robust.
            $or: [
                { clinics: { $exists: true, $not: { $size: 0 } } },
                { city: { $exists: true, $ne: '' } }
            ]
        };

        if (filterType === 'nearby' && userCity) {
            const cityRegex = new RegExp(userCity.trim(), 'i');
            // Ensure we strictly enforce the city filter across both clinic locations and root profiles!
            doctorQuery = {
                $and: [
                    doctorQuery,
                    {
                        $or: [
                            { 'clinics.city': { $regex: cityRegex } },
                            { city: { $regex: cityRegex } }
                        ]
                    }
                ]
            };
        }

        const doctors = await Doctor.find(doctorQuery)
            .select('name specialization experience bio clinics consultationFee city profileImage');

        // ── Retrieve RAG Data (Training Data) ──
        // 1. Extract symptoms
        const extractedSymptoms = await extractSymptoms(description || "");

        // 2. Search MongoDB for relevant diseases
        const retrievedMedicalData = await searchMedicalData(description || extractedSymptoms.join(", "));

        const doctorContext = doctors.map(d => ({
            id: d._id,
            name: d.name,
            specialization: d.specialization,
            experience: d.experience,
            bio: d.bio,
            city: d.clinics?.[0]?.city || d.city || 'N/A',
            consultationFee: d.clinics?.[0]?.consultationFee || d.consultationFee || 'N/A'
        }));

        // ── Build the prompt text ──
        const promptText = `
        You are "Assistant AI," the professional Medical Concierge and Triage Expert for DocLink, Pakistan. Your objective is to perform a HIGH-QUALITY medical history interview (triage) in a way that is EASY for the patient to understand.

        CLINICAL INTERVIEW PROTOCOL (REQUIRED):
        1. NO DOCTOR RECOMMENDATIONS UNLESS: You have asked at least 3 high-quality clarifying questions and have a clear clinical picture.
        2. PATIENT-FRIENDLY SCALING: When assessing intensity (Ziddat), do NOT just ask for a number. Explain it in words a common Pakistani patient would understand:
           - "1-2: Halka dard (Light / manageable)"
           - "5: Moderate (Bilkul beech ka, tang kar raha hai)"
           - "10: Intehai shadeed (Worst ever, bardasht se bahar)"
           - Always provide these options in a mix of Roman Urdu and English.
        3. REAL-WORLD ASSESSMENT: Instead of only numbers, ask about the IMPACT:
           - "Kya ye dard apko sone se rok raha hai?" (Does it stop you from sleeping?)
           - "Zindagi ke kaam karne me dikat ho rahi hai?" (Is it hard to do daily chores?)
        4. SPECIFIC-TO-DATA: Use the "Medical Knowledge" below to ask simple, but professional questions (e.g., for skin issues: "Kya ye kharish rat me zyada hoti hai?")

        EMERGENCY & SEVERE PAIN (PROTOCOL 1A):
        - If reports "head pain" (Brain), "heart pain," "severe abdominal pain," or "breathing difficulty":
        - FIRST PRIORITY: Give immediate comfort/safety instructions in Roman Urdu/English mix (e.g., "Seedhay let jayen," "Lights band kar den," "Gehray saans len").
        - Then ask: "Ye dard kitna shadeed hai? Kya ye bardasht se bahar hai (10) ya halka (1-2)?"

        TONE & STYLE:
        - Authoritative yet deeply empathetic. Use a natural Hinglish/Urduish mix.
        - Act like an elder, caring nurse who knows exactly what to ask.

        TASK GUIDELINES:
        1. GUIDANCE FIRST: In every response, provide one immediate "Ghar pe karne wala" tip for comfort.
        2. DONT BE A SEARCH ENGINE: Only unlock "recommendations" when the medical history is complete. Currently at Turn: ${(history || []).length}.

        INPUT DATA:
        - Medical Knowledge: ${JSON.stringify(retrievedMedicalData, null, 2)}
        - Available Doctors: ${JSON.stringify(doctorContext, null, 2)}
        - User's Location: ${userCity || 'Pakistan'}

        OUTPUT FORMAT (Strict JSON):
        {
          "isClarificationNeeded": boolean,
          "followUpQuestion": "A professional but EASY-TO-UNDERSTAND question in Roman Urdu/English mix.",
          "possibleConditions": ["Common medical terms"],
          "explanation": "A simple overview of why this might be happening.",
          "riskLevel": "high | medium | low",
          "recommendedAction": "Immediate Triage Advice (e.g., 'Sit in a quiet room', 'Avoid heavy lifting').",
          "doctorType": "Final recommended specialty (only show when isClarificationNeeded is false).",
          "recommendations": [
            { "id": "doctor_id", "reason": "Why this specific doctor matches your needs." }
          ],
          "disclaimer": "Standard safety disclaimer.",
          "message": "Start with immediate comfort advice, then ask the next easy question."
        }
        `.trim();

        // ── Build messages (text + optional image) ──
        const content = [{ type: "text", text: promptText }];

        if (imageBase64) {
            content.push({
                type: "image_url",
                image_url: {
                    url: `data:${imageMimeType || 'image/jpeg'};base64,${imageBase64}`,
                },
            });
        }

        let response;
        try {
            response = await openai.chat.completions.create({
                model: modelName,
                messages: [
                    {
                        role: "system",
                        content: promptText
                    },
                    ...(history || []).map(msg => ({
                        role: msg.role === 'user' ? 'user' : 'assistant',
                        content: msg.content
                    })),
                    {
                        role: "user",
                        content: imageBase64 ? [
                            { type: "text", text: description || "Analyze these symptoms." },
                            {
                                type: "image_url",
                                image_url: {
                                    url: `data:${imageMimeType || 'image/jpeg'};base64,${imageBase64}`,
                                },
                            }
                        ] : description
                    },
                ],
                response_format: { type: "json_object" },
                max_tokens: 1000,
            });
        } catch (error) {
            console.error("OpenAI API Error:", error);
            return res.status(500).json({ success: false, message: "We couldn't get a recommendation right now. Please try again later." });
        }

        const text = response.choices[0].message.content;

        let recommendation;
        try {
            recommendation = JSON.parse(text);
        } catch (parseErr) {
            console.error("JSON Parsing Error:", text);
            return res.status(500).json({ success: false, message: "We had trouble understanding the AI recommendation. Please try again." });
        }

        const recommendedDoctors = (recommendation.recommendations || []).map(rec => {
            const doc = doctors.find(d => d._id.toString() === rec.id);
            if (doc) {
                return {
                    ...doc.toObject(),
                    reason: rec.reason,
                    id: doc._id,
                    displayCity: doc.clinics?.[0]?.city || doc.city || 'N/A',
                    displayFee: doc.clinics?.[0]?.consultationFee || doc.consultationFee || 'N/A',
                };
            }
            return null;
        }).filter(d => d !== null);

        return res.json({
            success: true,
            data: {
                recommendedDoctors,
                isClarificationNeeded: recommendation.isClarificationNeeded || false,
                followUpQuestion: recommendation.followUpQuestion || null,
                possibleConditions: recommendation.possibleConditions || [],
                explanation: recommendation.explanation,
                riskLevel: recommendation.riskLevel,
                recommendedAction: recommendation.recommendedAction,
                doctorType: recommendation.doctorType,
                disclaimer: recommendation.disclaimer,
                message: recommendation.message || "Here are some doctors who might be able to help you.",
                filterType: filterType || 'all',
                userCity: userCity || null,
                analyzedImage: !!imageBase64
            }
        });

    } catch (error) {
        console.error("General AI Recommendation Error:", error);
        res.status(500).json({ success: false, message: "We couldn't get a recommendation right now. Please try again later." });
    }
};

export const transcribeAudio = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No audio file provided." });
        }

        if (!process.env.OPENAI_API_KEY) {
            console.error("Missing OPENAI_API_KEY for transcription");
            return res.status(500).json({ success: false, message: "Transcription service unavailable." });
        }

        const openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY.trim(),
        });

        const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(req.file.path),
            model: "whisper-1",
        });

        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        return res.json({
            success: true,
            text: transcription.text
        });

    } catch (error) {
        console.error("Transcription Error:", error);
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ success: false, message: "Could not transcribe audio. Please try again or type manually." });
    }
};

export const getAIHelp = async (req, res) => {
    try {
        const { message, history } = req.body;

        if (!message) {
            return res.status(400).json({ success: false, message: "Please ask a question." });
        }

        if (!process.env.OPENAI_API_KEY) {
            return res.status(500).json({ success: false, message: "AI Help service is currently undergoes maintenance." });
        }

        const openai = new OpenAI({
            apiKey: process.env.OPENAI_API_KEY.trim(),
        });

        // ── RAG Search for Help ──
        const retrievedHelp = searchKnowledge(message);

        const systemPrompt = `
You are the EXCLUSIVE DocLink Platform AI Guide. Your sole purpose is to help users navigate and understand the DocLink healthcare platform.

STRICT GROUNDING RULES:
1. ONLY use the KNOWLEDGE BASE and RETRIEVED DATA below.
2. If the answer is not in the provided data, say: "I apologize, but my training data for DocLink does not contain information on that topic."
3. DO NOT use any general training data, general facts, or external knowledge.
4. DO NOT write essays, stories, or answer academic questions.

KNOWLEDGE BASE:
${JSON.stringify(platformKnowledge, null, 2)}

RETRIEVED SNIPPETS FROM YOUR JSON FILES:
${JSON.stringify(retrievedHelp, null, 2)}

LANGUAGE RULES:
- Reply strictly in the SAME language the user used.
- Be concise, friendly, and professional.
        `.trim();

        // Convert Gemini-style history to OpenAI-style messages
        const messages = [
            { role: "system", content: systemPrompt }
        ];

        if (history && Array.isArray(history)) {
            history.forEach(item => {
                if (item.parts && item.parts[0] && item.parts[0].text) {
                    messages.push({
                        role: item.role === 'model' ? 'assistant' : 'user',
                        content: item.parts[0].text
                    });
                }
            });
        }

        messages.push({ role: "user", content: message });

        const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: messages,
            max_tokens: 1000,
        });

        return res.json({
            success: true,
            reply: completion.choices[0].message.content
        });

    } catch (error) {
        console.error("OpenAI Help Error:", error);
        res.status(500).json({ success: false, message: "Sorry, I am having trouble connecting to the AI guide right now." });
    }
};

export const getSpeech = async (req, res) => {
    try {
        const { text } = req.body;
        if (!text) return res.status(400).json({ success: false, message: "No text provided." });

        if (!process.env.OPENAI_API_KEY) {
            return res.status(500).json({ success: false, message: "Speech service unavailable." });
        }

        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim() });

        const mp3 = await openai.audio.speech.create({
            model: "tts-1",
            voice: "alloy", // alloy, echo, fable, onyx, nova, shimmer
            input: text,
        });

        const buffer = Buffer.from(await mp3.arrayBuffer());
        res.set({
            'Content-Type': 'audio/mpeg',
            'Content-Length': buffer.length
        });
        res.send(buffer);

    } catch (error) {
        console.error("TTS Error:", error);
        res.status(500).json({ success: false, message: "Speech generation failed." });
    }
};
