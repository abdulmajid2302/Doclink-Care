// ── AI chat history (encrypted, device-only) ──
// Every conversation is kept on the device only — no copy is ever sent to the
// server. Because these messages contain symptoms and other health details they
// are stored as AES-GCM ciphertext rather than plain JSON.
//
// The key is derived from the signed-in account id, and an account id is only
// reachable while a session exists: signing out deletes `patientData`, which
// takes the key with it, so the same browser can no longer open what was
// written. Signing the same patient back in rebuilds the key and the history
// returns — which is the behaviour we want, and the reason the key is NOT the
// session token: the server issues a different token on every login, so a
// token-derived key would lock patients out of their own history for good.
//
// Reads are served from an in-memory mirror so callers stay synchronous; the
// mirror is filled by hydrateChats(), which the modal awaits on mount.

import { getAuthToken } from './authStorage';

const MAX_SESSIONS = 15;
const MAX_MESSAGES = 60;
const STORE_VERSION = 1;
const PBKDF2_ITERATIONS = 150000;
const SALT = 'doclink.ai-chats.v1';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/** True when this browser can actually encrypt (secure context: HTTPS/localhost). */
const cryptoAvailable = () => typeof crypto !== 'undefined' && Boolean(crypto?.subtle);

/**
 * The account this store may be opened for, or null when nobody is signed in.
 * Both halves are required on purpose: a session token alone would still let a
 * leftover `patientData` open the history, and the record alone would let a
 * page read conversations after the session ended.
 */
const accountKey = () => {
    if (!getAuthToken()) return null;
    try {
        const p = JSON.parse(localStorage.getItem('patientData') || 'null');
        return p?._id || null;
    } catch {
        return null;
    }
};

/** Signed-out traffic always lands on the guest slot, never on a patient's. */
const storageKey = () => `doclink:ai-chats:${accountKey() || 'guest'}`;

// ── byte <-> base64 (chunked: spread would blow the stack on large buffers) ──
const toB64 = (bytes) => {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
};
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const deriveKey = async (account) => {
    const base = await crypto.subtle.importKey('raw', textEncoder.encode(account), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: textEncoder.encode(SALT), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
        base,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
    );
};

/** Serialise the mirror to ciphertext, or null when there is no key to use. */
const seal = async (chats) => {
    const account = accountKey();
    if (!account || !cryptoAvailable()) return null;
    const key = await deriveKey(account);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, textEncoder.encode(JSON.stringify(chats)));
    return JSON.stringify({ v: STORE_VERSION, iv: toB64(iv), data: toB64(new Uint8Array(body)) });
};

/** Decrypt a stored blob for `account`. Throws when the key does not match. */
const unseal = async (raw, account) => {
    const box = JSON.parse(raw);
    const key = await deriveKey(account);
    const plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromB64(box.iv) },
        key,
        fromB64(box.data),
    );
    return JSON.parse(textDecoder.decode(plain));
};

// ── in-memory mirror ──
const mirror = { chats: [], hydrated: false, pending: [] };
let hydratePromise = null;
let hydratedStamp = null;
let unlockFailed = false;

/**
 * Who the mirror was opened for. It must change when the patient signs out or
 * somebody else signs in: otherwise the earlier conversation — already
 * decrypted and still sitting in memory — would be handed straight to whoever
 * is at this browser next, which is exactly the exposure we removed.
 */
const stamp = () => `${storageKey()}::${accountKey() ? 'in' : 'out'}`;

/** Set a blob aside instead of letting the next save overwrite it. */
const preserveLocked = (raw) => {
    try { localStorage.setItem(`${storageKey()}:locked`, raw); } catch { /* best effort */ }
    unlockFailed = true;
};

/** Persist the mirror. Never runs while signed out — that would move data to the guest slot. */
const flush = async () => {
    if (!mirror.hydrated) return;
    const sealed = await seal(mirror.chats);
    if (sealed === null) return;
    try {
        localStorage.setItem(storageKey(), sealed);
    } catch {
        // Storage full — drop the oldest chats and retry once.
        try {
            localStorage.setItem(storageKey(), await seal(mirror.chats.slice(0, Math.max(1, Math.floor(mirror.chats.length / 2)))));
        } catch { /* give up quietly; chat still works */ }
    }
};

