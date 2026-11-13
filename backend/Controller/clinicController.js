import crypto from 'crypto';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';
import generateToken from '../utils/generateToken.js';
import { createAuthSession, revokeAllSessionsForUser } from '../utils/sessionService.js';
import { recordAudit } from '../utils/auditLog.js';
import { sendSMS, sendAppointmentConfirmationSMS } from '../config/smsService.js';
import { normalizePhone } from '../utils/phoneNormalization.js';
import { generateDoctorSlots, getWeeklyScheduleTemplate, getAllWeeklySchedules, findSlotAvailability } from '../utils/slotEngine.js';
import { docSlotsCache } from '../Controller/patientController.js';
import Appointment from '../Models/Appointment.js';
import { OAuth2Client } from 'google-auth-library';
import { sendPatientCredentialsEmail, sendAppointmentConfirmationEmail, sendCancellationEmail, sendOTPEmail } from '../config/emailService.js';
import { isEmailAllowedForAssistant } from '../utils/emailCheck.js';
import { requireTrustedDevice } from '../utils/deviceTrust.js';
import { findPatientByEmailOrPhone, syncAppointmentsToPatient, mergePatientProfile } from '../utils/patientLinking.js';

/** Only doctors may create assistants; each doctor may have at most this many active accounts. */
export const MAX_ASSISTANTS_PER_DOCTOR = 2;

const FRONTEND_URL = process.env.FRONTEND_URL || 'https://doclink.life';

const getLinkedDoctorId = (req) => {
    if (req.userRole === 'assistant') return req.user.doctorId;
    return req.user._id;
};

/** Patient is linked to this clinic doctor (registered or has appointment history). */
const isPatientLinkedToDoctor = async (patientId, doctorId) => {
    if (!patientId || !doctorId) return false;
    const patient = await Patient.findById(patientId).select('_id registeredByDoctor isDeleted');
    if (!patient || patient.isDeleted) return false;
    if (patient.registeredByDoctor && String(patient.registeredByDoctor) === String(doctorId)) {
        return true;
    }
    const prior = await Appointment.exists({ patientId: patient._id, doctorId });
    return Boolean(prior);
};

const generateTempPassword = () => crypto.randomBytes(4).toString('hex');

const buildPatientEmail = (phone) => {
    const digits = phone.replace(/\D/g, '').slice(-11);
    return `patient${digits}@doclink.app`;
};

const validatePakPhone = (phone) => {
    const phoneTrimmed = phone.trim().replace(/\s/g, '');
    const pkLocalRegex = /^0\d{10}$/;
    const pkIntlRegex = /^\+920?\d{10}$/;
    return pkLocalRegex.test(phoneTrimmed) || pkIntlRegex.test(phoneTrimmed);
};

const getDoctorContext = async (doctorId) => {
    const doctor = await Doctor.findById(doctorId).select('name specialization clinics clinicName visitDuration consultationFee isApproved verificationStatus');
    if (!doctor || !doctor.isApproved || doctor.verificationStatus !== 'approved') {
        return null;
    }
    return doctor;
};

const buildWhatsAppMessage = ({ patientName, clinicName, doctorName, email, tempPassword }) => {
    return (
        `Assalam-o-Alaikum ${patientName}!\n\n` +
        `Your DocLink account has been created at *${clinicName}* (Dr. ${doctorName}).\n\n` +
        `Login here: ${FRONTEND_URL}/patient/login\n` +
        `Email: ${email}\n` +
        `Password: ${tempPassword}\n\n` +
        `Please sign in and update your password. You can also use Google Sign-In with the same email.`
    );
};

const formatWhatsAppLink = (phone, message) => {
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) digits = '92' + digits.slice(1);
    if (!digits.startsWith('92')) digits = '92' + digits;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
};

// ─── Assistant Auth ───────────────────────────────────────────────────────────

