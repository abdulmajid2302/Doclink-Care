// ── AI chat history (localStorage) ──
// Every AI conversation is saved on the device, per account, so the patient
// can reopen past chats from the sidebar. Plain text only — no images or
// analysis payloads — keeps the list light and the UI simple.

const MAX_SESSIONS = 15;
const MAX_MESSAGES = 60;

const storageKey = () => {
    try {
        const p = JSON.parse(localStorage.getItem('patientData') || 'null');
        return `doclink:ai-chats:${p?._id || 'guest'}`;
    } catch {
        return 'doclink:ai-chats:guest';
    }
};

const readAll = () => {
    try {
        const list = JSON.parse(localStorage.getItem(storageKey()) || '[]');
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
};

const writeAll = (list) => {
    try {
        localStorage.setItem(storageKey(), JSON.stringify(list));
    } catch {
        // Storage full — drop the oldest chats and retry once.
        try {
            localStorage.setItem(storageKey(), JSON.stringify(list.slice(0, Math.max(1, Math.floor(list.length / 2)))));
        } catch { /* give up quietly; chat still works */ }
    }
};

/** Newest first. */
export const loadChats = () => readAll().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

/** The chat to continue when the modal re-opens (newest first), or null. */
export const lastChat = () => loadChats()[0] || null;

export const newSessionId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Insert or replace one conversation; keeps the newest MAX_SESSIONS. */
export const saveSession = ({ id, title, messages }) => {
    if (!id || !Array.isArray(messages) || messages.length === 0) return;
    const clean = messages
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-MAX_MESSAGES)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }));
    if (!clean.some((m) => m.role === 'user')) return; // greeting-only chat is not history
    const list = readAll().filter((c) => c && c.id !== id);
    list.push({
        id,
        title: String(title || clean.find((m) => m.role === 'user')?.content || 'Chat').replace(/\s+/g, ' ').slice(0, 70),
        updatedAt: Date.now(),
        messages: clean,
    });
    list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    writeAll(list.slice(0, MAX_SESSIONS));
};

export const deleteSession = (id) => writeAll(readAll().filter((c) => c && c.id !== id));

export const clearAllChats = () => {
    try { localStorage.removeItem(storageKey()); } catch { /* ignore */ }
};
