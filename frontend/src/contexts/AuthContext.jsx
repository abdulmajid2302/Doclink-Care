import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
import { ADMIN_PATH } from '../utils/config';
import {
    clearAuthStorage,
    getStorageKeyForRole,
    getStoredAuth,
    getTokenRole,
    setAuthSession
} from '../utils/authStorage';
import { resetLogoutGuard } from '../utils/toastMessages';

const AuthContext = createContext();

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return ctx;
};

const getProfileEndpoint = (role) => {
    if (role === 'patient') return '/api/patient/profile';
    if (role === 'doctor') return '/api/doctor/profile';
    if (role === 'admin') return `/api${ADMIN_PATH}/me`;
    if (role === 'assistant') return '/api/clinic/assistant/profile';
    return null;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initAuth = async () => {
            const { token, role: tokenRole, user: cachedUser } = getStoredAuth();
            const roleHint = tokenRole || localStorage.getItem('authRole');

            // Cookie (HttpOnly) and/or session token may authenticate after refresh
            if (!roleHint && !token) {
                setLoading(false);
                return;
            }

            if (cachedUser && roleHint) {
                setUser(cachedUser);
                setRole(roleHint);
            }

            const endpoint = getProfileEndpoint(roleHint);
            if (!endpoint) {
                setLoading(false);
                return;
            }

            try {
                const res = await api(endpoint);
                if (res.success && res.data) {
                    setUser(res.data);
                    setRole(roleHint);
                    const storageKey = getStorageKeyForRole(roleHint);
                    localStorage.setItem(
                        storageKey,
                        JSON.stringify({ ...res.data, role: roleHint, isAuthenticated: true })
                    );
                    localStorage.setItem('authRole', roleHint);
                } else {
                    throw new Error('Verification failed');
                }
            } catch (err) {
                console.warn('Auth validation failed:', err.message);
                if (err.status === 401) {
                    clearAuthStorage();
                    setUser(null);
                    setRole(null);
                }
            } finally {
                setLoading(false);
            }
        };

        initAuth();
    }, []);

    const login = (data, userRole) => {
        const resolvedRole = userRole || getTokenRole(data.token);
        if (!resolvedRole || !data.token) {
            console.error('Login failed: missing token or role');
            return false;
        }

        resetLogoutGuard();
        setAuthSession(resolvedRole, data.token, data.data || {});
        setUser(data.data || {});
        setRole(resolvedRole);

        if (resolvedRole === 'patient') {
            api('/api/patient/profile')
                .then((res) => {
                    if (res.success && res.data) {
                        setUser(res.data);
                        localStorage.setItem(
                            'patientData',
                            JSON.stringify({ ...res.data, role: 'patient', isAuthenticated: true })
                        );
                        window.dispatchEvent(new Event('patientProfileUpdated'));
                    }
                })
                .catch(() => {});
        }

        return true;
    };

    const logout = async (targetRole) => {
        const currentRole = targetRole || role || localStorage.getItem('authRole') || getTokenRole(sessionStorage.getItem('token'));

        try {
            if (currentRole === 'doctor') {
                await api('/api/doctor/logout', { method: 'POST' });
            } else if (currentRole === 'patient') {
                await api('/api/patient/logout', { method: 'POST' });
            } else if (currentRole === 'assistant') {
                await api('/api/clinic/assistant/logout', { method: 'POST' });
            } else if (currentRole === 'admin') {
                await api(`/api${ADMIN_PATH}/logout`, { method: 'POST' });
            }
        } catch {
            // Local logout should still proceed even if API call fails
        }

        clearAuthStorage();
        setUser(null);
        setRole(null);
    };

    const value = {
        user,
        setUser,
        role,
        setRole,
        loading,
        login,
        logout,
        isAuthenticated: !!user && !!role
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
