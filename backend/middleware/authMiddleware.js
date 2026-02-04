
import jwt from 'jsonwebtoken';
import Doctor from '../Models/Doctor.js';
import User from '../Models/user.js';

export const requireAuth = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // determine model based on role attached to token
            if (decoded.role === 'doctor') {
                req.user = await Doctor.findById(decoded.userId).select('-password');
            } else {
                req.user = await User.findById(decoded.userId).select('-password');
            }

            // Fallback: If user not found in expected model (e.g. role mismatch or deleted), try the other.
            // Actually, let's keep it strict. 

            if (!req.user) {
                return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
            }

            req.userRole = decoded.role;
            next();
        } catch (error) {
            console.error(error);
            res.status(401).json({ success: false, message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }
};

export const requireAdmin = async (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Not authorized as an admin' });
    }
};
