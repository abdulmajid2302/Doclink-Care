import OpenAI from "openai";
import Doctor from "../Models/Doctor.js";
import fs from "fs";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { platformKnowledge } from "../utils/aiKnowledge.js";
import { searchKnowledge } from "../utils/ragSearch.js";

export const getAIRecommendation = async (req, res) => {
    try {
        const { description, userCity, filterType, imageBase64, imageMimeType } = req.body;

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
        const retrievedKnowledge = searchKnowledge(description || "");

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
STRICT CLOSED-DOMAIN MEDICAL ASSISTANT.
Use ONLY: DATASET, DOCTOR LIST, and MEDICAL MAP.

RETRIEVED DATASET SNIPPETS (RAG):
${JSON.stringify(retrievedKnowledge, null, 2)}

MEDICAL SPECIALTY MAP:
${JSON.stringify(platformKnowledge.medicalMap, null, 2)}

USER CASE:
${description ? `Patient Report: "${description}"` : 'Analyzing medical image.'}

STRICT CONCISE INSTRUCTIONS:
1. MATCH: Identify the diagnosis from RETRIEVED SNIPPETS.
2. NO REDUNDANCY: If the user ALREADY provided details (e.g., duration like "kal rat se", or location), DO NOT ask for them again. Only ask for what is strictly MISSING to make a match.
3. REASONING: If the description is enough to match a diagnosis (like Heart Disease, Allergy, etc.) in the dataset, skip clarification and recommend a doctor.
4. BREVITY: Keep the "message" and "followUpQuestion" extremely short and direct. No greeting, no fluff.
5. LANGUAGE: If user uses Roman Urdu, respond ONLY in short Roman Urdu.

Doctor List:
${JSON.stringify(doctorContext, null, 2)}

Return JSON:
{
  "isClarificationNeeded": boolean,
  "followUpQuestion": "Short, direct clinical question for MISSING info only, else null",
  "recommendations": [
    { "id": "doctor_id", "reason": "Short reason" }
  ],
  "message": "Short summary"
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
                        role: "user",
                        content: content,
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
                message: recommendation.message || "Here are some doctors who might be able to help you.",
                filterType: filterType || 'all',
                userCity: userCity || null,
                analyzedImage: !!imageBase64,
                isClarificationNeeded: recommendation.isClarificationNeeded || false,
                followUpQuestion: recommendation.followUpQuestion || null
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
