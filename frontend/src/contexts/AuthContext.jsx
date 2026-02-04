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

            // Determine endpoint based on stored role data
            let endpoint = '/api/doctor/profile';
            if (localStorage.getItem('patientData')) {
                endpoint = '/api/patient/profile';
            } else if (localStorage.getItem('adminData')) {
                endpoint = '/api/admin/me';
            }

            try {
                const res = await api(endpoint);
                if (res.success) {
                    setUser(res.data);
                } else {
                    // Only clear if we actually failed to validate
                    // But maybe the token is valid for another role? 
                    // No, if we have 'patientData' but token is invalid for patient, we should clear.
                    localStorage.removeItem('token');
                    localStorage.removeItem('doctorData');
                    localStorage.removeItem('patientData');
                    localStorage.removeItem('adminData');
                }
            } catch (err) {
                console.warn('AuthProvider: Token invalid', err);
                localStorage.removeItem('token');
                localStorage.removeItem('doctorData');
                localStorage.removeItem('patientData');
                localStorage.removeItem('adminData');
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