/**
 * Load and decrypt the stored chats. Safe to call repeatedly, and re-runs
 * whenever the signed-in account changes. A blob that cannot be opened is left
 * untouched on disk so nothing is destroyed — unlockFailed tells the UI to say
 * so instead of pretending the list is empty.
 */
export const hydrateChats = () => {
    const next = stamp();
    if (hydratePromise && hydratedStamp === next) return hydratePromise;

    // The account changed. Throw away everything decrypted for the previous
    // one before reading again — this is what stops a signed-out browser from
    // showing the last patient's thread.
    hydratedStamp = next;
    hydratePromise = null;
    mirror.chats = [];
    mirror.pending = [];
    mirror.hydrated = false;
    unlockFailed = false;

    hydratePromise = (async () => {
        const raw = localStorage.getItem(storageKey());
        const account = accountKey();
        if (raw) {
            let parsed = null;
            try { parsed = JSON.parse(raw); } catch { parsed = null; }

            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.v === STORE_VERSION) {
                if (!account) {
                    // Ciphertext is here but nobody is signed in: keep it exactly
                    // as it is, it belongs to the patient who wrote it.
                    unlockFailed = true;
                } else {
                    try {
                        mirror.chats = (await unseal(raw, account)) || [];
                    } catch {
                        // Wrong key (a different account, or a format we cannot
                        // open). Preserve rather than destroy.
                        mirror.chats = [];
                        preserveLocked(raw);
                    }
                }
            } else if (Array.isArray(parsed)) {
                // Written before encryption existed. We are signed in, so we
                // hold the key: adopt it and rewrite it sealed below.
                mirror.chats = parsed;
                mirror.hydrated = true;
                await flush();
            } else if (parsed && typeof parsed === 'object' && parsed.v) {
                // A different store version — unreadable here, but not ours to
                // throw away.
                preserveLocked(raw);
            } else {
                // Corrupt beyond repair: start clean.
                mirror.chats = [];
            }
        }
        mirror.hydrated = true;

        // A preserved blob from an earlier failed unlock still counts as locked,
        // so the UI keeps offering a way out instead of hiding it.
        try {
            if (localStorage.getItem(`${storageKey()}:locked`)) unlockFailed = true;
        } catch { /* ignore */ }

        // Anything that arrived before hydration is replayed on top now.
        if (mirror.pending.length) {
            const ops = mirror.pending;
            mirror.pending = [];
            for (const op of ops) op();
            await flush();
        }
        return mirror.chats;
    })();
    return hydratePromise;
};

/** True when stored chats exist but could not be opened with this session. */
export const chatsLocked = () => unlockFailed;

/** Newest first. */
export const loadChats = () => [...mirror.chats].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

/** The chat to continue when the modal re-opens (newest first), or null. */
export const lastChat = () => loadChats()[0] || null;

export const newSessionId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const runOrQueue = (op) => {
    if (!mirror.hydrated) {
        mirror.pending.push(op);
        return;
    }
    op();
    void flush();
};

/** Insert or replace one conversation; keeps the newest MAX_SESSIONS. */
export const saveSession = ({ id, title, messages }) => {
    if (!id || !Array.isArray(messages) || messages.length === 0) return;
    const clean = messages
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-MAX_MESSAGES)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }));
    if (!clean.some((m) => m.role === 'user')) return; // greeting-only chat is not history
    const title2 = String(title || clean.find((m) => m.role === 'user')?.content || 'Chat').replace(/\s+/g, ' ').slice(0, 70);

    runOrQueue(() => {
        const list = mirror.chats.filter((c) => c && c.id !== id);
        list.push({ id, title: title2, updatedAt: Date.now(), messages: clean });
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        mirror.chats = list.slice(0, MAX_SESSIONS);
    });
};

export const deleteSession = (id) =>
    runOrQueue(() => {
        mirror.chats = mirror.chats.filter((c) => c && c.id !== id);
    });

export const clearAllChats = () => {
    mirror.chats = [];
    mirror.pending = [];
    unlockFailed = false;
    try {
        localStorage.removeItem(storageKey());
        localStorage.removeItem(`${storageKey()}:locked`);
    } catch { /* ignore */ }
};