export const assistantLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }

        const cleanedEmail = email.toLowerCase().trim();
        const assistant = await ClinicAssistant.findOne({
            email: cleanedEmail,
            isDeleted: { $ne: true }
        });
        // Generic message to prevent account enumeration.
        if (!assistant) {
            await recordAudit({ action: 'assistant.login.failed', success: false, actorRole: 'assistant', actorEmail: cleanedEmail, req, metadata: { reason: 'no_account' } });
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (!assistant.isActive) {
            await recordAudit({ action: 'assistant.login.blocked_inactive', success: false, actorId: assistant._id, actorRole: 'assistant', actorEmail: cleanedEmail, req });
            return res.status(403).json({ success: false, message: 'Your assistant account is deactivated. Please contact your doctor.' });
        }

        if (assistant.lockoutUntil && assistant.lockoutUntil > new Date()) {
            const minutes = Math.ceil((assistant.lockoutUntil.getTime() - Date.now()) / 60000);
            return res.status(429).json({ success: false, message: `Too many failed attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` });
        }

        const isMatch = await assistant.comparePassword(password);
        if (!isMatch) {
            assistant.loginAttempts = (assistant.loginAttempts || 0) + 1;
            if (assistant.loginAttempts >= 5) {
                assistant.lockoutUntil = new Date(Date.now() + 15 * 60 * 1000);
            }
            await assistant.save();
            await recordAudit({ action: 'assistant.login.failed', success: false, actorId: assistant._id, actorRole: 'assistant', actorEmail: cleanedEmail, req, metadata: { reason: 'bad_password', attempts: assistant.loginAttempts } });
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (assistant.loginAttempts > 0 || assistant.lockoutUntil) {
            assistant.loginAttempts = 0;
            assistant.lockoutUntil = null;
            await assistant.save();
        }

        const doctor = await getDoctorContext(assistant.doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Linked doctor account is not active' });
        }

        // Unknown device: email a code instead of signing in (bank-style check).
        if (!(await requireTrustedDevice(req, res, { user: assistant, role: 'assistant', email: assistant.email, name: assistant.name }))) {
            return;
        }

        return completeAssistantLogin(req, res, assistant, cleanedEmail, doctor);
    } catch (error) {
        console.error('Assistant login error:', error);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
};

export const findAssistantAccountByEmail = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email address is required' });
        }

        const assistant = await ClinicAssistant.findOne({
            email: email.toLowerCase().trim(),
            isDeleted: { $ne: true }
        }).select('name email');

        if (!assistant) {
            return res.status(404).json({
                success: false,
                message: 'No assistant account found with this email address'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Account found. Please proceed to receive your security code via email.'
        });
    } catch (error) {
        console.error('Find assistant account error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

export const sendAssistantOTP = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email is required' });
        }

        const assistant = await ClinicAssistant.findOne({
            email: email.toLowerCase().trim(),
            isDeleted: { $ne: true }
        });
        if (!assistant) {
            return res.status(404).json({ success: false, message: 'Assistant account not found' });
        }

        // Cooldown check (2 minutes)
        if (assistant.otpExpiry && assistant.otp) {
            const timeSinceSent = 10 * 60 * 1000 - (new Date(assistant.otpExpiry).getTime() - Date.now());
            const cooldownPeriod = 2 * 60 * 1000;
            if (timeSinceSent < cooldownPeriod) {
                const remainingSeconds = Math.ceil((cooldownPeriod - timeSinceSent) / 1000);
                return res.status(429).json({
                    success: false,
                    message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`
                });
            }
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpiry = new Date(Date.now() + 10 * 60000); // 10 minutes

        await ClinicAssistant.updateOne(
            { _id: assistant._id },
            { $set: { otp, otpExpiry, otpAttempts: 0 } }
        );

        if (assistant.email) {
            await sendOTPEmail(assistant.email, assistant.name, otp);
        }

        res.status(200).json({
            success: true,
            message: 'Verification code has been sent to your registered email'
        });
    } catch (error) {
        console.error('Send Assistant OTP error:', error);
        res.status(500).json({ success: false, message: 'Failed to send verification code' });
    }
};

export const verifyAssistantOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;
        if (!otp || !email) {
            return res.status(400).json({ success: false, message: 'Email and verification code are required' });
        }

        const assistant = await ClinicAssistant.findOne({
            email: email.toLowerCase().trim(),
            isDeleted: { $ne: true }
        });
        if (!assistant || !assistant.otp || !assistant.otpExpiry || new Date(assistant.otpExpiry).getTime() < Date.now()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification code. Please request a new one.'
            });
        }

        if (assistant.otpAttempts >= 3) {
            await ClinicAssistant.updateOne(
                { _id: assistant._id },
                { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
            );
            return res.status(400).json({
                success: false,
                message: 'Too many failed attempts. This verification code has been invalidated. Please request a new code.'
            });
        }

        if (assistant.otp !== otp) {
            const updatedAttempts = (assistant.otpAttempts || 0) + 1;
            if (updatedAttempts >= 3) {
                await ClinicAssistant.updateOne(
                    { _id: assistant._id },
                    { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
                );
                return res.status(400).json({
                    success: false,
                    message: 'Too many failed attempts. This verification code has been invalidated. Please request a new code.'
                });
            } else {
                await ClinicAssistant.updateOne(
                    { _id: assistant._id },
                    { $set: { otpAttempts: updatedAttempts } }
                );
                return res.status(400).json({
                    success: false,
                    message: `Invalid verification code. You have ${3 - updatedAttempts} attempt(s) remaining.`
                });
            }
        }

        await ClinicAssistant.updateOne(
            { _id: assistant._id },
            { $set: { otpAttempts: 0 } }
        );

        res.status(200).json({
            success: true,
            message: 'Code verified successfully',
            data: {
                name: assistant.name,
                email: assistant.email.replace(/(.{2})(.*)(?=@)/, (gp1, gp2, gp3) => gp2 + '*'.repeat(gp3.length))
            }
        });
    } catch (error) {
        console.error('Verify Assistant OTP error:', error);
        res.status(500).json({ success: false, message: 'Verification failed' });
    }
};

export const resetAssistantPassword = async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;
        if (!otp || !newPassword || !email) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
        }

        const assistant = await ClinicAssistant.findOne({
            email: email.toLowerCase().trim(),
            isDeleted: { $ne: true }
        });
        if (!assistant || !assistant.otp || !assistant.otpExpiry || new Date(assistant.otpExpiry).getTime() < Date.now()) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification code. Please request a new one.'
            });
        }

        if (assistant.otpAttempts >= 3) {
            await ClinicAssistant.updateOne(
                { _id: assistant._id },
                { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
            );
            return res.status(400).json({
                success: false,
                message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
            });
        }

        if (assistant.otp !== otp) {
            const updatedAttempts = (assistant.otpAttempts || 0) + 1;
            if (updatedAttempts >= 3) {
                await ClinicAssistant.updateOne(
                    { _id: assistant._id },
                    { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
                );
                return res.status(400).json({
                    success: false,
                    message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
                });
            } else {
                await ClinicAssistant.updateOne(
                    { _id: assistant._id },
                    { $set: { otpAttempts: updatedAttempts } }
                );
                return res.status(400).json({
                    success: false,
                    message: `Invalid verification code. You have ${3 - updatedAttempts} attempt(s) remaining.`
                });
            }
        }

        // We can save/hash the password
        const bcrypt = (await import('bcryptjs')).default;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        await ClinicAssistant.updateOne(
            { _id: assistant._id },
            {
                $set: { password: hashedPassword, otpAttempts: 0 },
                $unset: { otp: '', otpExpiry: '' }
            }
        );

        // Terminate all existing sessions so any previously issued tokens stop working
        await revokeAllSessionsForUser(assistant._id, 'assistant');

        await recordAudit({ action: 'assistant.password_reset', actorId: assistant._id, actorRole: 'assistant', actorEmail: assistant.email, req });

        res.status(200).json({
            success: true,
            message: 'Password reset successfully. You can now login with your new password.'
        });
    } catch (error) {
        console.error('Reset assistant password error:', error);
        res.status(500).json({ success: false, message: 'Failed to reset password' });
    }
};

export const assistantGoogleLogin = async (req, res) => {
    try {
        const { credential } = req.body;
        if (!credential) {
            return res.status(400).json({ success: false, message: 'Google credential is required' });
        }

        const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { email, name, sub: googleId } = payload;

        // Find assistant by email (case-insensitive, trimmed)
        const assistant = await ClinicAssistant.findOne({
            email: email.toLowerCase().trim(),
            isDeleted: { $ne: true }
        });

        if (!assistant) {
            return res.status(404).json({
                success: false,
                message: 'This Google account is not registered as an assistant. Please ask your clinic\'s Doctor to register your email in the Clinic Desk first.'
            });
        }

        if (!assistant.isActive) {
            return res.status(403).json({ success: false, message: 'Your assistant account is deactivated' });
        }

        const doctor = await getDoctorContext(assistant.doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Linked doctor account is not active' });
        }

        // Save googleId if not present
        if (!assistant.googleId) {
            assistant.googleId = googleId;
            await assistant.save();
        }

        const token = generateToken(res, assistant._id, 'assistant');
        await createAuthSession(req, token);

        res.status(200).json({
            success: true,
            token,
            data: {
                _id: assistant._id,
                name: assistant.name,
                email: assistant.email,
                role: 'assistant',
                doctorId: assistant.doctorId,
                doctorName: doctor.name,
                clinicName: doctor.clinics?.[0]?.clinicName || doctor.clinicName || `${doctor.name}'s Clinic`
            }
        });

    } catch (error) {
        console.error('Assistant Google login error:', error);
        res.status(500).json({ success: false, message: 'Google authentication failed' });
    }
};

export const getAssistantProfile = async (req, res) => {
    try {
        const doctor = await getDoctorContext(req.user.doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Linked doctor account is not active' });
        }

        const activeClinics = (doctor.clinics || [])
            .filter(c => !c.isDeleted)
            .map(c => ({
                clinicId: c._id?.toString(),
                clinicName: c.clinicName,
                city: c.city,
                visitDuration: parseInt(c.visitDuration, 10) || parseInt(doctor.visitDuration, 10) || 10,
                consultationFee: c.consultationFee || doctor.consultationFee || 0
            }));

        res.json({
            success: true,
            data: {
                _id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: 'assistant',
                doctorId: req.user.doctorId,
                doctorName: doctor.name,
                specialization: doctor.specialization,
                clinicName: activeClinics[0]?.clinicName || doctor.clinicName || `${doctor.name}'s Clinic`,
                clinics: activeClinics
            }
        });
    } catch (error) {
        console.error('Assistant profile error:', error);
        res.status(500).json({ success: false, message: 'Failed to load profile' });
    }
};

// ─── Doctor: Manage Assistants ────────────────────────────────────────────────

