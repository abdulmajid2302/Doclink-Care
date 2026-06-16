import jwt from 'jsonwebtoken';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';
import Admin from '../Models/Admin.js';
import ClinicAssistant from '../Models/ClinicAssistant.js';

export const requireAuth = async (req, res, next) => {
    let token;

    // Extract token from Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        console.log('❌ [AUTH] No token provided');
        return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }

    try {
        console.log('🔐 [AUTH] Verifying token...');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('✅ [AUTH] Token valid for:', decoded.role, 'ID:', decoded.userId);

        // Determine model based on role attached to token
        if (decoded.role === 'doctor') {
            req.user = await Doctor.findById(decoded.userId).select('-password');
        } else if (decoded.role === 'admin') {
            req.user = await Admin.findById(decoded.userId).select('-password');
        } else if (decoded.role === 'assistant') {
            req.user = await ClinicAssistant.findById(decoded.userId).select('-password');
            if (req.user && !req.user.isActive) {
                return res.status(403).json({ success: false, message: 'Assistant account is inactive' });
            }
        } else {
            req.user = await Patient.findById(decoded.userId).select('-password');
        }

        if (!req.user) {
            console.log('❌ [AUTH] User not found in database');
            return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
        }

        // Check if account has been deleted by admin
        if (req.user.isDeleted) {
            console.log('🚫 [AUTH] Account permanently deleted, blocking access:', req.user.email);
            return res.status(403).json({
                success: false,
                message: 'This account has been permanently removed by an administrator.',
                deleted: true
            });
        }

        // Check if account is suspended
        if (req.user.isSuspended) {
            console.log('🚫 [AUTH] Account suspended:', req.user.email);
            return res.status(403).json({ success: false, message: 'Your account has been suspended. Please contact admin.', suspended: true });
        }

        console.log('✅ [AUTH] User authenticated:', req.user.email);
        req.userRole = decoded.role;
        return next();
    } catch (error) {
        console.error('❌ [AUTH] Token verification failed:', error.message);
        return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
};

export const requireAdmin = async (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Not authorized as an admin' });
    }
};

export const requireDoctor = async (req, res, next) => {
    if (req.user && (req.userRole === 'doctor' || req.user.role === 'doctor')) {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Access denied. Doctor privileges required.' });
    }
};

export const requirePatient = async (req, res, next) => {
    if (req.user && (req.userRole === 'patient' || req.user.role === 'patient')) {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Access denied. Patient privileges required.' });
    }
};

export const requireAssistant = async (req, res, next) => {
    if (req.user && (req.userRole === 'assistant' || req.user.role === 'assistant')) {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Access denied. Clinic assistant privileges required.' });
    }
};
