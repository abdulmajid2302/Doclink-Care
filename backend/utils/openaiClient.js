import OpenAI from 'openai';

export const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o';
export const OPENAI_VISION_MODEL = process.env.OPENAI_VISION_MODEL || OPENAI_MODEL;
export const OPENAI_FAST_MODEL = process.env.OPENAI_FAST_MODEL || 'gpt-4o-mini';

const AI_UNAVAILABLE = 'AI assistant is temporarily unavailable. Please try again later.';
const AI_TIMEOUT = 'AI took too long to respond. Please try again.';
const AI_BUSY = 'AI is busy right now. Please wait a moment and try again.';
const AI_MESSAGE_TOO_LONG = 'Your message is too long. Please shorten it and try again.';
const AI_BAD_KEY = 'OpenAI API key is invalid or expired. Update OPENAI_API_KEY in backend/.env, then restart the server.';

export const getOpenAIClient = () => {
    const apiKey = process.env.OPENAI_API_KEY?.trim().replace(/^["']|["']$/g, '');
    if (!apiKey) {
        const err = new Error('OPENAI_API_KEY is not configured on the server.');
        err.code = 'MISSING_API_KEY';
        throw err;
    }
    return new OpenAI({ apiKey });
};

/** Always returns a short, user-friendly message — never raw OpenAI/API errors. */
export const getAIErrorMessage = (error) => {
    const msg = (error?.message || '').toLowerCase();
    const code = error?.code || '';
    const status = error?.status;

    if (code === 'MISSING_API_KEY') {
        return AI_BAD_KEY;
    }
    if (
        code === 'invalid_api_key' ||
        status === 401 ||
        msg.includes('incorrect api key') ||
        msg.includes('invalid_api_key') ||
        msg.includes('invalid api key')
    ) {
        return AI_BAD_KEY;
    }
    if (msg.includes('openai_api_key') || msg.includes('api key')) {
        return AI_BAD_KEY;
    }
    if (msg.includes('insufficient_quota') || msg.includes('billing') || msg.includes('quota')) {
        return AI_BUSY;
    }
    if (msg.includes('model_not_found') || msg.includes('does not exist') || msg.includes('gpt-') || msg.includes('openai')) {
        return AI_UNAVAILABLE;
    }
    if (msg.includes('timeout') || msg.includes('etimedout') || msg.includes('econnreset')) {
        return AI_TIMEOUT;
    }
    if (msg.includes('context_length') || msg.includes('maximum context') || msg.includes('max_tokens') || msg.includes('token limit')) {
        return AI_MESSAGE_TOO_LONG;
    }
    if (msg.includes('rate_limit') || msg.includes('429') || msg.includes('too many requests')) {
        return AI_BUSY;
    }
    if (msg.includes('content_policy') || msg.includes('safety') || msg.includes('moderation')) {
        return 'Unable to process this request. Please rephrase and try again.';
    }
    if (msg.includes('json') && msg.includes('parse')) {
        return AI_UNAVAILABLE;
    }

    return AI_UNAVAILABLE;
};
