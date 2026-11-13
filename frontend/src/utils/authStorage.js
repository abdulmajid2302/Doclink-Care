import { clearPatientPopupSession } from './patientPopupState';

const AUTH_DATA_KEYS = ['patientData', 'doctorData', 'adminData', 'assistantData'];

export const getStorageKeyForRole = (role) => {
    if (role === 'doctor') return 'doctorData';
    if (role === 'admin') return 'adminData';
    if (role === 'assistant') return 'assistantData';
    return 'patientData';
};

export const getTokenRole = (token) => {
    if (!token) return null;
    try {
        const base64 = token.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
        if (!base64) return null;
        const payload = JSON.parse(atob(base64));
        return payload.role || null;
    } catch {
        return null;
    }
};

const DEVICE_KEY = 'doclink_device_id';

/**
 * A random ID for this browser, kept across sign-outs. The server uses it to
 * recognise devices that already passed the emailed new-device check.
 */
export const getDeviceId = () => {
    try {
        const existing = localStorage.getItem(DEVICE_KEY);
        if (existing && /^[A-Za-z0-9_-]{16,128}$/.test(existing)) return existing;
        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);
        const id = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        localStorage.setItem(DEVICE_KEY, id);
        return id;
    } catch {
        return '';
    }
};

/** Rolling session: store the fresh token the server sent back. */
export const replaceAuthToken = (token) => {
    if (token && sessionStorage.getItem('token')) sessionStorage.setItem('token', token);
};

const readToken = () =>
    sessionStorage.getItem('token') || localStorage.getItem('token') || null;

export const getAuthToken = () => readToken();

export const clearAuthStorage = () => {
    sessionStorage.removeItem('token');
    localStorage.removeItem('token');
    localStorage.removeItem('authRole');
    AUTH_DATA_KEYS.forEach((key) => localStorage.removeItem(key));
    clearPatientPopupSession();
};

/**
 * Persist session metadata. JWT also lives in an HttpOnly cookie (XSS-resistant).
 * A copy is kept in sessionStorage only for Socket.IO / Bearer fallback (tab-scoped).
 */
export const setAuthSession = (role, token, userData) => {
    clearAuthStorage();
    if (token) {
        sessionStorage.setItem('token', token);
    }
    if (role) {
        localStorage.setItem('authRole', role);
    }
    const storageKey = getStorageKeyForRole(role);
    localStorage.setItem(
        storageKey,
        JSON.stringify({
            ...userData,
            role,
            isAuthenticated: true
        })
    );
};

export const getStoredAuth = () => {
    const token = readToken();
    const role = getTokenRole(token) || localStorage.getItem('authRole') || null;

    if (!role) {
        return { token: null, role: null, user: null };
    }

    const storageKey = getStorageKeyForRole(role);
    const raw = localStorage.getItem(storageKey);

    if (!raw) {
        return { token, role, user: null };
    }

    try {
        return { token, role, user: JSON.parse(raw) };
    } catch {
        return { token, role, user: null };
    }
};