export const getAssistants = async (req, res) => {
    try {
        const assistants = await ClinicAssistant.find({ doctorId: req.user._id, isDeleted: { $ne: true } })
            .select('-password')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: assistants,
            limit: MAX_ASSISTANTS_PER_DOCTOR,
            count: assistants.length
        });
    } catch (error) {
        console.error('Get assistants error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch assistants' });
    }
};

export const createAssistant = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Name, email and password are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
        }

        const emailCheck = await isEmailAllowedForAssistant(email);
        if (!emailCheck.allowed) {
            return res.status(409).json({ success: false, message: emailCheck.message });
        }

        const existingCount = await ClinicAssistant.countDocuments({
            doctorId: req.user._id,
            isDeleted: { $ne: true }
        });
        if (existingCount >= MAX_ASSISTANTS_PER_DOCTOR) {
            return res.status(403).json({
                success: false,
                message: `You can have at most ${MAX_ASSISTANTS_PER_DOCTOR} clinic assistants. Remove one to add a new account.`
            });
        }

        const assistant = await ClinicAssistant.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password,
            phone: phone?.trim() || '',
            doctorId: req.user._id
        });

        res.status(201).json({
            success: true,
            message: 'Clinic assistant created successfully',
            data: {
                _id: assistant._id,
                name: assistant.name,
                email: assistant.email,
                phone: assistant.phone,
                isActive: assistant.isActive
            }
        });
    } catch (error) {
        console.error('Create assistant error:', error);
        res.status(500).json({ success: false, message: 'Failed to create assistant' });
    }
};

export const toggleAssistantStatus = async (req, res) => {
    try {
        const assistant = await ClinicAssistant.findOne({
            _id: req.params.id,
            doctorId: req.user._id,
            isDeleted: { $ne: true }
        });
        if (!assistant) {
            return res.status(404).json({ success: false, message: 'Assistant not found' });
        }

        assistant.isActive = !assistant.isActive;
        await assistant.save();

        res.json({
            success: true,
            message: assistant.isActive ? 'Assistant activated' : 'Assistant deactivated',
            data: { _id: assistant._id, isActive: assistant.isActive }
        });
    } catch (error) {
        console.error('Toggle assistant error:', error);
        res.status(500).json({ success: false, message: 'Failed to update assistant' });
    }
};

export const deleteAssistant = async (req, res) => {
    try {
        const assistant = await ClinicAssistant.findOne({
            _id: req.params.id,
            doctorId: req.user._id,
            isDeleted: { $ne: true }
        });
        if (!assistant) {
            return res.status(404).json({ success: false, message: 'Assistant not found' });
        }

        const timestamp = Date.now();
        const deletedEmail = assistant.email.replace('@', `_deleted_${timestamp}@`);
        const deletedPhone = assistant.phone ? `${assistant.phone}_del_${timestamp}` : undefined;

        assistant.isDeleted = true;
        assistant.deletedAt = new Date();
        assistant.email = deletedEmail;
        if (deletedPhone) {
            assistant.phone = deletedPhone;
        }
        assistant.isActive = false;
        assistant.googleId = undefined;

        await assistant.save();

        res.json({ success: true, message: 'Assistant removed successfully' });
    } catch (error) {
        console.error('Delete assistant error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete assistant' });
    }
};

// ─── Assistant: Patient Registration ─────────────────────────────────────────

export const getClinicPatients = async (req, res) => {
    try {
        const doctorId = req.userRole === 'assistant' ? req.user.doctorId : req.user._id;

        const patients = await Patient.find({
            registeredByDoctor: doctorId,
            isDeleted: { $ne: true }
        })
            .select('name email phone gender dateOfBirth createdAt registeredByAssistant')
            .sort({ createdAt: -1 })
            .limit(200);

        res.json({ success: true, data: patients });
    } catch (error) {
        console.error('Get clinic patients error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch patients' });
    }
};

export const checkPatientPhone = async (req, res) => {
    try {
        const { phone } = req.params;
        if (!phone) {
            return res.status(400).json({ success: false, message: 'Phone number is required' });
        }

        const doctorId = getLinkedDoctorId(req);
        const normalized = normalizePhone(phone);
        const existing = await Patient.findOne({
            $or: [{ phone: normalized }, { phone: phone.trim() }],
            isDeleted: { $ne: true }
        }).select('name email phone gender dateOfBirth bloodGroup registeredByDoctor');

        if (!existing) {
            return res.json({ success: true, exists: false, linked: false, data: null });
        }

        const linked = await isPatientLinkedToDoctor(existing._id, doctorId);
        if (!linked) {
            // Avoid leaking other clinics' patient PII
            return res.json({
                success: true,
                exists: true,
                linked: false,
                data: null,
                message: 'A DocLink account exists for this phone. Register as walk-in to link them to this clinic.'
            });
        }

        res.json({
            success: true,
            exists: true,
            linked: true,
            data: {
                _id: existing._id,
                name: existing.name,
                email: existing.email,
                phone: existing.phone,
                gender: existing.gender || '',
                dateOfBirth: existing.dateOfBirth || '',
                bloodGroup: existing.bloodGroup || ''
            }
        });
    } catch (error) {
        console.error('Check phone error:', error);
        res.status(500).json({ success: false, message: 'Failed to check phone' });
    }
};

/** Lookup patient by phone and/or email (for walk-in live checks) — clinic-scoped PII only */
export const lookupClinicPatient = async (req, res) => {
    try {
        const phone = String(req.query.phone || '').trim();
        const email = String(req.query.email || '').trim().toLowerCase();
        const doctorId = getLinkedDoctorId(req);

        if (!phone && !email) {
            return res.status(400).json({ success: false, message: 'Phone or email is required' });
        }

        const or = [];
        if (phone) {
            const normalized = normalizePhone(phone);
            or.push({ phone: normalized }, { phone });
            if (phone.startsWith('0') && phone.length === 11) {
                or.push({ phone: `+92${phone.slice(1)}` });
            }
        }
        if (email && email.includes('@')) {
            or.push({ email });
        }

        const existing = await Patient.findOne({
            $or: or,
            isDeleted: { $ne: true }
        }).select('name email phone gender dateOfBirth bloodGroup registeredByDoctor');

        if (!existing) {
            return res.json({ success: true, exists: false, linked: false, matchedBy: null, data: null });
        }

        let matchedBy = phone ? 'phone' : 'email';
        if (phone && (existing.phone === phone || existing.phone === normalizePhone(phone) || String(existing.phone || '').endsWith(phone.slice(-10)))) {
            matchedBy = 'phone';
        } else if (email && existing.email?.toLowerCase() === email) {
            matchedBy = 'email';
        }

        const linked = await isPatientLinkedToDoctor(existing._id, doctorId);
        if (!linked) {
            return res.json({
                success: true,
                exists: true,
                linked: false,
                matchedBy,
                data: null,
                message: 'Account found but not linked to this clinic. Complete walk-in registration to link.'
            });
        }

        return res.json({
            success: true,
            exists: true,
            linked: true,
            matchedBy,
            data: {
                _id: existing._id,
                name: existing.name,
                email: existing.email,
                phone: existing.phone,
                gender: existing.gender || '',
                dateOfBirth: existing.dateOfBirth
                    ? new Date(existing.dateOfBirth).toISOString().slice(0, 10)
                    : '',
                bloodGroup: existing.bloodGroup || ''
            }
        });
    } catch (error) {
        console.error('Lookup clinic patient error:', error);
        return res.status(500).json({ success: false, message: 'Failed to look up patient' });
    }
};

