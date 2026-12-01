import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import Patient from '../Models/Patient.js';
import Appointment from '../Models/Appointment.js';
import ChatThread from '../Models/ChatThread.js';
import ChatMessage from '../Models/ChatMessage.js';
import HealthQuestion from '../Models/HealthQuestion.js';
import QuestionAnswer from '../Models/QuestionAnswer.js';
import TrustedDevice from '../Models/TrustedDevice.js';
import { revokeAllSessionsForUser } from '../utils/sessionService.js';
import { recordAudit } from '../utils/auditLog.js';
import { revokeAppleAuthorization } from '../utils/appleAuth.js';

/** What deleting an account removes and what stays (shown to the patient too). */
export const DELETION_SUMMARY = {
    removed: ['profile details', 'upcoming and cancelled appointments', 'chats with doctors', 'questions asked to doctors', 'signed-in devices'],
    kept: ['completed visit records held by your doctor (medical records)'],
};

/**
 * DELETE /api/patient/account — a patient deletes their own account.
 * Body: { confirm: "DELETE", password?, appleAuthorizationCode? }.
 * Accounts with a password must send it; Google and Apple accounts confirm
 * with the word alone. Apple accounts also send a fresh authorization code so
 * we can revoke DocLink's Apple access, as Apple requires.
 */
export const deleteMyPatientAccount = async (req, res) => {
    try {
        const patient = await Patient.findById(req.user?._id);
        if (!patient || patient.isDeleted) {
            return res.status(404).json({ success: false, message: 'Account not found.' });
        }
        if (String(req.body?.confirm || '').trim().toUpperCase() !== 'DELETE') {
            return res.status(400).json({ success: false, message: 'Type DELETE to confirm.', field: 'confirm' });
        }
        if (!patient.googleId && !patient.appleId) {
            const password = typeof req.body?.password === 'string' ? req.body.password : '';
            const ok = password && patient.password && (await bcrypt.compare(password, patient.password));
            if (!ok) {
                return res.status(401).json({ success: false, message: 'Password is incorrect.', field: 'password' });
            }
        }

        const id = patient._id;
        const stamp = Date.now();

        // Appointments that have not happened are removed; completed visits
        // stay with the doctor as medical records.
        await Appointment.deleteMany({ patientId: id, status: { $ne: 'completed' } });

        const threads = await ChatThread.find({ patientId: id }).select('_id').lean();
        if (threads.length) {
            await ChatMessage.deleteMany({ threadId: { $in: threads.map((t) => t._id) } });
            await ChatThread.deleteMany({ patientId: id });
        }
        const questions = await HealthQuestion.find({ patientId: id }).select('_id').lean();
        if (questions.length) {
            await QuestionAnswer.deleteMany({ questionId: { $in: questions.map((q) => q._id) } });
            await HealthQuestion.deleteMany({ patientId: id });
        }
        if (patient.appleId) {
            const revoked = await revokeAppleAuthorization(req.body?.appleAuthorizationCode);
            await recordAudit({ action: 'patient.apple_revoke', success: revoked, actorId: id, actorRole: 'patient', req });
        }
        await TrustedDevice.deleteMany({ userId: id, role: 'patient' });
        await revokeAllSessionsForUser(id, 'patient');

        // Personal details are wiped; the email and phone are freed.
        await Patient.findByIdAndUpdate(id, {
            $set: {
                name: 'Deleted user',
                email: patient.email.replace('@', `_deleted_${stamp}@`),
                phone: patient.phone ? `${patient.phone}_del_${stamp}` : undefined,
                password: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10),
                isDeleted: true,
                deletedAt: new Date(),
                role: 'deleted_patient',
                isSuspended: true,
            },
            $unset: { dateOfBirth: 1, gender: 1, bloodGroup: 1, profileImage: 1, profilePicture: 1, googleId: 1, appleId: 1, otp: 1, otpExpiry: 1 },
        }, { runValidators: false });

        await recordAudit({ action: 'patient.self_deleted', actorId: id, actorRole: 'patient', targetType: 'Patient', targetId: id, req });

        return res.json({ success: true, message: 'Your account has been deleted.', data: DELETION_SUMMARY });
    } catch (error) {
        console.error('Self delete error:', error?.message || error);
        return res.status(500).json({ success: false, message: 'Could not delete the account. Please try again.' });
    }
};
