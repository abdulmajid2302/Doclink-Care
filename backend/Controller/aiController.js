import OpenAI, { toFile } from "openai";
import Doctor from "../Models/Doctor.js";
import fs from "fs";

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
            clinics: { $exists: true, $not: { $size: 0 } }
        };

        if (filterType === 'nearby' && userCity) {
            const cityRegex = new RegExp(userCity.trim(), 'i');
            doctorQuery['clinics.city'] = { $regex: cityRegex };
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

Based on ${imageBase64 ? 'the visual analysis of the image' : 'this description'}${description && imageBase64 ? ' and the patient description' : ''}, recommend at most 3 doctors from the following list that best match what the patient needs.
If no doctor is suitable, explain why briefly.

Doctor List:
${JSON.stringify(doctorContext, null, 2)}

Return the response in EXACTLY this JSON format:
{
  "recommendations": [
    { "id": "doctor_id", "reason": "why this doctor suits this patient's condition" }
  ],
  "message": "A friendly summary message for the patient about what you observed and why these doctors were chosen"
}

LANGUAGE & TONE INSTRUCTIONS:
1. Respond in the EXACT SAME LANGUAGE the patient used in their description (or English if only an image was uploaded).
2. If the patient wrote in Roman Urdu, your "message" and "reason" fields MUST be in Roman Urdu.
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

        // Use toFile if needed for some environments, but Whisper usually handles ReadStream fine
        const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(req.file.path),
            model: "whisper-1",
        });

        // Clean up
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