/** Send email OTP before changing password (logged-in assistant) */
export const sendAssistantChangePasswordOTP = async (req, res) => {
    try {
        const { currentPassword } = req.body || {};
        if (!currentPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current password is required',
                field: 'currentPassword'
            });
        }

        const assistant = await ClinicAssistant.findById(req.user._id);
        if (!assistant || assistant.isDeleted) {
            return res.status(404).json({ success: false, message: 'Assistant not found' });
        }
        if (!assistant.isActive) {
            return res.status(403).json({ success: false, message: 'Assistant account is inactive' });
        }

        const isMatch = await assistant.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Incorrect current password',
                field: 'currentPassword'
            });
        }

        if (assistant.otpExpiry && assistant.otp) {
            const timeSinceSent = 10 * 60 * 1000 - (new Date(assistant.otpExpiry).getTime() - Date.now());
            const cooldownPeriod = 2 * 60 * 1000;
            if (timeSinceSent < cooldownPeriod) {
                const remainingSeconds = Math.ceil((cooldownPeriod - timeSinceSent) / 1000);
                return res.status(429).json({
                    success: false,
                    message: `Please wait ${remainingSeconds} seconds before requesting a new code.`
                });
            }
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpiry = new Date(Date.now() + 10 * 60000);

        await ClinicAssistant.updateOne(
            { _id: assistant._id },
            { $set: { otp, otpExpiry, otpAttempts: 0 } }
        );

        if (assistant.email) {
            await sendOTPEmail(assistant.email, assistant.name, otp);
        }

        return res.json({
            success: true,
            message: `Verification code sent to ${assistant.email}`,
            emailHint: assistant.email
        });
    } catch (error) {
        console.error('Send assistant change-password OTP error:', error);
        return res.status(500).json({ success: false, message: 'Failed to send verification code' });
    }
};

/** Change password for logged-in clinic assistant (requires email OTP) */
export const changeAssistantPassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, otp } = req.body || {};
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current and new passwords are required'
            });
        }
        if (!otp || String(otp).trim().length < 4) {
            return res.status(400).json({
                success: false,
                message: 'Email verification code is required',
                field: 'otp',
                needsOtp: true
            });
        }
        if (String(newPassword).length < 6) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 6 characters'
            });
        }

        const assistant = await ClinicAssistant.findById(req.user._id);
        if (!assistant || assistant.isDeleted) {
            return res.status(404).json({ success: false, message: 'Assistant not found' });
        }

        const isMatch = await assistant.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Incorrect current password',
                field: 'currentPassword'
            });
        }

        if (!assistant.otp || !assistant.otpExpiry || new Date(assistant.otpExpiry).getTime() < Date.now()) {
            return res.status(400).json({
                success: false,
                message: 'Verification code expired. Please request a new code.',
                field: 'otp',
                needsOtp: true
            });
        }

        if ((assistant.otpAttempts || 0) >= 3) {
            await ClinicAssistant.updateOne(
                { _id: assistant._id },
                { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
            );
            return res.status(400).json({
                success: false,
                message: 'Too many incorrect attempts. Please request a new code.',
                field: 'otp',
                needsOtp: true
            });
        }

        if (String(assistant.otp) !== String(otp).trim()) {
            const updatedAttempts = (assistant.otpAttempts || 0) + 1;
            if (updatedAttempts >= 3) {
                await ClinicAssistant.updateOne(
                    { _id: assistant._id },
                    { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
                );
                return res.status(400).json({
                    success: false,
                    message: 'Too many incorrect attempts. Please request a new code.',
                    field: 'otp'
                });
            }
            await ClinicAssistant.updateOne(
                { _id: assistant._id },
                { $set: { otpAttempts: updatedAttempts } }
            );
            return res.status(400).json({
                success: false,
                message: 'Incorrect verification code',
                field: 'otp'
            });
        }

        assistant.password = newPassword;
        assistant.otp = undefined;
        assistant.otpExpiry = undefined;
        assistant.otpAttempts = 0;
        await assistant.save();

        // Like a bank: a new password signs out every other device.
        await revokeAllSessionsForUser(assistant._id, 'assistant', { exceptJti: req.tokenJti });

        return res.json({ success: true, message: 'Password updated successfully. Other devices have been signed out.' });
    } catch (error) {
        console.error('Change assistant password error:', error);
        return res.status(500).json({ success: false, message: 'Failed to update password' });
    }
};

export const registerClinicPatient = async (req, res) => {
    try {
        const { name, phone, email, gender, dateOfBirth, bloodGroup } = req.body;
        const doctorId = req.userRole === 'assistant' ? req.user.doctorId : req.user._id;
        const assistantId = req.userRole === 'assistant' ? req.user._id : null;

        if (!name || !phone) {
            return res.status(400).json({ success: false, message: 'Name and phone are required' });
        }

        if (!validatePakPhone(phone)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid Pakistani phone number (e.g. 03001234567)'
            });
        }

        const doctor = await getDoctorContext(doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Doctor account is not active' });
        }

        const normalizedPhone = normalizePhone(phone);
        const clinicName = doctor.clinics?.[0]?.clinicName || doctor.clinicName || `${doctor.name}'s Clinic`;

        let existing = await findPatientByEmailOrPhone(email, phone);

        if (existing) {
            if (!existing.registeredByDoctor) {
                existing.registeredByDoctor = doctorId;
                if (assistantId) existing.registeredByAssistant = assistantId;
            }
            mergePatientProfile(existing, { name, phone, gender, dateOfBirth, bloodGroup });
            await existing.save();

            return res.status(200).json({
                success: true,
                message: 'Patient already has a DocLink account',
                isExisting: true,
                data: {
                    _id: existing._id,
                    name: existing.name,
                    email: existing.email,
                    phone: existing.phone,
                    gender: existing.gender,
                    dateOfBirth: existing.dateOfBirth,
                    bloodGroup: existing.bloodGroup
                },
                whatsappLink: formatWhatsAppLink(
                    existing.phone || phone,
                    `Assalam-o-Alaikum ${existing.name}!\n\nVisit Dr. ${doctor.name} at ${clinicName}.\n\nSign in to DocLink: ${FRONTEND_URL}/patient/login\nUse your existing email and password, or Google Sign-In.`
                )
            });
        }

        const patientEmail = email?.toLowerCase().trim() || buildPatientEmail(normalizedPhone);

        const emailTaken = await Patient.findOne({ email: patientEmail, isDeleted: { $ne: true } });
        if (emailTaken) {
            return res.status(409).json({
                success: false,
                message: 'Email is already in use. Please provide a different email.',
                field: 'email'
            });
        }

        const tempPassword = generateTempPassword();

        const patient = await Patient.create({
            name: name.trim(),
            email: patientEmail,
            phone: normalizedPhone,
            password: tempPassword,
            gender: gender || undefined,
            dateOfBirth: dateOfBirth || undefined,
            bloodGroup: bloodGroup || undefined,
            registeredByDoctor: doctorId,
            registeredByAssistant: assistantId,
            createdVia: 'clinic_assistant',
            mustChangePassword: true,
            role: 'patient'
        });

        const whatsappMessage = buildWhatsAppMessage({
            patientName: patient.name,
            clinicName,
            doctorName: doctor.name,
            email: patient.email,
            tempPassword
        });

        const whatsappLink = formatWhatsAppLink(normalizedPhone, whatsappMessage);

        sendSMS(normalizedPhone, whatsappMessage.replace(/\*/g, '')).catch(() => {});

        // Send email with credentials
        sendPatientCredentialsEmail(
            patient.email,
            patient.name,
            clinicName,
            doctor.name,
            tempPassword
        ).catch((err) => console.error('Failed to send patient credentials email:', err));

        res.status(201).json({
            success: true,
            message: 'Patient registered successfully',
            isExisting: false,
            data: {
                _id: patient._id,
                name: patient.name,
                email: patient.email,
                phone: patient.phone,
                gender: patient.gender,
                dateOfBirth: patient.dateOfBirth,
                bloodGroup: patient.bloodGroup,
                tempPassword
            },
            whatsappLink,
            loginUrl: `${FRONTEND_URL}/patient/login`
        });
    } catch (error) {
        console.error('Register clinic patient error:', error);
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Patient with these details already exists' });
        }
        res.status(500).json({ success: false, message: 'Failed to register patient' });
    }
};

