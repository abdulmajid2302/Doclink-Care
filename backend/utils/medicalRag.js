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
            model: "gpt-4o",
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

        // 2. Fetch all medical data (for small datasets, we can do similarity in memory)
        // For production with many records, use MongoDB Vector Search index.
        const allData = await MedicalDisease.find({}).lean();

        // 3. Calculate cosine similarity
        const cosineSimilarity = (vecA, vecB) => {
            const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
            const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
            const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
            return dotProduct / (magA * magB);
        };

        const results = allData.map(item => ({
            ...item,
            score: cosineSimilarity(queryEmbedding, item.embedding)
        }));

        // 4. Return top 3 matches above a threshold
        return results
            .sort((a, b) => b.score - a.score)
            .filter(item => item.score > 0.3) // Adjust threshold as needed
            .slice(0, 3);

    } catch (error) {
        console.error("Medical RAG Search Error:", error);
        return [];
    }
};
