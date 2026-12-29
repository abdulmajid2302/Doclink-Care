import jwt from 'jsonwebtoken';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';
import Admin from '../Models/Admin.js';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import { findActiveSessionByJti, touchSession, getClientIp, isSessionIdle, rotateSessionToken, revokeSessionByJti } from '../utils/sessionService.js';
import AuthSession from '../Models/AuthSession.js';
import { getTokenFromRequest, clearAuthCookies, setTokenCookie } from '../utils/authCookies.js';

export const requireAuth = async (req, res, next) => {
    const token = getTokenFromRequest(req);

    if (!token) {
        return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

        // Session tracking: tokens with jti must not be revoked
        if (decoded.jti) {
            let session = await findActiveSessionByJti(decoded.jti);
            if (!session) {
                const existing = await AuthSession.findOne({ jti: decoded.jti }).lean();
                if (existing?.revokedAt) {
                    clearAuthCookies(res);
                    return res.status(401).json({
                        success: false,
                        message: 'Session expired or signed out. Please sign in again.',
                        code: 'SESSION_REVOKED'
                    });
                }
                // Self-heal if token is valid but session row was never written
                try {
                    session = await AuthSession.create({
                        userId: decoded.userId,
                        role: decoded.role,
                        jti: decoded.jti,
                        deviceLabel: 'Web browser',
                        userAgent: String(req.headers['user-agent'] || '').slice(0, 400),
                        ip: getClientIp(req),
                        lastActiveAt: new Date(),
                        expiresAt: decoded.exp
                            ? new Date(decoded.exp * 1000)
                            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                        revokedAt: null
                    });
                } catch {
                    session = await findActiveSessionByJti(decoded.jti);
                }
            }
            if (!session) {
                clearAuthCookies(res);
                return res.status(401).json({
                    success: false,
                    message: 'Session expired or signed out. Please sign in again.',
                    code: 'SESSION_REVOKED'
                });
            }
            // Server-side idle timeout: no request for too long ends the session.
            if (isSessionIdle(session)) {
                await revokeSessionByJti(decoded.jti);
                clearAuthCookies(res);
                return res.status(401).json({
                    success: false,
                    message: 'You were signed out after 1 hour of inactivity. Please sign in again.',
                    code: 'SESSION_IDLE'
                });
            }
            req.tokenJti = decoded.jti;
            req.authSessionId = session._id;
            touchSession(decoded.jti);

            // Rolling session: swap an older token for a fresh one.
            try {
                const fresh = await rotateSessionToken(req, decoded, session);
                if (fresh) {
                    res.setHeader('X-Auth-Token', fresh);
                    setTokenCookie(res, fresh);
                    req.tokenJti = jwt.decode(fresh)?.jti || req.tokenJti;
                }
            } catch (rotationError) {
                console.error('[requireAuth] token rotation failed:', rotationError.message);
            }
        }

        // Determine model based on role attached to token
        if (decoded.role === 'doctor') {
            req.user = await Doctor.findById(decoded.userId).select('-password');
        } else if (decoded.role === 'admin') {
            req.user = await Admin.findById(decoded.userId).select('-password');
            if (req.user?.mfaEnabled && !decoded.mfaVerified) {
                clearAuthCookies(res);
                return res.status(401).json({
                    success: false,
                    message: 'MFA verification required. Please sign in again with your authenticator code.',
                    code: 'MFA_REQUIRED'
                });
            }
        } else if (decoded.role === 'assistant') {
            req.user = await ClinicAssistant.findById(decoded.userId).select('-password');
            if (req.user && !req.user.isActive) {
                return res.status(403).json({ success: false, message: 'Assistant account is inactive' });
            }
        } else {
            req.user = await Patient.findById(decoded.userId).select('-password');
        }

        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
        }

        // Check if account has been deleted by admin
        if (req.user.isDeleted) {
            return res.status(403).json({
                success: false,
                message: 'This account has been permanently removed by an administrator.',
                deleted: true
            });
        }

        // Check if account is suspended
        if (req.user.isSuspended) {
            return res.status(403).json({ success: false, message: 'Your account has been suspended. Please contact admin.', suspended: true });
        }

        req.userRole = decoded.role;
        // A genuinely verified identity. The AI endpoints read this to tell a
        // signed-in patient from an anonymous visitor (requireAuthIfPresent).
        req.isGuest = false;
        return next();
    } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
            console.error('[requireAuth]', err.message);
        }
        clearAuthCookies(res);
        return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
};

/**
 * Verifies the session when a token is present, and lets guests through when
 * none is. The AI endpoints use this: they must stay usable without a login
 * (the free questions), but a token that IS sent has to be genuinely valid.
 *
 * An invalid or revoked token fails loudly instead of quietly downgrading to
 * the guest path — otherwise sending a junk string would bypass verification.
 */
export const requireAuthIfPresent = async (req, res, next) => {
    const token = getTokenFromRequest(req);
    if (!token) {
        req.isGuest = true;
        return next();
    }
    return requireAuth(req, res, next);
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

/** Clinic staff: the doctor or one of the doctor's clinic assistants. */
export const requireClinicStaff = async (req, res, next) => {
    const role = req.userRole || req.user?.role;
    if (req.user && (role === 'doctor' || role === 'assistant')) {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Access denied. Clinic staff privileges required.' });
    }
};

export const requireAssistant = async (req, res, next) => {
    if (req.user && (req.userRole === 'assistant' || req.user.role === 'assistant')) {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Access denied. Clinic assistant privileges required.' });
    }
};
