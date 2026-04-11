import OpenAI from "openai";
import Doctor from "../Models/Doctor.js";
import fs from "fs";
import { GoogleGenerativeAI } from "@google/generative-ai";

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
You are a medical AI assistant helping patients find the right doctor.

${imageBase64
                ? `A patient has uploaded a photo showing their medical condition/symptom.${description ? ` They also wrote: "${description}"` : ' Please analyze the image carefully.'}`
                : `A patient has described their symptoms/disease: "${description}"`
            }

Evaluate the patient's symptoms. If the symptoms are too vague or generic (e.g. "I am sick", "I have pain", "It hurts") and you cannot accurately determine the specialist required, set "isClarificationNeeded" to true.
When "isClarificationNeeded" is true, your "followUpQuestion" MUST be highly detailed, proper, and structured. Ask the patient exactly what specific details you need to know (e.g. "How long have you had this pain? Where exactly is the pain located? Are you experiencing any fever or other symptoms?"). Do not just ask a confusing generic question; guide them clearly on what to elaborate on.
If the symptoms are adequately clear, set "isClarificationNeeded" to false, and recommend at most 3 doctors from the following list that best match what the patient needs.
If no doctor is suitable, explain why briefly in the message.

Doctor List:
${JSON.stringify(doctorContext, null, 2)}

Return the response in EXACTLY this JSON format:
{
  "isClarificationNeeded": boolean, // true ONLY if the generic description prevents a safe specific recommendation
  "followUpQuestion": "null if false, or a proper, highly detailed, diagnostic question guiding the user to explain their symptoms if true",
  "recommendations": [
    { "id": "doctor_id", "reason": "why this doctor suits this patient's condition" }
  ],
  "message": "A friendly summary message for the patient about what you observed and why these doctors were chosen"
}

LANGUAGE & TONE INSTRUCTIONS:
1. DETECT the exact language the patient used in their description (e.g., English, Roman Urdu, Sindhi, Urdu script, etc.).
2. You MUST reply strictly in that EXACT SAME language. If they wrote in Sindhi, reply in Sindhi. If they wrote in English, reply in English. If they wrote in Roman Urdu, reply in Roman Urdu. Do not default to Roman Urdu unless the patient specifically used Roman Urdu.
3. Keep explanations VERY SIMPLE, clear, and easy for a common person to understand.
4. Be professional but very friendly and supportive.
5. If analyzing an image: briefly describe what you see medically before recommending the doctor.
6. NO MEDICATION: Never prescribe or recommend specific drugs or dosages.
7. SCOPE: Only recommend doctors from the provided list.

IMPORTANT: Return ONLY the JSON object. Do NOT include markdown formatting, backticks, or any other text outside the JSON.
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

        const systemPrompt = `
You are the EXCLUSIVE DocLink Platform AI Guide. Your sole purpose is to help users navigate and understand the DocLink healthcare platform.

STRICT LIMITATIONS:
1. ONLY answer questions directly related to DocLink features, usage, or account help.
2. REFUSE to answer any general knowledge questions, academic questions, essay requests, stories, or non-DocLink topics.
3. If a user asks something outside of DocLink (e.g., "write an essay", "who is the president", "how to cook"), politely refuse and state that you are only here to help with DocLink platform guidance.
4. Do NOT provide general medical advice or prescriptions. Only guide them on how to find a doctor or book an appointment within DocLink.

KEY PLATFORM INFORMATION:
- SECTIONS: Getting Started, Book Appointments, Security & Privacy, Medical Records, Payments, Technical Support.
- FEATURES:
  - Search doctors by specialization, city, or "Near Me".
  - Book real-time appointments.
  - View doctor ratings and reviews.
  - Access digital prescriptions in 'Medical Records'.
- PAYMENT: Supports JazzCash, EasyPaisa, and Cards.
- SUPPORT: Email contact@doclink.life.

LANGUAGE RULES:
- Reply strictly in the SAME language the user used (English, Roman Urdu, etc.).
- Be concise, friendly, and professional.
- Tell them: "Main sirf DocLink platform ke baare mein aapki madad kar sakta hoon." (if in Urdu/Roman Urdu).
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
