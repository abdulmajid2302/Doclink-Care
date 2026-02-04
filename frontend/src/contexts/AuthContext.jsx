import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

// -----------------------------------------------------------------------------
// Auth Context & Hook
// -----------------------------------------------------------------------------
const AuthContext = createContext();

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return ctx;
};

// -----------------------------------------------------------------------------
// Provider
// -----------------------------------------------------------------------------
export const AuthProvider = ({ children }) => {
    // user state
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Load persisted session on mount
    useEffect(() => {
        const fetchProfile = async () => {
            const token = localStorage.getItem('token');
            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const res = await api('/api/doctor/profile'); // adjust endpoint if needed for patient
                if (res.success) {
                    setUser(res.data);
                } else {
                    localStorage.removeItem('token');
                    localStorage.removeItem('doctorData');
                }
            } catch (err) {
                console.warn('AuthProvider: Token invalid', err);
                localStorage.removeItem('token');
                localStorage.removeItem('doctorData');
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    // Login helper
    const login = async (email, password) => {
        const res = await api('/api/doctor/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
        if (res.success) {
            localStorage.setItem('token', res.token);
            setUser(res.data);
        }
        return res;
    };

    // Logout helper
    const logout = async () => {
        try {
            // Optional: Call backend to invalidate token if blacklist allows
            api('/api/doctor/logout', { method: 'POST' });
            setUser(null);
            localStorage.removeItem('token');
            localStorage.removeItem('doctorData');
        } catch (err) {
            console.error('Logout failed', err);
        }
    };

    const value = {
        user,
        setUser,
        loading,
        login,
        logout,
        isAuthenticated: !!user
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