// ─── Assistant: Dashboard, Appointments, Patient History ─────────────────────

export const getAssistantDashboardStats = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const doctor = await getDoctorContext(doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Linked doctor account is not active' });
        }

        const Appointment = (await import('../Models/Appointment.js')).default;
        const baseQuery = { doctorId, isDeletedByDoctor: { $ne: true } };

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const [
            totalAppointments,
            pendingAppointments,
            confirmedAppointments,
            completedAppointments,
            todayAppointments,
            clinicPatients
        ] = await Promise.all([
            Appointment.countDocuments(baseQuery),
            Appointment.countDocuments({ ...baseQuery, status: 'pending' }),
            Appointment.countDocuments({ ...baseQuery, status: 'confirmed' }),
            Appointment.countDocuments({ ...baseQuery, status: 'completed' }),
            Appointment.countDocuments({
                ...baseQuery,
                status: { $in: ['confirmed', 'pending'] },
                $or: [
                    { appointmentDate: { $gte: today, $lt: tomorrow } },
                    { preferredDate: { $gte: today, $lt: tomorrow } }
                ]
            }),
            Patient.countDocuments({ registeredByDoctor: doctorId, isDeleted: { $ne: true } })
        ]);

        const earningsResult = await Appointment.aggregate([
            { $match: { doctorId, status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$consultationFee' } } }
        ]);
        const totalEarnings = earningsResult.length > 0 ? earningsResult[0].total : 0;

        const recentAppointments = await Appointment.find(baseQuery)
            .sort({ createdAt: -1 })
            .limit(6)
            .select('patientName patientPhone patientEmail appointmentDate appointmentTime preferredDate preferredTime status consultationFee specialization createdAt')
            .lean();

        res.json({
            success: true,
            data: {
                stats: {
                    totalAppointments,
                    pendingAppointments,
                    confirmedAppointments,
                    completedAppointments,
                    todayAppointments,
                    clinicPatients,
                    totalEarnings
                },
                recentAppointments,
                clinicName: doctor.clinics?.[0]?.clinicName || doctor.clinicName || `${doctor.name}'s Clinic`,
                doctorName: doctor.name
            }
        });
    } catch (error) {
        console.error('Assistant dashboard stats error:', error);
        res.status(500).json({ success: false, message: 'Failed to load dashboard' });
    }
};

export const getAssistantAppointments = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const { status } = req.query;
        const Appointment = (await import('../Models/Appointment.js')).default;

        let query = { doctorId, isDeletedByDoctor: { $ne: true } };
        if (status && status !== 'all') query.status = status;

        const appointments = await Appointment.find(query)
            .populate('patientId', 'name email phone gender dateOfBirth bloodGroup profileImage')
            // Urgent / emergency cases always surface first on the assistant desk
            .sort({ isUrgent: -1, appointmentDate: 1, preferredDate: 1, createdAt: -1 })
            .lean();

        res.json({ success: true, data: appointments });
    } catch (error) {
        console.error('Assistant appointments error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch appointments' });
    }
};

export const updateAssistantAppointment = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const { id } = req.params;
        const { status, cancellationReason } = req.body;

        const doctor = await Doctor.findById(doctorId).select('name experience specialization');
        if (!doctor) {
            return res.status(404).json({ success: false, message: 'Doctor not found' });
        }

        const Appointment = (await import('../Models/Appointment.js')).default;
        const appointment = await Appointment.findOne({ _id: id, doctorId });
        if (!appointment) {
            return res.status(404).json({ success: false, message: 'Appointment not found' });
        }

        if (status === 'confirmed') {
            appointment.status = 'confirmed';
            if (!appointment.appointmentDate && appointment.preferredDate) {
                appointment.appointmentDate = appointment.preferredDate;
            }
            if (!appointment.appointmentTime && appointment.preferredTime) {
                appointment.appointmentTime = appointment.preferredTime;
            }
            appointment.confirmedAt = new Date();

            // Send confirmation email
            if (appointment.patientEmail) {
                sendAppointmentConfirmationEmail(
                    appointment.patientEmail,
                    appointment.patientName,
                    doctor.name,
                    doctor.experience || 0,
                    doctor.specialization || '',
                    appointment.appointmentDate || appointment.preferredDate,
                    appointment.appointmentTime || appointment.preferredTime
                ).catch(err => console.error('Failed to send confirmation email:', err));
            }
        } else if (status === 'completed') {
            appointment.status = 'completed';
            if (req.body.prescription && !req.body.prescription.skipped) {
                appointment.prescription = {
                    symptoms: req.body.prescription.symptoms,
                    diagnosis: req.body.prescription.diagnosis,
                    medicines: req.body.prescription.medicines,
                    additionalNotes: req.body.prescription.additionalNotes,
                    prescribedAt: new Date()
                };
            }
        } else if (status === 'cancelled' || status === 'rejected') {
            appointment.status = 'cancelled';
            appointment.cancelledBy = 'doctor';
            appointment.cancellationReason = cancellationReason || 'Cancelled by clinic';
            appointment.cancelledAt = new Date();

            // Send cancellation email
            if (appointment.patientEmail) {
                sendCancellationEmail(
                    appointment.patientEmail,
                    appointment.patientName,
                    `Dr. ${doctor.name}`,
                    appointment.appointmentDate || appointment.preferredDate,
                    appointment.appointmentTime || appointment.preferredTime,
                    'Clinic Staff',
                    cancellationReason || 'Cancelled by clinic staff'
                ).catch(err => console.error('Failed to send cancellation email:', err));
            }
        } else {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }

        await appointment.save();
        res.json({ success: true, message: `Appointment ${status}`, data: appointment });
    } catch (error) {
        console.error('Update assistant appointment error:', error);
        res.status(500).json({ success: false, message: 'Failed to update appointment' });
    }
};

