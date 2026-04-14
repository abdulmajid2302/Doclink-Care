import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Simple RAG (Retrieval-Augmented Generation) Search
 * Scans the provided datasets for the most relevant entries based on user keywords.
 */

const dataFolder = path.join(__dirname, '../data/ai');

export const searchKnowledge = (query) => {
    let relevantSnippets = [];
    const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    try {
        if (fs.existsSync(dataFolder)) {
            const files = fs.readdirSync(dataFolder).filter(file => file.endsWith('.json'));

            files.forEach(file => {
                const filePath = path.join(dataFolder, file);
                const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

                // If it's an array (like the healthcare dataset), search inside
                if (Array.isArray(data)) {
                    const matches = data.filter(item => {
                        const text = JSON.stringify(item).toLowerCase();
                        return keywords.some(k => text.includes(k));
                    }).slice(0, 5); // Take top 5 matches

                    relevantSnippets.push(...matches);
                } else {
                    // If it's an object, just include it if relevant
                    const text = JSON.stringify(data).toLowerCase();
                    if (keywords.some(k => text.includes(k))) {
                        relevantSnippets.push(data);
                    }
                }
            });
        }
    } catch (error) {
        console.error("RAG Search Error:", error);
    }

    return relevantSnippets;
};
