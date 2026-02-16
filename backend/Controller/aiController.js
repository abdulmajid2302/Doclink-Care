import { GoogleGenerativeAI } from "@google/generative-ai";
import Doctor from "../Models/Doctor.js";

export const getAIRecommendation = async (req, res) => {
    try {
        const { description } = req.body;
        if (!description) {
            return res.status(400).json({ success: false, message: "Please describe your symptoms so we can help." });
        }

        if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'REPLACE_WITH_YOUR_GEMINI_API_KEY') {
            return res.status(500).json({ success: false, message: "Our AI service is currently undergoing maintenance. Please try again later." });
        }

        const apiKey = process.env.GEMINI_API_KEY.trim();
        console.log(`🔍 Debug: Using API Key starting with: ${apiKey.substring(0, 4)}...`);
        const genAI = new GoogleGenerativeAI(apiKey);

        // Expanded list based on your diagnostic results
        const modelNames = [
            "gemini-1.5-flash",
            "models/gemini-1.5-flash",
            "gemini-2.0-flash",
            "models/gemini-2.0-flash",
            "gemini-2.5-flash",
            "models/gemini-2.5-flash",
            "gemini-pro",
            "models/gemini-pro"
        ];
        let result;
        let lastError;
        let doctors = [];

        for (const modelName of modelNames) {
            try {
                const model = genAI.getGenerativeModel({ model: modelName });

                // Fetch all approved doctors
                doctors = await Doctor.find({
                    isApproved: true,
                    clinics: { $exists: true, $not: { $size: 0 } }
                }).select('name specialization experience bio clinics consultationFee city');

                const doctorContext = doctors.map(d => ({
                    id: d._id,
                    name: d.name,
                    specialization: d.specialization,
                    experience: d.experience,
                    bio: d.bio,
                    city: d.city,
                    consultationFee: d.consultationFee
                }));
                const prompt = `
          A patient has described their symptoms/disease: "${description}"
          Based on this description, recommend at most 3 doctors from the following list.
          If no doctor is suitable, explain why briefly.
          Doctor List:
          ${JSON.stringify(doctorContext, null, 2)}  
          Return the response in JSON format like this:
          {
            "recommendations": [
              { "id": "doctor_id", "reason": "why this doctor" }
            ],
            "message": "A summary message for the patient"
          }
          LANGUAGE & TONE INSTRUCTION: 
          1. Respond in the EXACT SAME LANGUAGE as the patient's description. 
          2. If the patient wrote in Roman Urdu (Urdu words using English letters), your "message" and "reason" fields MUST be in Roman Urdu.
          3. Keep the explanations VERY SIMPLE, clear, and easy for a common person to understand.
          4. Be professional but very friendly and supportive.
          IMPORTANT: Return ONLY the JSON object. Do not include markdown formatting or any other text.
        `;
                result = await model.generateContent(prompt);
                if (result) {
                    console.log(`✅ Gemini recommendation successful using model: ${modelName}`);
                    break;
                }
            } catch (err) {
                console.warn(`❌ Failed to use model ${modelName}:`, err.message);
                lastError = err;
                continue;
            }
        }

        if (!result) {
            throw lastError || new Error("All AI models failed to respond");
        }

        const response = await result.response;
        let text = response.text();

        // Clean potential markdown or extra characters
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        let recommendation;
        try {
            recommendation = JSON.parse(text);
        } catch (parseError) {
            console.error("Failed to parse Gemini response:", text);
            return res.status(500).json({ success: false, message: "We had trouble understanding the recommendation. Please try again." });
        }

        // Map the IDs back to full doctor objects
        const recommendedDoctors = (recommendation.recommendations || []).map(rec => {
            const doc = doctors.find(d => d._id.toString() === rec.id);
            if (doc) {
                return {
                    ...doc.toObject(),
                    reason: rec.reason,
                    id: doc._id // Ensure id is present for frontend
                };
            }
            return null;
        }).filter(d => d !== null);

        res.json({
            success: true,
            data: {
                recommendedDoctors,
                message: recommendation.message || "Here are some doctors who might be able to help you."
            }
        });

    } catch (error) {
        console.error("AI Recommendation Error:", error);
        res.status(500).json({ success: false, message: "We couldn't get a recommendation right now. Please try again later." });
    }
};