export const getAssistantPatientHistory = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const Appointment = (await import('../Models/Appointment.js')).default;
        const mongoose = (await import('mongoose')).default;

        const appointments = await Appointment.find({
            doctorId,
            status: { $in: ['confirmed', 'completed', 'pending', 'cancelled'] }
        }).sort({ createdAt: -1 }).lean();

        const patientMap = new Map();

        for (const apt of appointments) {
            if (!apt.patientId) continue;
            const pId = apt.patientId.toString();
            if (!patientMap.has(pId)) {
                patientMap.set(pId, {
                    patientId: apt.patientId,
                    patientName: apt.patientName,
                    patientEmail: apt.patientEmail,
                    patientPhone: apt.patientPhone,
                    totalVisits: 0,
                    lastVisit: apt.appointmentDate || apt.preferredDate || apt.createdAt,
                    appointments: []
                });
            }
            const entry = patientMap.get(pId);
            entry.totalVisits += 1;
            entry.appointments.push({
                _id: apt._id,
                date: apt.appointmentDate || apt.preferredDate,
                time: apt.appointmentTime || apt.preferredTime,
                status: apt.status,
                fee: apt.consultationFee,
                specialization: apt.specialization
            });
        }

        const clinicRegistered = await Patient.find({
            registeredByDoctor: doctorId,
            isDeleted: { $ne: true }
        }).select('name email phone gender dateOfBirth bloodGroup createdAt').lean();

        for (const p of clinicRegistered) {
            const pId = p._id.toString();
            if (!patientMap.has(pId)) {
                patientMap.set(pId, {
                    patientId: p._id,
                    patientName: p.name,
                    patientEmail: p.email,
                    patientPhone: p.phone,
                    totalVisits: 0,
                    lastVisit: p.createdAt,
                    appointments: [],
                    registeredAtClinic: true
                });
            }
        }

        const patientIds = Array.from(patientMap.keys()).map(id => new mongoose.Types.ObjectId(id));
        const profiles = await Patient.find({ _id: { $in: patientIds } })
            .select('name email phone gender dateOfBirth bloodGroup profileImage createdAt')
            .lean();
        const profileMap = new Map(profiles.map(p => [p._id.toString(), p]));

        const result = Array.from(patientMap.values()).map(p => {
            const profile = profileMap.get(p.patientId.toString());
            return {
                ...p,
                patientName: profile?.name || p.patientName,
                patientEmail: profile?.email || p.patientEmail,
                patientPhone: profile?.phone || p.patientPhone,
                gender: profile?.gender || null,
                dateOfBirth: profile?.dateOfBirth || null,
                bloodGroup: profile?.bloodGroup || null,
                profileImage: profile?.profileImage || null,
                registeredAt: profile?.createdAt || null
            };
        }).sort((a, b) => new Date(b.lastVisit) - new Date(a.lastVisit));

        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Assistant patient history error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch patient history' });
    }
};

export const exportAssistantPatients = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const format = req.query.format || 'csv';
        const Appointment = (await import('../Models/Appointment.js')).default;

        const patients = await Patient.find({
            registeredByDoctor: doctorId,
            isDeleted: { $ne: true }
        }).select('name email phone gender dateOfBirth bloodGroup createdAt').lean();

        const appointmentCounts = await Appointment.aggregate([
            { $match: { doctorId } },
            { $group: { _id: '$patientId', visits: { $sum: 1 }, lastVisit: { $max: '$createdAt' } } }
        ]);
        const visitMap = new Map(appointmentCounts.map(a => [a._id?.toString(), a]));

        const rows = patients.map(p => {
            const visits = visitMap.get(p._id.toString());
            return {
                name: p.name,
                email: p.email,
                phone: p.phone || '',
                gender: p.gender || '',
                bloodGroup: p.bloodGroup || '',
                dateOfBirth: p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().split('T')[0] : '',
                registered: p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : '',
                totalVisits: visits?.visits || 0,
                lastVisit: visits?.lastVisit ? new Date(visits.lastVisit).toISOString().split('T')[0] : ''
            };
        });

        const headers = ['Name', 'Email', 'Phone', 'Gender', 'Blood Group', 'Date of Birth', 'Registered', 'Total Visits', 'Last Visit'];
        const csvLines = [
            headers.join(','),
            ...rows.map(r => [
                `"${(r.name || '').replace(/"/g, '""')}"`,
                `"${(r.email || '').replace(/"/g, '""')}"`,
                `"${r.phone}"`,
                `"${r.gender}"`,
                `"${r.bloodGroup}"`,
                `"${r.dateOfBirth}"`,
                `"${r.registered}"`,
                r.totalVisits,
                `"${r.lastVisit}"`
            ].join(','))
        ];
        const csv = '\uFEFF' + csvLines.join('\n');

        const filename = format === 'xlsx' ? 'clinic-patients.xls' : 'clinic-patients.csv';
        const contentType = format === 'xlsx'
            ? 'application/vnd.ms-excel;charset=utf-8'
            : 'text/csv;charset=utf-8';

        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(csv);
    } catch (error) {
        console.error('Export patients error:', error);
        res.status(500).json({ success: false, message: 'Failed to export patients' });
    }
};

export const getAssistantWeeklySchedule = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const doctor = await Doctor.findById(doctorId).select('name clinics timings visitDuration clinicName city consultationFee specialization isApproved verificationStatus');
        if (!doctor || !doctor.isApproved || doctor.verificationStatus !== 'approved') {
            return res.status(403).json({ success: false, message: 'Doctor schedule not available' });
        }

        res.json({
            success: true,
            data: {
                doctorName: doctor.name,
                specialization: doctor.specialization,
                schedule: getWeeklyScheduleTemplate(doctor)
            }
        });
    } catch (error) {
        console.error('Assistant weekly schedule error:', error);
        res.status(500).json({ success: false, message: 'Failed to load schedule' });
    }
};

export const getAssistantSlots = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req).toString();
        const { clinicId } = req.query;
        const cacheKey = clinicId ? `${doctorId}:${clinicId}` : doctorId;
        const cached = docSlotsCache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp < 5 * 60 * 1000)) {
            return res.json({ success: true, data: cached.data, schedule: cached.schedule, clinics: cached.clinics, source: 'cache' });
        }

        const doctor = await Doctor.findById(doctorId).select('name clinics timings visitDuration clinicName city consultationFee specialization isApproved verificationStatus');
        if (!doctor) {
            return res.status(404).json({ success: false, message: 'Doctor not found' });
        }

        const [slotsData, schedule, clinics] = await Promise.all([
            generateDoctorSlots(doctorId, 14, clinicId ? { clinicId } : {}),
            Promise.resolve(getWeeklyScheduleTemplate(doctor)),
            Promise.resolve(getAllWeeklySchedules(doctor))
        ]);

        docSlotsCache.set(cacheKey, { timestamp: Date.now(), data: slotsData, schedule, clinics });

        res.json({ success: true, data: slotsData, schedule, clinics, source: 'database' });
    } catch (error) {
        console.error('Assistant slots error:', error);
        res.status(500).json({ success: false, message: 'Failed to load fixed slots' });
    }
};

