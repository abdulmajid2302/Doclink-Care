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

import { clearPatientPopupSession } from './patientPopupState';

export const clearAuthStorage = () => {
    localStorage.removeItem('token');
    AUTH_DATA_KEYS.forEach((key) => localStorage.removeItem(key));
    clearPatientPopupSession();
};

export const setAuthSession = (role, token, userData) => {
    clearAuthStorage();
    if (token) {
        localStorage.setItem('token', token);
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
    const token = localStorage.getItem('token');
    const role = getTokenRole(token);

    if (!token || !role) {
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
