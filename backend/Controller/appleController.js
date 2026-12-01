import crypto from 'crypto';
import Patient from '../Models/Patient.js';
import generateToken from '../utils/generateToken.js';
import { createAuthSession } from '../utils/sessionService.js';
import { recordAudit } from '../utils/auditLog.js';
import { syncAppointmentsToPatient, toSafePatientPayload } from '../utils/patientLinking.js';
import { isAppleConfigured, verifyAppleIdentityToken } from '../utils/appleAuth.js';

const clean = (v, max = 60) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) : '');

/**
 * POST /api/patient/apple-login
 * Body: { identityToken, nonce, givenName?, familyName? }
 *
 * Apple sends the name only the first time a person signs in, so the app
 * passes it along; the email is inside the verified token. It may be an
 * "@privaterelay.appleid.com" address when the person hides their email.
 */
export const appleLogin = async (req, res) => {
    try {
        if (!isAppleConfigured()) {
            return res.status(503).json({ success: false, message: 'Sign in with Apple is not available yet.' });
        }

        let payload;
        try {
            payload = await verifyAppleIdentityToken(req.body?.identityToken, req.body?.nonce);
        } catch (err) {
            await recordAudit({ action: 'patient.apple_login.rejected', success: false, actorRole: 'patient', req, metadata: { reason: err.message } });
            return res.status(401).json({ success: false, message: 'Apple sign-in could not be verified. Please try again.' });
        }

        const appleId = String(payload.sub);
        const email = typeof payload.email === 'string' ? payload.email.toLowerCase().trim() : '';
        const emailVerified = payload.email_verified === true || payload.email_verified === 'true';

        // 1) Someone who signed in with Apple before.
        let user = await Patient.findOne({ appleId, isDeleted: { $ne: true } });

        // 2) An existing account with the same (Apple-verified) email: link it.
        if (!user && email && emailVerified) {
            const existing = await Patient.findOne({ email, isDeleted: { $ne: true } });
            if (existing) {
                if (existing.role !== 'patient') {
                    return res.status(403).json({
                        success: false,
                        message: `This account is registered as a ${existing.role}. Please login via the correct portal.`,
                    });
                }
                existing.appleId = appleId;
                if (!existing.isVerified) existing.isVerified = true;
                // A clinic-created account no longer needs its temporary password.
                if (existing.createdVia === 'clinic_assistant') existing.mustChangePassword = false;
                await existing.save();
                user = existing;
            }
        }

        // 3) A new patient.
        if (!user) {
            if (!email || !emailVerified) {
                return res.status(400).json({
                    success: false,
                    message: 'Apple did not share an email address. Please sign up with your email instead.',
                });
            }
            const name = [clean(req.body?.givenName), clean(req.body?.familyName)].filter(Boolean).join(' ') || 'DocLink patient';
            user = await Patient.create({
                name,
                email,
                password: crypto.randomBytes(24).toString('hex'), // never used; the model hashes it
                role: 'patient',
                isVerified: true,
                appleId,
                createdVia: 'apple',
            });
            await recordAudit({ action: 'patient.apple_signup', actorId: user._id, actorRole: 'patient', req });
        }

        if (user.isSuspended) {
            return res.status(403).json({ success: false, message: 'This account is suspended. Please contact support.' });
        }

        await syncAppointmentsToPatient(user);
        user = await Patient.findById(user._id);

        const token = generateToken(res, user._id, 'patient');
        await createAuthSession(req, token);
        await recordAudit({ action: 'patient.apple_login', actorId: user._id, actorRole: 'patient', req });

        return res.status(200).json({ success: true, token, data: toSafePatientPayload(user) });
    } catch (error) {
        console.error('Apple login error:', error?.message || error);
        return res.status(500).json({ success: false, message: 'Apple sign-in failed. Please try again.' });
    }
};
