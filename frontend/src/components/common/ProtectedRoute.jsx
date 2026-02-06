import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    const { user, role, loading, isAuthenticated } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-slate-950">
                <div className="relative">
                    <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                    <Loader2 className="w-6 h-6 text-blue-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>
                <p className="mt-4 text-xs font-black text-gray-400 uppercase tracking-widest animate-pulse">Verifying Identity</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        // Determine login path based on intended destination
        let loginPath = '/role-selection';
        if (location.pathname.startsWith('/patient')) loginPath = '/patient/login';
        if (location.pathname.startsWith('/doctor')) loginPath = '/doctor/login';
        if (location.pathname.startsWith('/admin')) loginPath = '/admin/login';

        return <Navigate to={loginPath} state={{ from: location }} replace />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
        // Redirect to a default page for their role if they try to access something else
        if (role === 'patient') return <Navigate to="/patient" replace />;
        if (role === 'doctor') return <Navigate to="/doctor/home" replace />;
        if (role === 'admin') return <Navigate to="/admin/dashboard" replace />;

        return <Navigate to="/role-selection" replace />;
    }

    return children;
};

export default ProtectedRoute;
