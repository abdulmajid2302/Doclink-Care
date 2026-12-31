import MedicalDisease from "../Models/MedicalDisease.js";
import { getOpenAIClient, OPENAI_MODEL } from "./openaiClient.js";

const getOpenAI = () => getOpenAIClient();

/**
 * Extract symptoms from messy text using GPT
 */
export const extractSymptoms = async (text) => {
    try {
        const response = await getOpenAI().chat.completions.create({
            model: OPENAI_MODEL,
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

let cachedMedicalData = null;
let ragPausedUntil = 0;

const isQuotaError = (error) => {
    const code = String(error?.code || error?.error?.code || '').toLowerCase();
    const type = String(error?.type || error?.error?.type || '').toLowerCase();
    const msg = String(error?.message || '').toLowerCase();
    return (
        code === 'credit_balance_exhausted' ||
        code === 'insufficient_quota' ||
        type === 'insufficient_quota' ||
        msg.includes('no credits remaining') ||
        msg.includes('credit_balance_exhausted')
    );
};

/**
 * Search medical database using embeddings (Vector Search)
 * Note: This implements a simple cosine similarity in memory if MongoDB Atlas Vector Search index is not yet configured.
 * Ideally, you should use MongoDB's $vectorSearch stage.
 */
export const searchMedicalData = async (queryText) => {
    if (Date.now() < ragPausedUntil) return [];
    try {
        // 1. Generate embedding for query
        const embeddingResponse = await getOpenAI().embeddings.create({
            model: "text-embedding-3-small",
            input: queryText,
        });
        // Cheap model, but it runs once per patient question — log it so the
        // whole cost of one reply is visible in one place.
        console.log(`[AI][embed] text-embedding-3-small in=${embeddingResponse?.usage?.prompt_tokens ?? '?'} tot=${embeddingResponse?.usage?.total_tokens ?? '?'}`);
        const queryEmbedding = embeddingResponse.data[0].embedding;

        // 2. Fetch all medical data (Cached in-memory to prevent database latency)
        if (!cachedMedicalData || cachedMedicalData.length === 0) {
            console.log("[RAG] Loading medical diseases into cache for vector similarity...");
            const data = await MedicalDisease.find({}).select('disease symptoms description embedding').lean();
            // Only cache if there's actually data
            if (data && data.length > 0) {
                cachedMedicalData = data.map(item => ({
                    ...item,
                    // Ensure embedding is a Float32Array for high-speed computation
                    embeddingVec: new Float32Array(item.embedding || [])
                }));
                console.log(`[RAG] Loaded ${cachedMedicalData.length} diseases into cache.`);
            } else {
                cachedMedicalData = [];
            }
        }

        const allData = cachedMedicalData;
        if (allData.length === 0) return [];

        // 3. Optimized Cosine Similarity using typed arrays/raw loops
        const queryVec = new Float32Array(queryEmbedding);
        const results = [];

        for (let i = 0; i < allData.length; i++) {
            const item = allData[i];
            const itemVec = item.embeddingVec;
            if (!itemVec || itemVec.length !== queryVec.length) continue;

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
                    name: item.disease,
                    symptoms: item.symptoms,
                    possibleCauses: item.description,
                    score
                });
            }
        }

        // 4. Return top 3 matches
        return results
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);
    } catch (error) {
        if (isQuotaError(error)) {
            ragPausedUntil = Date.now() + 10 * 60 * 1000;
            console.warn("[RAG] Paused for 10 min — OpenAI API has no credits remaining (add credits in OpenAI billing to enable vector search).");
            return [];
        }
        console.error("Medical RAG Search Error:", error?.message || error);
        return [];
    }
};
