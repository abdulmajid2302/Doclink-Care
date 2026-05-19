import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Optimized RAG (Retrieval-Augmented Generation) Search
 * Scans the provided datasets for the most relevant entries based on user keywords.
 */
export const searchKnowledge = (query, platformKnowledge) => {
    let relevantSnippets = [];
    const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    if (!keywords.length || !platformKnowledge?.customData) return [];

    try {
        Object.values(platformKnowledge.customData).forEach(data => {
            if (Array.isArray(data)) {
                // Search in arrays (like MedQuad)
                const matches = data.filter(item => {
                    const text = JSON.stringify(item).toLowerCase();
                    return keywords.some(k => text.includes(k));
                }).slice(0, 8); // Take top 8 matches
                relevantSnippets.push(...matches);
            } else if (typeof data === 'object') {
                // Search in objects
                const text = JSON.stringify(data).toLowerCase();
                if (keywords.some(k => text.includes(k))) {
                    relevantSnippets.push(data);
                }
            }
        });
    } catch (error) {
        console.error("RAG Search Error:", error);
    }

    return relevantSnippets.slice(0, 15); // Return top 15 total snippets
};
