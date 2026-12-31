import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-6.2-astra-healthcare';
export const OPENAI_VISION_MODEL = process.env.OPENAI_VISION_MODEL || OPENAI_MODEL;

const AI_UNAVAILABLE = 'AI assistant is temporarily unavailable. Please try again later.';
const AI_TIMEOUT = 'AI took too long to respond. Please try again.';
const AI_BUSY = 'AI is busy right now. Please wait a moment and try again.';
const AI_MESSAGE_TOO_LONG = 'Your message is too long. Please shorten it and try again.';
const AI_BAD_KEY = 'OpenAI API key is invalid or expired. Set OPENAI_API_KEY to a sk-proj-... key in Render (production) or backend/.env (local), then redeploy/restart.';
// Running out of prepaid credit is permanent until someone tops up, so this
// must never say "try again later" — that sends users into a retry loop.
const AI_NO_CREDITS = 'The AI assistant is unavailable right now. You can still find a doctor or book an appointment.';

const envPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');

/** Read OPENAI_API_KEY — prefer process.env in production (Render/Vercel have no .env file). */
const readOpenAIKeyFromFile = () => {
    if (process.env.NODE_ENV === 'production') {
        return '';
    }
    try {
        const text = fs.readFileSync(envPath, 'utf8');
        const lines = text.split(/\r?\n/);
        // Prefer the last OPENAI_API_KEY= line in the file
        let found = '';
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const match = trimmed.match(/^OPENAI_API_KEY\s*=\s*(.*)$/);
            if (match) found = match[1].trim();
        }
        return found.replace(/^["']|["']$/g, '');
    } catch {
        return '';
    }
};

export const getOpenAIClient = () => {
    const fromFile = readOpenAIKeyFromFile();
    const fromEnv = process.env.OPENAI_API_KEY?.trim().replace(/^["']|["']$/g, '') || '';
    const apiKey = fromFile || fromEnv;
    if (!apiKey) {
        const err = new Error('OPENAI_API_KEY is not configured on the server.');
        err.code = 'MISSING_API_KEY';
        throw err;
    }
    process.env.OPENAI_API_KEY = apiKey;
    return new OpenAI({
        apiKey,
        timeout: 45_000,
        maxRetries: 1
    });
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
    // Running out of prepaid credit is NOT a busy server — retrying a few seconds
    // later will not fix it, so never tell the patient to "wait a moment". The raw
    // reason stays in the server log for the operator to act on.
    if (
        code === 'credit_balance_exhausted' ||
        code === 'insufficient_quota' ||
        msg.includes('no credits remaining') ||
        msg.includes('add credits') ||
        msg.includes('insufficient_quota') ||
        msg.includes('insufficient balance')
    ) {
        return AI_NO_CREDITS;
    }
    if (msg.includes('billing') || msg.includes('quota')) {
        return AI_NO_CREDITS;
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

const isRetryableWithFallback = (error) => {
    const status = error?.status;
    const msg = (error?.message || '').toLowerCase();
    return (
        status === 429 ||
        (status >= 500 && status < 600) ||
        msg.includes('rate_limit') ||
        msg.includes('too many requests') ||
        msg.includes('insufficient_quota') ||
        msg.includes('quota') ||
        msg.includes('timeout') ||
        msg.includes('etimedout') ||
        msg.includes('econnreset')
    );
};

const callGeminiFallback = async ({ messages, temperature = 0.3, jsonMode = false }) => {
    const geminiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, '');
    if (!geminiKey) return null;

    const genAI = new GoogleGenerativeAI(geminiKey);
    const systemMsg = messages.find((m) => m.role === 'system');
    const model = genAI.getGenerativeModel({
        model: 'gemini-2.0-flash',
        ...(systemMsg ? { systemInstruction: String(systemMsg.content || '') } : {}),
        generationConfig: {
            temperature,
            ...(jsonMode ? { responseMimeType: 'application/json' } : {})
        }
    });

    const contents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => {
            const role = m.role === 'assistant' ? 'model' : 'user';
            if (Array.isArray(m.content)) {
                const parts = m.content.map((part) => {
                    if (part?.type === 'image_url' && part.image_url?.url) {
                        const match = /^data:([^;]+);base64,(.+)$/.exec(part.image_url.url);
                        if (match) {
                            return { inlineData: { mimeType: match[1], data: match[2] } };
                        }
                    }
                    return { text: String(part?.text || '') };
                });
                return { role, parts };
            }
            return { role, parts: [{ text: String(m.content || '') }] };
        });

    const result = await model.generateContent({ contents });
    const text = result.response?.text?.() || '';
    if (!text) throw new Error('Empty Gemini response');
    return {
        choices: [{ message: { content: text } }],
        usage: null,
        provider: 'gemini'
    };
};

/**
 * The gpt-5.5 / gpt-6 generation are reasoning models. They reject
 * `temperature` outright (HTTP 400) and spend part of `max_completion_tokens`
 * thinking before they answer — so a budget sized for the old models returns an
 * empty body (every token eaten by reasoning), which then fails JSON parsing.
 */
export const isReasoningModel = (model = '') =>
    /^(o[1-9]\d*|gpt-5\.(?:[5-9]|[6-9]\d*)|gpt-[6-9])/.test(String(model));

/** Reasoning needs headroom: thinking is billed against the same budget. */
const reasoningBudget = (maxTokens) => Math.max(Number(maxTokens) * 4, 4000);

/**
 * Builds a `chat.completions` payload the given model will actually accept.
 *
 * `max_tokens` and `temperature` are rejected with HTTP 400 by the newer
 * models, and `max_completion_tokens` is accepted by every model from gpt-4o
 * onwards — so always send that, and only send `temperature` when supported.
 * Every direct `openai.chat.completions.create` call must go through this.
 */
export const chatParams = ({ model, temperature, max_tokens, ...rest }) => {
    const reasoning = isReasoningModel(model);
    const budget = max_tokens === undefined
        ? undefined
        : reasoning ? reasoningBudget(max_tokens) : max_tokens;
    return {
        model,
        ...rest,
        ...(budget === undefined ? {} : { max_completion_tokens: budget }),
        ...(reasoning || temperature === undefined ? {} : { temperature }),
    };
};

/**
 * Runs an OpenAI chat completion (defaulting to the fast model) and
 * automatically falls back to Gemini if OpenAI is busy/rate-limited or times out.
 */
export const createChatCompletionWithFallback = async ({
    messages,
    model = OPENAI_MODEL,
    temperature = 0.3,
    max_tokens = 1200,
    response_format
}) => {
    try {
        const openai = getOpenAIClient();
        const startedAt = Date.now();
        const completion = await openai.chat.completions.create(chatParams({
            model,
            messages,
            temperature,
            max_tokens,
            ...(response_format ? { response_format } : {})
        }));
        // Shows which model actually served the request, where patient-visible
        // latency is going, and (with in=/tot=) exactly what it cost in tokens —
        // input dwarfs output here because the system prompt alone is ~5k tokens.
        console.log(`[AI] ${model} ${Date.now() - startedAt}ms in=${completion?.usage?.prompt_tokens ?? '?'} out=${completion?.usage?.completion_tokens ?? '?'} tot=${completion?.usage?.total_tokens ?? '?'}`);
        return completion;
    } catch (openAiError) {
        if (isRetryableWithFallback(openAiError) || openAiError?.code === 'MISSING_API_KEY') {
            try {
                const fallback = await callGeminiFallback({
                    messages,
                    temperature,
                    jsonMode: response_format?.type === 'json_object'
                });
                if (fallback) {
                    console.warn(`[AI] OpenAI unavailable (${openAiError.message}); served via Gemini fallback.`);
                    return fallback;
                }
            } catch (geminiError) {
                console.error('[AI] Gemini fallback failed:', geminiError?.message || geminiError);
            }
        }
        throw openAiError;
    }
};
