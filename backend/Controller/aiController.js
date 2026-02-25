import { GoogleGenerativeAI } from "@google/generative-ai";
import Doctor from "../Models/Doctor.js";

export const getAIRecommendation = async (req, res) => {
    try {
        const { description, userCity, filterType, imageBase64, imageMimeType } = req.body;

        // Must have at least a description OR an image
        if (!description && !imageBase64) {
            return res.status(400).json({ success: false, message: "Please describe your symptoms or upload a photo so we can help." });
        }

        if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'REPLACE_WITH_YOUR_GEMINI_API_KEY') {
            throw new Error("AI_MAINTENANCE");
        }

        const apiKey = process.env.GEMINI_API_KEY.trim();
        const genAI = new GoogleGenerativeAI(apiKey);

        // Use vision-capable model when image is present
        const modelName = "gemini-2.5-flash";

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

IMPORTANT: Return ONLY the JSON object. Do NOT include markdown formatting, backticks, or any other text outside the JSON.
        `.trim();

        const model = genAI.getGenerativeModel({ model: modelName });
        // ── Build content parts (text + optional image) ──
        const parts = [];
        if (imageBase64) {
            parts.push({
                inlineData: {
                    mimeType: imageMimeType || 'image/jpeg',
                    data: imageBase64
                }
            });
        }
        parts.push({ text: promptText });

        let result;
        try {
            result = await model.generateContent({ contents: [{ role: 'user', parts }] });
        } catch (modelErr) {
            console.error("Gemini model error:", modelErr);
            throw modelErr;
        }
        const response = await result.response;
        let text;
        try {
            text = response.text();
            text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        } catch (error) {
            console.error("Gemini response.text() error:", error);
            // This often happens if the response was blocked by safety filters
            return res.status(500).json({
                success: false,
                message: "The AI assistant couldn't generate a response. This might be due to safety filters or a temporary issue. Please try rephrasing your description."
            });
        }

        // Sometimes the model wraps with { } not at root — try to extract first JSON block
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            console.error("No JSON found in AI response:", text);
            throw new Error("PARSING_ERROR");
        }
        text = jsonMatch[0];

        let recommendation;
        try {
            recommendation = JSON.parse(text);
        } catch (parseErr) {
            console.error("JSON parse error:", text);
            throw new Error("PARSING_ERROR");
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
        if (error.message === "AI_MAINTENANCE") {
            return res.status(500).json({ success: false, message: "Our AI service is currently undergoing maintenance. Please try again later." });
        }
        if (error.message === "PARSING_ERROR") {
            return res.status(500).json({ success: false, message: "We had trouble understanding the AI recommendation. Please try again." });
        }
        console.error("AI Recommendation Error:", error);
        res.status(500).json({ success: false, message: "We couldn't get a recommendation right now. Please try again later." });
    }
};