export const bookAssistantSlotAppointment = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const { patientId, date, time, notes, clinicId } = req.body;

        if (!patientId || !date || !time) {
            return res.status(400).json({ success: false, message: 'Patient, date and fixed slot time are required' });
        }

        const doctor = await Doctor.findById(doctorId);
        if (!doctor || !doctor.isApproved) {
            return res.status(403).json({ success: false, message: 'Doctor not available' });
        }

        const patient = await Patient.findById(patientId);
        if (!patient || patient.isDeleted) {
            return res.status(404).json({ success: false, message: 'Patient not found' });
        }

        const linked = await isPatientLinkedToDoctor(patient._id, doctorId);
        if (!linked) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. This patient is not linked to your clinic.'
            });
        }

        const slotCheck = await findSlotAvailability(doctorId, date, time, clinicId ? { clinicId } : {});
        if (!slotCheck.valid) {
            return res.status(400).json({ success: false, message: slotCheck.message });
        }

        const { slot } = slotCheck;
        const appointmentDate = new Date(date);
        appointmentDate.setHours(0, 0, 0, 0);

        const appointment = await Appointment.create({
            patientId: patient._id,
            doctorId,
            patientName: patient.name,
            patientEmail: patient.email,
            patientPhone: patient.phone || '',
            doctorName: doctor.name,
            specialization: doctor.specialization,
            consultationFee: slot.consultationFee || doctor.consultationFee || 0,
            appointmentDate,
            appointmentTime: time,
            preferredDate: appointmentDate,
            preferredTime: time,
            duration: slot.duration || 10,
            clinicName: slot.clinicName || 'Main Clinic',
            city: slot.city || '',
            status: 'confirmed',
            confirmedAt: new Date(),
            notes: notes || 'Booked at clinic desk (fixed slot)',
            bookedVia: 'clinic_assistant'
        });

        invalidateDoctorSlotCache(doctorId.toString());
        notifyPatientAppointment(patient, doctor, slot, date);

        await syncAppointmentsToPatient(patient);

        // Send email confirmation
        if (patient.email) {
            sendAppointmentConfirmationEmail(
                patient.email,
                patient.name,
                doctor.name,
                doctor.experience || 0,
                doctor.specialization || '',
                appointmentDate,
                time
            ).catch(err => console.error('Failed to send appointment confirmation email:', err));
        }

        res.status(201).json({
            success: true,
            message: `Fixed slot booked for ${patient.name} at ${slot.displayTime}`,
            data: appointment
        });
    } catch (error) {
        if (error && error.code === 11000) {
            return res.status(409).json({ success: false, message: 'This time slot has just been booked. Please choose a different time.' });
        }
        console.error('Book assistant slot error:', error);
        res.status(500).json({ success: false, message: 'Failed to book fixed slot' });
    }
};

const invalidateDoctorSlotCache = (doctorId) => {
    docSlotsCache.delete(doctorId);
    for (const key of docSlotsCache.keys()) {
        if (key.startsWith(`${doctorId}:`)) docSlotsCache.delete(key);
    }
};

const notifyPatientAppointment = (patient, doctor, slot, dateStr) => {
    if (!patient?.phone) return;
    const displayTime = slot.displayTime || slot.time || '';
    sendAppointmentConfirmationSMS(patient.phone, patient.name, doctor.name, dateStr, displayTime).catch(() => {});
};

const ensureClinicPatient = async ({ name, phone, email, gender, dateOfBirth, bloodGroup, doctorId, assistantId, doctor }) => {
    const normalizedPhone = normalizePhone(phone);
    const clinicName = doctor.clinics?.[0]?.clinicName || doctor.clinicName || `${doctor.name}'s Clinic`;

    let existing = await findPatientByEmailOrPhone(email, phone);

    // ── Broader phone fallback: cover all stored format variants ──────────────
    if (!existing && normalizedPhone) {
        const rawTrimmed = phone?.trim() || '';
        // Build every plausible stored representation of this number
        const phoneVariants = [...new Set([
            normalizedPhone,
            rawTrimmed,
            rawTrimmed.replace(/^\+/, ''),          // strip leading +
            rawTrimmed.replace(/^92/, '0'),          // +923xxx → 03xxx
            rawTrimmed.replace(/^0/, '92'),          // 03xxx  → 923xxx
            '0' + rawTrimmed.replace(/^0+/, ''),     // strip leading zeros then re-add one
        ].filter(Boolean))];

        existing = await Patient.findOne({
            phone: { $in: phoneVariants },
            isDeleted: { $ne: true }
        });

        console.log('[ensureClinicPatient] Broad phone search variants:', phoneVariants, '→ found:', !!existing);
    }

    if (existing) {
        if (!existing.registeredByDoctor) {
            existing.registeredByDoctor = doctorId;
            if (assistantId) existing.registeredByAssistant = assistantId;
        }
        if (email?.trim()) {
            const cleaned = email.toLowerCase().trim();
            const emailOwner = await Patient.findOne({ email: cleaned, isDeleted: { $ne: true }, _id: { $ne: existing._id } });
            if (!emailOwner) existing.email = cleaned;
        }
        mergePatientProfile(existing, { name, phone, gender, dateOfBirth, bloodGroup });
        await existing.save();

        return {
            patient: existing,
            isExisting: true,
            tempPassword: null,
            whatsappLink: formatWhatsAppLink(
                existing.phone || phone,
                `Assalam-o-Alaikum ${existing.name}!\n\nYour appointment with Dr. ${doctor.name} at ${clinicName} is confirmed.\n\nSign in: ${FRONTEND_URL}/patient/login`
            )
        };
    }

    const patientEmail = email?.toLowerCase().trim() || buildPatientEmail(normalizedPhone);
    const emailTaken = await Patient.findOne({ email: patientEmail, isDeleted: { $ne: true } });
    if (emailTaken) {
        const err = new Error('Email is already in use');
        err.status = 409;
        throw err;
    }

    const tempPassword = generateTempPassword();
    let patient;
    try {
        patient = await Patient.create({
            name: name.trim(),
            email: patientEmail,
            phone: normalizedPhone,
            password: tempPassword,
            gender: gender || undefined,
            dateOfBirth: dateOfBirth || undefined,
            bloodGroup: bloodGroup || undefined,
            registeredByDoctor: doctorId,
            registeredByAssistant: assistantId,
            createdVia: 'clinic_assistant',
            mustChangePassword: true,
            role: 'patient'
        });
    } catch (createErr) {
        // E11000: phone already exists — race condition or missed by lookup above.
        // Recover gracefully: fetch the existing record and treat as existing patient.
        if (createErr.code === 11000 && createErr.keyPattern?.phone) {
            console.warn('[ensureClinicPatient] E11000 on phone — recovering by fetching existing patient:', normalizedPhone);
            const recovered = await Patient.findOne({
                phone: { $in: [normalizedPhone, phone?.trim()] },
                isDeleted: { $ne: true }
            });
            if (recovered) {
                mergePatientProfile(recovered, { name, gender, dateOfBirth, bloodGroup });
                if (!recovered.registeredByDoctor) {
                    recovered.registeredByDoctor = doctorId;
                    if (assistantId) recovered.registeredByAssistant = assistantId;
                }
                await recovered.save();
                return {
                    patient: recovered,
                    isExisting: true,
                    tempPassword: null,
                    whatsappLink: formatWhatsAppLink(
                        recovered.phone || phone,
                        `Assalam-o-Alaikum ${recovered.name}!\n\nYour appointment with Dr. ${doctor.name} at ${clinicName} is confirmed.\n\nSign in: ${FRONTEND_URL}/patient/login`
                    )
                };
            }
        }
        // Any other error — rethrow
        throw createErr;
    }

    const whatsappMessage = buildWhatsAppMessage({
        patientName: patient.name,
        clinicName,
        doctorName: doctor.name,
        email: patient.email,
        tempPassword
    });

    sendSMS(normalizedPhone, whatsappMessage.replace(/\*/g, '')).catch(() => {});

    return {
        patient,
        isExisting: false,
        tempPassword,
        whatsappLink: formatWhatsAppLink(normalizedPhone, whatsappMessage)
    };
};

