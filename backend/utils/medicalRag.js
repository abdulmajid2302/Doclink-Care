import OpenAI from "openai";
import MedicalDisease from "../Models/MedicalDisease.js";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Extract symptoms from messy text using GPT
 */
export const extractSymptoms = async (text) => {
    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                {
                    role: "system",
                    content: "Extract medical symptoms from the following text. The text may be in English, Urdu, or Roman Urdu (e.g., 'pet me dard'). Translate all symptoms to standardized medical English terms (e.g., 'stomach pain', 'fever'). Return ONLY a comma-separated list of symptoms. If no symptoms are found, return 'none'."
                },
                {
                    role: "user",
                    content: text
                }
            ],
            max_tokens: 50,
        });

        const result = response.choices[0].message.content.trim();
        return result === 'none' ? [] : result.split(',').map(s => s.trim());
    } catch (error) {
        console.error("Symptom Extraction Error:", error);
        return [];
    }
};

/**
 * Search medical database using embeddings (Vector Search)
 * Note: This implements a simple cosine similarity in memory if MongoDB Atlas Vector Search index is not yet configured.
 * Ideally, you should use MongoDB's $vectorSearch stage.
 */
export const searchMedicalData = async (queryText) => {
    try {
        // 1. Generate embedding for query
        const embeddingResponse = await openai.embeddings.create({
            model: "text-embedding-3-small",
            input: queryText,
        });
        const queryEmbedding = embeddingResponse.data[0].embedding;

        // 2. Fetch all medical data (Optimized: select only embedding and name)
        const allData = await MedicalDisease.find({}).select('name symptoms possibleCauses embedding').lean();

        // 3. Optimized Cosine Similarity using typed arrays/raw loops
        const queryVec = new Float32Array(queryEmbedding);
        const results = [];

        for (let i = 0; i < allData.length; i++) {
            const item = allData[i];
            const itemVec = new Float32Array(item.embedding);

            let dotProduct = 0;
            let magA = 0;
            let magB = 0;

            for (let j = 0; j < queryVec.length; j++) {
                const a = queryVec[j];
                const b = itemVec[j];
                dotProduct += a * b;
                magA += a * a;
                magB += b * b;
            }

            const score = dotProduct / (Math.sqrt(magA) * Math.sqrt(magB));
            if (score > 0.4) { // Slightly higher threshold for speed
                results.push({
                    name: item.name,
                    symptoms: item.symptoms,
                    possibleCauses: item.possibleCauses,
                    score
                });
            }
        }

        // 4. Return top 3 matches
        return results
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);
    } catch (error) {
        console.error("Medical RAG Search Error:", error);
        return [];
    }
};
