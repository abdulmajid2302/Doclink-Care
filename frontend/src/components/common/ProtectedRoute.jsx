import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import { ADMIN_PATH } from "../../utils/config";
import { getStoredAuth } from '../../utils/authStorage';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    const { user, role, loading, isAuthenticated } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-[#f8fafc] dark:bg-slate-950 transition-colors duration-500">
                <div className="relative">
                    <div className="w-24 h-24 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl flex items-center justify-center border border-slate-100 dark:border-slate-800 animate-pulse">
                        <div className="w-12 h-12 bg-[#38b6ff] rounded-xl flex items-center justify-center text-white font-black text-xl">D</div>
                    </div>
                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center">
                        <div className="flex items-center gap-1 mb-2">
                            <div className="w-1.5 h-1.5 bg-[#38b6ff] rounded-full animate-bounce"></div>
                            <div className="w-1.5 h-1.5 bg-[#7ed957] rounded-full animate-bounce [animation-delay:0.2s]"></div>
                            <div className="w-1.5 h-1.5 bg-[#38b6ff] rounded-full animate-bounce [animation-delay:0.4s]"></div>
                        </div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Verifying Access</p>
                    </div>
                </div>
            </div>
        );
    }

    // --- Fallback: check localStorage directly in case AuthContext hasn't settled yet
    // This handles the race condition right after login() sets storage but before
    // React state propagates through AuthContext to this component.
    const resolvedAuthenticated = isAuthenticated || (() => {
        const { token, role: storedRole } = getStoredAuth();
        return !!token && !!storedRole;
    })();

    const resolvedRole = role || (() => {
        const { role: storedRole } = getStoredAuth();
        return storedRole;
    })();

    if (!resolvedAuthenticated) {
        let loginPath = '/patient/login';
        if (location.pathname.startsWith('/doctor')) loginPath = '/doctor/login';
        else if (location.pathname.startsWith('/assistant')) loginPath = '/assistant/login';
        else if (location.pathname.startsWith(ADMIN_PATH)) loginPath = `${ADMIN_PATH}/login`;

        return <Navigate to={loginPath} state={{ from: location }} replace />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(resolvedRole)) {
        // Redirect to a default page for their role if they try to access something else
        if (resolvedRole === 'patient') return <Navigate to="/patient" replace />;
        if (resolvedRole === 'doctor') return <Navigate to="/doctor/home" replace />;
        if (resolvedRole === 'assistant') return <Navigate to="/assistant/home" replace />;
        if (resolvedRole === 'admin') return <Navigate to={`${ADMIN_PATH}/dashboard`} replace />;

        return <Navigate to="/role-selection" replace />;
    }

    return children;
};

export default ProtectedRoute;
