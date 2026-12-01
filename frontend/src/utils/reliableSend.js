import api from './api';

/** A random ID for one outgoing message, created on this device. */
export const newClientMessageId = () => {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => (b % 36).toString(36)).join('');
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const isTemporary = (err) => {
    const status = err?.status;
    // No status = the request never got an answer (offline, server down).
    return status === undefined || status === null || status === 0 || status === 429 || status >= 500;
};

/**
 * WhatsApp-style reliable send: the message carries its own ID, so it can be
 * retried safely — the server keeps one copy no matter how many times it
 * arrives. Temporary failures (offline, server restarting) are retried with
 * backoff; a real refusal (e.g. chat closed) is thrown at once.
 *
 * `onRetrying(attempt)` lets the screen show "Waiting for connection…".
 */
export const sendReliably = async (path, makeBody, { onRetrying, clientMessageId = newClientMessageId() } = {}) => {
    const delays = [1000, 2000, 4000, 8000, 15000, 30000];
    for (let attempt = 0; ; attempt++) {
        try {
            return await api(path, { method: 'POST', body: makeBody(clientMessageId) });
        } catch (err) {
            if (!isTemporary(err) || attempt >= delays.length) throw err;
            onRetrying?.(attempt + 1);
            await sleep(delays[attempt]);
        }
    }
};
