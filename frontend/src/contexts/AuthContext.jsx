import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
import { ADMIN_PATH } from '../utils/config';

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
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);

    // Initial check from localStorage to prevent flash
    useEffect(() => {
        const initAuth = async () => {
            const token = localStorage.getItem('token');
            const patientData = localStorage.getItem('patientData');
            const doctorData = localStorage.getItem('doctorData');
            const adminData = localStorage.getItem('adminData');

            if (!token) {
                setLoading(false);
                return;
            }

            // Set initial state from cache for faster UI response
            try {
                if (patientData) {
                    const parsed = JSON.parse(patientData);
                    setUser(parsed);
                    setRole('patient');
                } else if (doctorData) {
                    const parsed = JSON.parse(doctorData);
                    setUser(parsed);
                    setRole('doctor');
                } else if (adminData) {
                    const parsed = JSON.parse(adminData);
                    setUser(parsed);
                    setRole('admin');
                }
            } catch (e) {
                console.error('Error parsing cached auth data', e);
            }

            // Verify with server
            let endpoint = '';
            if (patientData) endpoint = '/api/patient/profile';
            else if (doctorData) endpoint = '/api/doctor/profile';
            else if (adminData) endpoint = `/api${ADMIN_PATH}/me`;

            if (endpoint) {
                try {
                    const res = await api(endpoint);
                    if (res.success) {
                        setUser(res.data);
                        // Refresh cache
                        if (patientData) {
                            localStorage.setItem('patientData', JSON.stringify({ ...JSON.parse(patientData), ...res.data, isAuthenticated: true }));
                        } else if (doctorData) {
                            localStorage.setItem('doctorData', JSON.stringify({ ...JSON.parse(doctorData), ...res.data, isAuthenticated: true }));
                        }
                    } else {
                        throw new Error('Verification failed');
                    }
                } catch (err) {
                    console.warn('Auth validation failed:', err);
                    logout();
                }
            }
            setLoading(false);
        };
        initAuth();
    }, []);

    // Global Login helper
    const login = (data, userRole) => {
        if (data.token) localStorage.setItem('token', data.token);

        const storageKey = userRole === 'doctor' ? 'doctorData' : userRole === 'admin' ? 'adminData' : 'patientData';
        localStorage.setItem(storageKey, JSON.stringify({ ...data.data, isAuthenticated: true }));

        setUser(data.data);
        setRole(userRole);
    };

    // Global Logout helper
    const logout = (targetRole) => {
        const currentRole = targetRole || role;

        // Clear all possible session data
        localStorage.removeItem('token');
        localStorage.removeItem('patientData');
        localStorage.removeItem('doctorData');
        localStorage.removeItem('adminData');

        setUser(null);
        setRole(null);

        // Optional: call backend logout
        if (currentRole === 'doctor') api('/api/doctor/logout', { method: 'POST' }).catch(() => { });
        if (currentRole === 'patient') api('/api/patient/logout', { method: 'POST' }).catch(() => { });
    };

    const value = {
        user,
        setUser,
        role,
        setRole,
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