/** Walk-in: register patient profile + book fixed slot in one professional flow */
export const registerWalkInAndBook = async (req, res) => {
    try {
        const { name, phone, email, gender, dateOfBirth, bloodGroup, date, time, clinicId, notes } = req.body;
        console.log('[WALK-IN] Step 1 - Request received:', { name, phone, date, time, clinicId });

        const doctorId = getLinkedDoctorId(req);
        const assistantId = req.userRole === 'assistant' ? req.user._id : null;
        console.log('[WALK-IN] Step 2 - doctorId:', doctorId, '| assistantId:', assistantId);

        if (!name || !phone) {
            return res.status(400).json({ success: false, message: 'Patient name and phone are required' });
        }
        if (!date || !time) {
            return res.status(400).json({ success: false, message: 'Date and fixed slot time are required' });
        }
        if (!validatePakPhone(phone)) {
            return res.status(400).json({ success: false, message: 'Please enter a valid Pakistani phone number (e.g. 03001234567)' });
        }
        if (!doctorId) {
            return res.status(400).json({ success: false, message: 'No linked doctor found for this account' });
        }

        console.log('[WALK-IN] Step 3 - Looking up doctor...');
        const doctor = await Doctor.findById(doctorId).select('name specialization clinics clinicName visitDuration consultationFee isApproved verificationStatus experience city timings');
        if (!doctor) {
            console.error('[WALK-IN] Doctor not found for id:', doctorId);
            return res.status(404).json({ success: false, message: 'Doctor account not found' });
        }
        console.log('[WALK-IN] Step 3 - Doctor found:', doctor.name, '| approved:', doctor.isApproved, '| status:', doctor.verificationStatus, '| specialization:', doctor.specialization);
        if (!doctor.isApproved || doctor.verificationStatus !== 'approved') {
            return res.status(403).json({ success: false, message: 'Doctor account is not yet approved' });
        }

        console.log('[WALK-IN] Step 4 - Checking slot availability for date:', date, 'time:', time);
        const slotCheck = await findSlotAvailability(doctorId, date, time, clinicId ? { clinicId } : {});
        console.log('[WALK-IN] Step 4 - Slot check result:', slotCheck.valid, slotCheck.message || '');
        if (!slotCheck.valid) {
            return res.status(400).json({ success: false, message: slotCheck.message });
        }

        console.log('[WALK-IN] Step 5 - Ensuring patient record...');
        const { patient, isExisting, tempPassword, whatsappLink } = await ensureClinicPatient({
            name, phone, email, gender, dateOfBirth, bloodGroup, doctorId, assistantId, doctor
        });
        console.log('[WALK-IN] Step 5 - Patient:', patient.name, '| isExisting:', isExisting);

        const { slot } = slotCheck;
        const appointmentDate = new Date(date);
        appointmentDate.setHours(0, 0, 0, 0);

        const appointmentPayload = {
            patientId: patient._id,
            doctorId,
            patientName: patient.name,
            patientEmail: patient.email,
            patientPhone: patient.phone || '',
            doctorName: doctor.name,
            specialization: doctor.specialization || 'General',
            consultationFee: slot.consultationFee ?? doctor.consultationFee ?? 0,
            appointmentDate,
            appointmentTime: time,
            preferredDate: appointmentDate,
            preferredTime: time,
            duration: slot.duration || 10,
            clinicName: slot.clinicName || 'Main Clinic',
            city: slot.city || '',
            status: 'confirmed',
            confirmedAt: new Date(),
            notes: notes || 'Walk-in registered and booked at clinic desk',
            bookedVia: 'clinic_assistant'
        };
        console.log('[WALK-IN] Step 6 - Creating appointment with payload:', JSON.stringify(appointmentPayload));

        const appointment = await Appointment.create(appointmentPayload);
        console.log('[WALK-IN] Step 6 - Appointment created:', appointment._id);

        invalidateDoctorSlotCache(doctorId.toString());
        notifyPatientAppointment(patient, doctor, slot, date);

        await syncAppointmentsToPatient(patient);

        // Send email confirmation
        if (patient.email) {
            sendAppointmentConfirmationEmail(
                patient.email,
                patient.name,
                doctor.name,
                doctor.experience || 0,
                doctor.specialization || 'General',
                appointmentDate,
                time
            ).catch(err => console.error('Failed to send appointment confirmation email:', err));
        }

        const clinicName = slot.clinicName || doctor.clinicName || 'Clinic';
        const confirmMessage = isExisting
            ? `Assalam-o-Alaikum ${patient.name}!\n\nYour walk-in appointment with Dr. ${doctor.name} at ${clinicName} is confirmed for ${slot.displayTime} on ${date}.\n\nView in DocLink: ${FRONTEND_URL}/patient/login`
            : whatsappLink ? null : '';

        res.status(201).json({
            success: true,
            message: isExisting
                ? `Existing patient booked at ${slot.displayTime}`
                : `Patient registered and booked at ${slot.displayTime}`,
            isExisting,
            data: {
                patient: {
                    _id: patient._id,
                    name: patient.name,
                    email: patient.email,
                    phone: patient.phone,
                    tempPassword: isExisting ? undefined : tempPassword
                },
                appointment: {
                    _id: appointment._id,
                    date,
                    time: slot.displayTime,
                    clinicName: slot.clinicName,
                    duration: slot.duration
                }
            },
            whatsappLink: confirmMessage
                ? formatWhatsAppLink(patient.phone, confirmMessage)
                : whatsappLink
        });
    } catch (error) {
        console.error('[WALK-IN] ❌ Error at walk-in booking:', error.name, error.message);
        if (error.errors) {
            // Mongoose validation error — log each field
            Object.entries(error.errors).forEach(([field, err]) => {
                console.error(`  [WALK-IN] Validation failed on field "${field}": ${err.message}`);
            });
        }
        if (error && error.code === 11000 && (error.keyPattern?.slotKey || String(error.message).includes('slotKey'))) {
            return res.status(409).json({ success: false, message: 'This time slot has just been booked. Please choose a different time.' });
        }
        if (error.status === 409) {
            return res.status(409).json({ success: false, message: 'Email is already in use. Please provide a different email.' });
        }
        res.status(500).json({ success: false, message: 'Failed to complete walk-in booking' });
    }
};

/** Finishes an assistant sign-in: session, audit, payload. */
export const completeAssistantLogin = async (req, res, assistant, cleanedEmail, doctorContext = null) => {
        const doctor = doctorContext || await getDoctorContext(assistant.doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Linked doctor account is not active' });
        }
        const token = generateToken(res, assistant._id, 'assistant');
        await createAuthSession(req, token);
        await recordAudit({ action: 'assistant.login.success', actorId: assistant._id, actorRole: 'assistant', actorEmail: cleanedEmail, req });

        return res.status(200).json({
            success: true,
            token,
            data: {
                _id: assistant._id,
                name: assistant.name,
                email: assistant.email,
                role: 'assistant',
                doctorId: assistant.doctorId,
                doctorName: doctor.name,
                clinicName: doctor.clinics?.[0]?.clinicName || doctor.clinicName || `${doctor.name}'s Clinic`
            }
        });
};
