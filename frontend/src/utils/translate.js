import axios from 'axios';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

/**
 * Translates text using Google Cloud Translation API
 * @param {string} text - The text to translate
 * @param {string} targetLanguage - The language code to translate to (e.g., 'ur', 'sd')
 * @returns {Promise<string>} - The translated text
 */
export const translateText = async (text, targetLanguage) => {
    if (!text || !targetLanguage || targetLanguage === 'en') return text;

    try {
        const response = await axios.post(
            `https://translation.googleapis.com/language/translate/v2?key=${API_KEY}`,
            {
                q: text,
                target: targetLanguage,
            }
        );

        return response.data.data.translations[0].translatedText;
    } catch (error) {
        console.error('Translation error:', error);
        return text; // Fallback to original text on error
    }
};
