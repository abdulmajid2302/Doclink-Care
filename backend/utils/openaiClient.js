import OpenAI from 'openai';

export const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o';
export const OPENAI_VISION_MODEL = process.env.OPENAI_VISION_MODEL || OPENAI_MODEL;
export const OPENAI_FAST_MODEL = process.env.OPENAI_FAST_MODEL || 'gpt-4o-mini';

export const getOpenAIClient = () => {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
        const err = new Error('OPENAI_API_KEY is not configured on the server.');
        err.code = 'MISSING_API_KEY';
        throw err;
    }
    return new OpenAI({ apiKey });
};

export const getAIErrorMessage = (error) => {
    const msg = error?.message || '';
    if (error?.code === 'MISSING_API_KEY') {
        return 'AI is not configured on the server. Please contact support.';
    }
    if (msg.includes('insufficient_quota') || msg.includes('billing')) {
        return 'OpenAI quota exceeded. Please top up API credits.';
    }
    if (msg.includes('invalid_api_key') || msg.includes('Incorrect API key')) {
        return 'OpenAI API key is invalid on the server.';
    }
    if (msg.includes('model_not_found') || msg.includes('does not exist')) {
        return `AI model "${OPENAI_MODEL}" is not available. Set OPENAI_MODEL in server .env.`;
    }
    if (msg.includes('timeout') || msg.includes('ETIMEDOUT')) {
        return 'AI request timed out. Please try again.';
    }
    return msg || 'AI service failed. Please try again.';
};
