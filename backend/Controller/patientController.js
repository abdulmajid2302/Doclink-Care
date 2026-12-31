import Patient from '../Models/Patient.js';
import Doctor from '../Models/Doctor.js';
import Admin from '../Models/Admin.js';
import Appointment from '../Models/Appointment.js';
import { generateDoctorSlots, findSlotAvailability, timeToMinutes } from '../utils/slotEngine.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 🚀 High-Speed Slot Cache
export const docSlotsCache = new Map();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Patient Signup

import generateToken from '../utils/generateToken.js';
import { createAuthSession, revokeAllSessionsForUser } from '../utils/sessionService.js';
import { recordAudit } from '../utils/auditLog.js';
import { sendCancellationEmail, sendAppointmentRequestEmail, sendPatientWelcomeEmail } from '../config/emailService.js';
import {
  checkRegisteredPhone,
  checkVerificationCode,
  generateOtp,
  sendVerificationCode,
  persistPendingOtp,
  withinResendCooldown,
} from '../config/otpDelivery.js';
import { OAuth2Client } from 'google-auth-library';
import Review from '../Models/Review.js';
import mongoose from 'mongoose';
import { syncAppointmentsToPatient, mergePatientProfile, mergeGoogleWithClinicProfile, toSafePatientPayload } from '../utils/patientLinking.js';
import { verifyFirebaseIdToken } from '../config/firebaseAdmin.js';
import { requireTrustedDevice } from '../utils/deviceTrust.js';
import { normalizePhone } from '../utils/phoneNormalization.js';
// SMS Import removed per user request

const patientOwnsAppointment = (appointment, patient) => {
  if (!appointment || !patient) return false;
  if (appointment.patientId?.toString() === patient._id.toString()) return true;
  const email = patient.email?.toLowerCase().trim();
  return Boolean(email && appointment.patientEmail?.toLowerCase().trim() === email);
};

export const patientSignup = async (req, res) => {

  try {
    const { name, email, phone, password, dateOfBirth, gender } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields'
      });
    }

    // Check if patient already exists (cross-collection check)
    const cleanedEmail = email.toLowerCase().trim();
    const cleanedPhone = phone.trim();

    // ❌ Block using a reserved Admin email for patient registration
    const adminAccount = await Admin.findOne({ email: cleanedEmail }).select('_id').lean();
    if (adminAccount) {
      return res.status(403).json({
        success: false,
        message: 'This email is reserved and cannot be used to register a patient account.',
        field: 'email'
      });
    }

    // ❌ Block re-registration from admin-deleted accounts
    const deletedAccount = await Patient.findOne({ email: cleanedEmail, isDeleted: true });
    if (deletedAccount) {
      return res.status(403).json({
        success: false,
        message: 'This email address has been permanently removed from our system and cannot be used to register again. Please contact support.',
        field: 'email'
      });
    }

    const suspendedAccount = await Patient.findOne({ email: cleanedEmail, isSuspended: true });
    if (suspendedAccount) {
      return res.status(403).json({
        success: false,
        message: 'This account has been suspended by the administration. Please contact us to recover your account.',
        field: 'email'
      });
    }

    const [
      userByEmail,
      userByPhone,
      doctorByEmail,
      doctorByPhone
    ] = await Promise.all([
      Patient.findOne({ email: cleanedEmail }),
      Patient.findOne({
        $or: [
          { phone: cleanedPhone },
          { phone: cleanedPhone.replace(/^\+920?/, '0') },
          { phone: '0' + cleanedPhone.replace(/^\+92/, '') },
          { phone: cleanedPhone.startsWith('0') ? '+92' + cleanedPhone.substring(1) : cleanedPhone },
          { phone: cleanedPhone.startsWith('0') ? '+92' + cleanedPhone : cleanedPhone }
        ]
      }),
      Doctor.findOne({ email: cleanedEmail }),
      Doctor.findOne({ phone: cleanedPhone })
    ]);

    // Strictly block if email/phone already used by ANOTHER patient in the User collection
    if (userByEmail) {
      // Clinic desk pre-registered this email — let the patient claim their account
      if (userByEmail.createdVia === 'clinic_assistant' && !userByEmail.isDeleted) {
        mergePatientProfile(userByEmail, { name, phone, gender, dateOfBirth });
        userByEmail.password = password;
        userByEmail.mustChangePassword = false;
        userByEmail.createdVia = 'self';
        userByEmail.isVerified = true;
        if (doctorByEmail?.profileImage && !userByEmail.profileImage) {
          userByEmail.profileImage = doctorByEmail.profileImage;
        }
        await userByEmail.save();
        await syncAppointmentsToPatient(userByEmail);

        const token = generateToken(res, userByEmail._id, 'patient');
        await createAuthSession(req, token);
        const refreshed = await Patient.findById(userByEmail._id);

        return res.status(200).json({
          success: true,
          message: 'Your clinic account is now linked. Welcome to DocLink!',
          token,
          data: toSafePatientPayload(refreshed)
        });
      }

      return res.status(409).json({
        success: false,
        message: 'This email address is already in use. Please sign in instead.',
        field: 'email'
      });
    }

    if (userByPhone) {
      return res.status(409).json({
        success: false,
        message: 'This phone number is already registered to another patient.',
        field: 'phone'
      });
    }

    // Note: If doctorByEmail or doctorByPhone exist, we ALLOW signup to support dual-role accounts.
    // The patient record will be created in the User collection independently.


    // Strong password validation (at least 8 characters, with uppercase, lowercase, and numbers)
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long and contain uppercase, lowercase, and numbers.'
      });
    }

    // Flexible phone validation for Pakistan (03... or +92...)
    const phoneTrimmed = phone.trim().replace(/\s/g, '');
    const pkLocalRegex = /^0\d{10}$/;
    const pkIntlRegex = /^\+920?\d{10}$/; // Allows +9203... or +923...

    if (!(pkLocalRegex.test(phoneTrimmed) || pkIntlRegex.test(phoneTrimmed))) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid Pakistani phone number (e.g. 03001234567 or +9203001234567)'
      });
    }

    // Create patient user
    const patient = await Patient.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password, // Will be hashed by pre-save middleware
      role: 'patient',
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      gender: gender || 'other',
      isVerified: true, // Patients don't need admin verification
      profileImage: doctorByEmail?.profileImage || null
    });

    await syncAppointmentsToPatient(patient);


    // Generate token
    const token = generateToken(res, patient._id, 'patient');
    await createAuthSession(req, token);

    // sendPatientWelcomeEmail(patient.email, patient.name).catch(err => console.error('Welcome email failed:', err));

    // Return safe patient object (no password)
    const safePatient = toSafePatientPayload(patient);

    res.status(201).json({
      success: true,
      message: 'Patient account created successfully',
      token,
      data: safePatient
    });

  } catch (error) {
    console.error('Patient signup error:', error);

    let errorMessage = 'Registration failed. Please try again.';
    let statusCode = 400;

    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      errorMessage = validationErrors.join(', ');
    } else if (error.code === 11000) {
      errorMessage = 'An account with this email already exists.';
      statusCode = 409;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Google Login
export const googleLogin = async (req, res) => {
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
    const { email, name, picture, sub: googleId } = payload;

    // Find or create user
    let user = await Patient.findOne({
      email: email.toLowerCase(),
      isDeleted: { $ne: true }
    });

    if (!user) {
      user = await Patient.create({
        name,
        email: email.toLowerCase(),
        password: Math.random().toString(36).slice(-10),
        role: 'patient',
        isVerified: true,
        profileImage: picture,
        googleId,
        createdVia: 'google'
      });
    } else if (user.role !== 'patient') {
      return res.status(403).json({
        success: false,
        message: `This account is registered as a ${user.role}. Please login via the correct portal.`
      });
    } else {
      mergeGoogleWithClinicProfile(user, { name, picture, googleId });
      await user.save();
    }

    await syncAppointmentsToPatient(user);

    user = await Patient.findById(user._id);

    const token = generateToken(res, user._id, 'patient');
    await createAuthSession(req, token);

    res.status(200).json({
      success: true,
      token,
      data: toSafePatientPayload(user)
    });

  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ success: false, message: 'Google authentication failed' });
  }
};

// Patient Login
export const patientLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    const cleanedEmail = email.toString().toLowerCase().trim();

    // Check if this email belongs to a deleted (admin-removed) account
    const deletedAccount = await Patient.findOne({
      email: cleanedEmail,
      isDeleted: true
    });

    if (deletedAccount) {
      await recordAudit({ action: 'patient.login.blocked_deleted', success: false, actorRole: 'patient', actorEmail: cleanedEmail, req });
      return res.status(403).json({
        success: false,
        message: 'This account has been permanently removed by an administrator. Please contact support for assistance.',
        field: 'email'
      });
    }

    // Find patient with password field included
    const patient = await Patient.findOne({
      email: cleanedEmail,
      role: 'patient'
    }).select('+password');

    // Use a single generic message for both cases to prevent account enumeration.
    if (!patient) {
      await recordAudit({ action: 'patient.login.failed', success: false, actorRole: 'patient', actorEmail: cleanedEmail, req, metadata: { reason: 'no_account' } });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if account is currently locked out
    if (patient.lockoutUntil && patient.lockoutUntil > new Date()) {
      const minutesRemaining = Math.ceil((patient.lockoutUntil - new Date()) / (1000 * 60));
      await recordAudit({ action: 'patient.login.blocked_lockout', success: false, actorId: patient._id, actorRole: 'patient', actorEmail: cleanedEmail, req });
      return res.status(429).json({
        success: false,
        message: `Account temporarily locked due to repeated failed login attempts. Please try again in ${minutesRemaining} minute(s).`
      });
    }

    // Check password
    const isMatch = await patient.comparePassword(password);
    if (!isMatch) {
      patient.loginAttempts = (patient.loginAttempts || 0) + 1;
      if (patient.loginAttempts >= 5) {
        patient.lockoutUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes lockout
      }
      await patient.save();
      await recordAudit({ action: 'patient.login.failed', success: false, actorId: patient._id, actorRole: 'patient', actorEmail: cleanedEmail, req, metadata: { reason: 'bad_password', attempts: patient.loginAttempts } });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Reset lockout counters on successful login
    if (patient.loginAttempts > 0 || patient.lockoutUntil) {
      patient.loginAttempts = 0;
      patient.lockoutUntil = null;
      await patient.save();
    }

    // Check if account is suspended
    if (patient.isSuspended) {
      await recordAudit({ action: 'patient.login.blocked_suspended', success: false, actorId: patient._id, actorRole: 'patient', actorEmail: cleanedEmail, req });
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by the administration. Please contact us to recover your account.',
        field: 'email'
      });
    }

    // Unknown device: email a code instead of signing in (bank-style check).
    if (!(await requireTrustedDevice(req, res, { user: patient, role: 'patient', email: patient.email, name: patient.name }))) {
      return;
    }

    return completePatientLogin(req, res, patient, cleanedEmail);

  } catch (error) {
    console.error('Patient login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Phone OTP Login (Firebase Phone Auth)
// The frontend completes the SMS OTP with Firebase and sends the resulting
// ID token here. We verify it against Google's public keys, match the phone
// number to an existing patient, and issue a normal DocLink session.
export const phoneLogin = async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({
        success: false,
        message: 'Phone verification token is required'
      });
    }

    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(idToken);
    } catch (err) {
      console.error('Firebase token verification failed:', err.message);
      await recordAudit({ action: 'patient.login.failed', success: false, actorRole: 'patient', req, metadata: { reason: 'invalid_firebase_token', method: 'phone_otp' } });
      return res.status(401).json({
        success: false,
        message: 'Phone verification failed. Please request a new code and try again.'
      });
    }

    if (!decoded.phone_number) {
      return res.status(400).json({
        success: false,
        message: 'Verification token does not contain a phone number'
      });
    }

    // Firebase returns E.164 (+92300...); DB stores local format (0300...)
    const phone = normalizePhone(decoded.phone_number);

    const patient = await Patient.findOne({ phone, role: 'patient' });

    if (!patient || patient.isDeleted) {
      await recordAudit({ action: 'patient.login.failed', success: false, actorRole: 'patient', req, metadata: { reason: 'no_account_for_phone', method: 'phone_otp' } });
      return res.status(404).json({
        success: false,
        message: 'No account is linked to this phone number. Please sign up first, or log in with your email.'
      });
    }

    if (patient.isSuspended) {
      await recordAudit({ action: 'patient.login.blocked_suspended', success: false, actorId: patient._id, actorRole: 'patient', actorEmail: patient.email, req, metadata: { method: 'phone_otp' } });
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by the administration. Please contact us to recover your account.'
      });
    }

    patient.lastLogin = new Date();
    await patient.save();

    await syncAppointmentsToPatient(patient);

    const token = generateToken(res, patient._id, 'patient');
    await createAuthSession(req, token);
    await recordAudit({ action: 'patient.login.success', actorId: patient._id, actorRole: 'patient', actorEmail: patient.email, req, metadata: { method: 'phone_otp' } });
    const refreshed = await Patient.findById(patient._id);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: toSafePatientPayload(refreshed)
    });
  } catch (error) {
    console.error('Patient phone login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Find Account by Email (Replaced Phone per user request)
export const findAccountByEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required'
      });
    }

    // Do not reveal whether an account exists (prevents account enumeration, #10).
    // Always respond generically; the OTP step only succeeds for real accounts.
    res.status(200).json({
      success: true,
      message: 'If an account exists for this email, you can proceed to receive a security code.'
    });

  } catch (error) {
    console.error('Find account error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Send OTP — the user picks the channel: WhatsApp (to their registered number)
// or email. Omitting `channel` keeps the old WhatsApp-first / email-fallback
// rule for callers that do not offer a choice.
export const sendOTP = async (req, res) => {
  try {
    const { email, channel, phone } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const requestedChannel = channel === 'whatsapp' || channel === 'email' ? channel : null;

    // Generic response used regardless of account existence (prevents enumeration, #10).
    // The wording follows the REQUESTED channel, never what we actually found,
    // so a real and a missing account reply byte-identically.
    const genericResponse = {
      success: true,
      message: requestedChannel === 'whatsapp'
        ? 'If an account exists for this email, a verification code has been sent to its WhatsApp number.'
        : requestedChannel === 'email'
          ? 'If an account exists for this email, a verification code has been sent to its email address.'
          : 'If an account exists for this email, a verification code has been sent to its WhatsApp number — or to email when WhatsApp is unavailable.'
    };

    const patient = await Patient.findOne({ email: email.toLowerCase().trim(), role: 'patient' });
    if (!patient) {
      return res.status(200).json(genericResponse);
    }

    // 2-minute resend cooldown. Silently skip re-sending rather than surfacing a
    // distinct message that would reveal the account exists.
    if (withinResendCooldown(patient)) {
      return res.status(200).json(genericResponse);
    }

    // WhatsApp may only ever target the number already on file — otherwise a
    // code could be redirected to an attacker's phone and the account taken
    // over. See checkRegisteredPhone for why this is a hard check.
    if (requestedChannel === 'whatsapp') {
      const status = checkRegisteredPhone(patient.phone, phone);
      if (status !== 'match') {
        return res.status(400).json({
          success: false,
          field: 'phone',
          message: status === 'none'
            ? 'There is no WhatsApp number on this account. Please choose email instead.'
            : "That number doesn't match the one registered on this account. Check it and try again, or choose email instead."
        });
      }
    }

    const localOtp = generateOtp();

    // Deliver BEFORE persisting. The gateway picks its own code and its own
    // lifetime, so both must come back before we can record them — and if
    // delivery fails nothing is written, so no dead code is left pending.
    const delivery = await sendVerificationCode({
      email: patient.email,
      name: patient.name,
      phone: patient.phone,
      otp: localOtp,
      channel: requestedChannel,
    });

    await persistPendingOtp(patient, { ...delivery, localOtp });

    res.status(200).json(genericResponse);

  } catch (error) {
    // A channel the user chose refused the message — say so in plain words
    // rather than with a generic 500.
    if (error.userMessage) {
      return res.status(502).json({ success: false, message: error.userMessage });
    }
    console.error('Send OTP error:', error);
    res.status(500).json({ success: false, message: 'Failed to send verification code' });
  }
};

// Verify OTP
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and verification code are required' });
    }

    const patient = await Patient.findOne({
      email: email.toLowerCase().trim(),
      role: 'patient'
    });

    if (!patient) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new one.'
      });
    }

    // Expiry, the 3-attempt lockout and the channel routing (local compare for
    // email, gateway round-trip for WhatsApp) all live in one helper so this
    // controller and resetPassword can never disagree about what a valid code is.
    const verdict = await checkVerificationCode(patient, otp);
    if (!verdict.ok) {
      return res.status(400).json({ success: false, message: verdict.message });
    }

    res.status(200).json({
      success: true,
      message: 'Code verified successfully',
      data: {
        name: patient.name,
        email: patient.email.replace(/(.{2})(.*)(?=@)/, (gp1, gp2, gp3) => gp2 + '*'.repeat(gp3.length))
      }
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ success: false, message: 'Verification failed' });
  }
};

// Reset Password with OTP
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Secure password validation (at least 8 characters, with uppercase, lowercase, and numbers)
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long and contain uppercase, lowercase, and numbers.'
      });
    }

    const patient = await Patient.findOne({
      email: email.toLowerCase().trim(),
      role: 'patient'
    });

    if (!patient) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new one.'
      });
    }

    // Single-use code: unlike signup verification, a password reset must consume
    // the OTP. `deferSave` so the new password and the cleared OTP land in one
    // write (and the password hook runs exactly once).
    const verdict = await checkVerificationCode(patient, otp, {
      clearOnSuccess: true,
      deferSave: true,
    });
    if (!verdict.ok) {
      return res.status(400).json({ success: false, message: verdict.message });
    }

    // OTP correct — update password and commit it together with the cleared OTP.
    patient.password = newPassword;

    await patient.save();

    // Terminate all existing sessions so any previously issued tokens stop working
    await revokeAllSessionsForUser(patient._id, 'patient');

    await recordAudit({ action: 'patient.password_reset', actorId: patient._id, actorRole: 'patient', actorEmail: patient.email, req });

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. Please login with your new password.'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password. Please try again.'
    });
  }
};

// --- Forgot password via Firebase phone SMS ---
// The frontend sends the SMS code with Firebase (like phone login) and gets an
// ID token. We verify the token, match the phone to the account, and reset.

const decodePhoneResetToken = async (idToken) => {
  const decoded = await verifyFirebaseIdToken(idToken);
  if (!decoded.phone_number) {
    const err = new Error('Verification token does not contain a phone number');
    err.status = 400;
    throw err;
  }
  return normalizePhone(decoded.phone_number);
};

// Step after the SMS code is confirmed: return basic account info so the
// user can confirm their identity before setting a new password.
export const verifyPhoneResetToken = async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Phone verification token is required' });
    }

    let phone;
    try {
      phone = await decodePhoneResetToken(idToken);
    } catch (err) {
      console.error('Phone reset token verification failed:', err.message);
      return res.status(err.status || 401).json({
        success: false,
        message: 'Phone verification failed. Please request a new code and try again.'
      });
    }

    const patient = await Patient.findOne({ phone, role: 'patient' });
    if (!patient || patient.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'No account is linked to this phone number.'
      });
    }

    res.status(200).json({
      success: true,
      data: { name: patient.name, email: patient.email }
    });
  } catch (error) {
    console.error('Verify phone reset token error:', error);
    res.status(500).json({ success: false, message: 'Verification failed. Please try again.' });
  }
};

// Final step: reset the password using the Firebase-verified phone number.
export const resetPasswordWithPhone = async (req, res) => {
  try {
    const { idToken, newPassword } = req.body;

    if (!idToken || !newPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long and contain uppercase, lowercase, and numbers.'
      });
    }

    let phone;
    try {
      phone = await decodePhoneResetToken(idToken);
    } catch (err) {
      console.error('Phone reset token verification failed:', err.message);
      return res.status(err.status || 401).json({
        success: false,
        message: 'Phone verification failed. Please request a new code and try again.'
      });
    }

    const patient = await Patient.findOne({ phone, role: 'patient' });
    if (!patient || patient.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'No account is linked to this phone number.'
      });
    }

    patient.password = newPassword;
    patient.otp = undefined;
    patient.otpExpiry = undefined;
    patient.otpAttempts = 0;
    await patient.save();

    // Terminate all existing sessions so any previously issued tokens stop working
    await revokeAllSessionsForUser(patient._id, 'patient');

    await recordAudit({ action: 'patient.password_reset', actorId: patient._id, actorRole: 'patient', actorEmail: patient.email, req, metadata: { method: 'phone_sms' } });

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. Please login with your new password.'
    });
  } catch (error) {
    console.error('Reset password with phone error:', error);
    res.status(500).json({ success: false, message: 'Failed to reset password. Please try again.' });
  }
};

// Patient Logout
export const patientLogout = async (req, res) => {
  try {
    const { revokeSessionByJti } = await import('../utils/sessionService.js');
    if (req.tokenJti) await revokeSessionByJti(req.tokenJti);
  } catch {
    // still succeed locally
  }
  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
};

// Get Patient Profile
export const getPatientProfile = async (req, res) => {
  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const patient = await Patient.findById(req.user._id)
      .select('-password');

    if (!patient || patient.role !== 'patient') {
      // Patient account has been deleted
      // No session to destroy with JWT
      return res.status(401).json({
        success: false,
        message: 'Your account has been removed from the system. Please contact support.'
      });
    }

    await syncAppointmentsToPatient(patient);

    res.status(200).json({
      success: true,
      data: toSafePatientPayload(patient)
    });

  } catch (error) {
    console.error('Get patient profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Upload Profile Image
export const uploadProfileImage = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const patient = await Patient.findById(req.user._id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Delete old profile image if exists and it's not an external URL (like dicebear)
    if (patient.profileImage && !patient.profileImage.startsWith('http')) {
      const oldImagePath = path.join(__dirname, '..', patient.profileImage);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // Save new profile image path
    // If using Cloudinary, req.file.path will be the full URL
    // If using Disk, we save a relative path
    const useCloudinary = process.env.USE_CLOUDINARY === 'true' || (req.file.path && req.file.path.startsWith('http'));
    let profileImage;

    if (useCloudinary && req.file.path.startsWith('http')) {
      profileImage = req.file.path;
    } else {
      profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    // Use findByIdAndUpdate to bypass pre-save hooks and complex validation for simple image update
    const updatedPatient = await Patient.findByIdAndUpdate(
      req.user._id,
      { profileImage },
      { new: true, runValidators: false }
    );

    if (!updatedPatient) {
      return res.status(404).json({ success: false, message: 'Patient not found after update' });
    }

    // [DUAL-ROLE SYNC] If patient has a doctor account with same email, sync the profile picture
    try {
      if (updatedPatient.email) {
        await Doctor.findOneAndUpdate(
          { email: updatedPatient.email.toLowerCase().trim() },
          { profileImage },
          { new: true, runValidators: false }
        );
      }
    } catch (syncError) {
      console.error('Dual-role image sync failed (Patient -> Doctor):', syncError);
      // Non-blocking
    }

    res.status(200).json({
      success: true,
      message: 'Profile image uploaded successfully',
      data: {
        profileImage: updatedPatient.profileImage
      }
    });

  } catch (error) {
    console.error('Upload profile image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload profile image'
    });
  }
};

// Delete Profile Image
export const deleteProfileImage = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const patient = await Patient.findById(req.user._id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Delete image file if exists
    if (patient.profileImage && !patient.profileImage.startsWith('http')) {
      const imagePath = path.join(__dirname, '..', patient.profileImage);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    // Remove profile image from database
    patient.profileImage = null;
    await patient.save();

    res.status(200).json({
      success: true,
      message: 'Profile image deleted successfully'
    });

  } catch (error) {
    console.error('Delete profile image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete profile image'
    });
  }
};

// Update Patient Profile
export const updatePatientProfile = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const { name, phone, city, age, gender, bloodGroup, heightCm, weightKg, medicalConditions, allergies, currentMedicines, basicsCompleted } = req.body;

    // Find and update the patient
    const patient = await Patient.findById(req.user._id);

    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({
        success: false,
        message: 'Patient account not found'
      });
    }

    // Update fields if provided
    if (name) patient.name = name.trim();
    if (phone) patient.phone = phone.trim();
    if (city) patient.city = city.trim();
    if (gender) patient.gender = gender;
    // '' or null explicitly clears the blood group (the questionnaire's
    // "I don't know" and the profile editor both rely on that).
    if (bloodGroup !== undefined) {
        patient.bloodGroup = bloodGroup ? String(bloodGroup).trim() : null;
    }

    // Convert age to DOB if needed, or just store age if you add it to schema
    // For now we'll assume the schema handles what we send or we map purposefully.
    // Based on user.js, it has dateOfBirth, gender, bloodGroup.
    if (age) {
      // Simple conversion: subtract age from current year
      const dob = new Date();
      dob.setFullYear(dob.getFullYear() - parseInt(age));
      patient.dateOfBirth = dob;
    }

    // Sign-in questionnaire answers (estimates are allowed).
    if (heightCm !== undefined && heightCm !== null && heightCm !== '') {
      const h = Number(heightCm);
      patient.heightCm = Number.isFinite(h) && h > 0 ? h : null;
    }
    if (weightKg !== undefined && weightKg !== null && weightKg !== '') {
      const w = Number(weightKg);
      patient.weightKg = Number.isFinite(w) && w > 0 ? w : null;
    }
    if (Array.isArray(medicalConditions)) {
      patient.medicalConditions = medicalConditions
        .map((c) => String(c || '').trim())
        .filter(Boolean)
        .slice(0, 20);
    }
    if (Array.isArray(allergies)) {
      patient.allergies = allergies
        .map((c) => String(c || '').trim())
        .filter(Boolean)
        .slice(0, 20);
    }
    if (Array.isArray(currentMedicines)) {
      patient.currentMedicines = currentMedicines
        .map((c) => String(c || '').trim())
        .filter(Boolean)
        .slice(0, 20);
    }
    if (basicsCompleted !== undefined) {
      patient.basicsCompleted = Boolean(basicsCompleted);
    }

    await patient.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: toSafePatientPayload(patient)
    });

  } catch (error) {
    console.error('Update patient profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Check pending appointments count (to prevent multiple bookings)
export const checkAppointments = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const pendingCount = await Appointment.countDocuments({
      patientId: req.user._id,
      status: 'pending'
    });

    res.status(200).json({
      success: true,
      data: {
        pendingCount,
        canBook: true // Multiple pending appointments now allowed
      }
    });

  } catch (error) {
    console.error('Check appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check appointments',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Book appointment
export const bookAppointment = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in to book an appointment.'
      });
    }

    const { doctorId, doctorName, specialization, consultationFee, preferredDate, preferredTime } = req.body;

    if (!doctorId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor ID is required'
      });
    }

    // ❌ Block self-booking: a doctor with a dual-role patient account cannot book themselves
    const targetDoctor = await Doctor.findById(doctorId).select('email').lean();
    const patientEmailNorm = req.user.email?.toLowerCase().trim();
    const doctorEmailNorm = targetDoctor?.email?.toLowerCase().trim();
    if (patientEmailNorm && doctorEmailNorm && patientEmailNorm === doctorEmailNorm) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book an appointment with your own doctor account.'
      });
    }

    // Check if patient is blocked by the doctor (3-Strikes Rule)
    const BlockedPatient = (await import('../Models/BlockedPatient.js')).default;
    const isBlocked = await BlockedPatient.findOne({
      doctorId,
      patientId: req.user._id,
      isBlocked: true
    });

    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'You are unable to book an appointment with this doctor.'
      });
    }

    // Limit patient to 3 total active (pending/confirmed) appointments
    const activeAppointmentsCount = await Appointment.countDocuments({
      patientId: req.user._id,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (activeAppointmentsCount >= 3) {
      console.log(`[BOOKING_LIMIT] User ${req.user.email} has ${activeAppointmentsCount} active appointments.`);
      return res.status(400).json({
        success: false,
        message: `Appointment limit reached. You currently have ${activeAppointmentsCount} active sessions (Pending or Confirmed). Please wait for these to be completed before booking more.`
      });
    }

    // Reject bookings in the past (compare against server time)
    if (preferredDate) {
      const reqDate = new Date(preferredDate);
      if (Number.isNaN(reqDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid appointment date.'
        });
      }
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      if (reqDate < startOfToday) {
        return res.status(400).json({
          success: false,
          message: 'You cannot book an appointment in the past.'
        });
      }
      // If booking for today, ensure the requested time has not already passed
      if (preferredTime) {
        const now = new Date();
        const reqMinutes = timeToMinutes(preferredTime);
        if (reqDate.toDateString() === now.toDateString() && reqMinutes !== null) {
          const nowMinutes = now.getHours() * 60 + now.getMinutes();
          if (reqMinutes < nowMinutes) {
            return res.status(400).json({
              success: false,
              message: 'You cannot book a time that has already passed today.'
            });
          }
        }
      }
    }

    // Check for overlapping appointments (same date and time)
    if (preferredDate && preferredTime) {
      const targetDate = new Date(preferredDate);
      // We look for appointments that are either pending or confirmed at the same time
      const timeConflict = await Appointment.findOne({
        patientId: req.user._id,
        preferredDate: {
          $gte: new Date(targetDate.setHours(0, 0, 0, 0)),
          $lt: new Date(targetDate.setHours(23, 59, 59, 999))
        },
        preferredTime: preferredTime,
        status: { $in: ['pending', 'confirmed'] }
      }).select('doctorName doctorId');

      if (timeConflict) {
        if (timeConflict.doctorId.toString() === doctorId) {
          return res.status(400).json({
            success: false,
            message: `You already have a pending appointment request with this doctor at ${preferredTime}.`
          });
        } else {
          return res.status(400).json({
            success: false,
            message: `You already have an appointment scheduled with ${timeConflict.doctorName} at this time.`,
            conflictDoctor: timeConflict.doctorName
          });
        }
      }
    }

    // Get patient details
    const patient = await Patient.findById(req.user._id);
    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Get doctor details
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isApproved) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or not verified'
      });
    }

    // Prevent self-booking (Doctor booking with themselves)
    if (patient.email === doctor.email) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book an appointment with yourself.'
      });
    }

    // Server-side slot-capacity guard to prevent two patients booking a full slot.
    // Only blocks when the slot is genuinely full; other cases preserve existing
    // free-request behaviour so legitimate bookings are never rejected.
    if (preferredDate && preferredTime) {
      try {
        const d = new Date(preferredDate);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const availability = await findSlotAvailability(doctorId.toString(), dateStr, preferredTime);
        if (availability && availability.valid === false && availability.message === 'This slot is already booked') {
          return res.status(409).json({
            success: false,
            message: 'This time slot has just been booked by another patient. Please choose a different time.'
          });
        }
      } catch (slotErr) {
        console.error('Slot availability check failed (non-blocking):', slotErr.message);
      }
    }

    // Urgent booking: only allowed when the doctor offers emergency care AND is on duty now.
    // Does not bypass slot capacity or the active-appointment limit.
    const wantsUrgent = req.body.isUrgent === true || req.body.isUrgent === 'true';
    let isUrgent = false;
    if (wantsUrgent) {
      if (!doctor.emergencyAvailableNow) {
        return res.status(400).json({
          success: false,
          message: 'This doctor is not available for emergency bookings right now.'
        });
      }
      isUrgent = true;
    }

    // Create appointment. Authoritative fields (doctor name, specialization) are
    // taken from the doctor record, never trusted from the client request body.
    // Optional reason for the visit, shown to the doctor (plain text, 500 chars max;
    // the global XSS filter has already cleaned it).
    const visitReason = String(req.body.notes || '').replace(/[<>]/g, '').trim().slice(0, 500);

    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId: doctorId,
      patientName: patient.name,
      patientEmail: patient.email,
      patientPhone: patient.phone || 'Not Provided',
      doctorName: doctor.name,
      specialization: doctor.specialization,
      consultationFee: doctor.consultationFee ?? consultationFee,
      preferredDate: preferredDate ? new Date(preferredDate) : undefined,
      preferredTime: preferredTime || undefined,
      duration: parseInt(req.body.duration, 10) || parseInt(doctor.visitDuration, 10) || 10,
      clinicName: req.body.clinicName || 'Main Clinic',
      city: req.body.city || '',
      status: 'pending',
      isUrgent,
      notes: isUrgent
        ? `URGENT: Emergency booking request${visitReason ? ` — ${visitReason}` : ''}`
        : (visitReason || undefined)
    });

    // ⚡ INVALIDATE CACHE TO PREVENT OVERBOOKING
    if (docSlotsCache.has(doctorId.toString())) {
      docSlotsCache.delete(doctorId.toString());
    }

    // Send notification email to patient
    sendAppointmentRequestEmail(
      patient.email,
      patient.name,
      doctor.name,
      appointment.preferredDate,
      appointment.preferredTime
    ).catch(err => console.error('Failed to send appointment request email:', err));

    res.status(201).json({
      success: true,
      message: isUrgent
        ? 'Urgent appointment request submitted. It will appear first on the doctor\'s queue.'
        : 'Appointment request submitted successfully. The doctor will confirm your appointment.',
      data: appointment
    });

  } catch (error) {
    // Atomic double-booking guard: unique slotKey index rejected a concurrent booking.
    if (error && error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This time slot has just been booked by another patient. Please choose a different time.'
      });
    }
    console.error('Book appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to book appointment. Please try again.'
    });
  }
};

// Get patient appointments
export const getPatientAppointments = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    await syncAppointmentsToPatient(req.user);

    const email = req.user.email?.toLowerCase().trim();
    const appointmentQuery = email
      ? { $or: [{ patientId: req.user._id }, { patientEmail: email }] }
      : { patientId: req.user._id };

    const appointments = await Appointment.find(appointmentQuery)
      .populate('doctorId', 'name specialization city clinicName consultationFee phone email hospital profileImage')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });

  } catch (error) {
    console.error('Get patient appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Cancel Appointment (Patient)
export const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { cancellationReason } = req.body;
    const patientId = req.user._id;

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (!patientOwnsAppointment(appointment, req.user)) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this appointment' });
    }

    if (appointment.patientId.toString() !== req.user._id.toString()) {
      appointment.patientId = req.user._id;
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a completed appointment' });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Appointment is already cancelled' });
    }

    appointment.status = 'cancelled';
    appointment.cancelledBy = 'patient';
    appointment.cancellationReason = cancellationReason || 'Cancelled by patient';
    appointment.cancelledAt = new Date();

    await appointment.save();

    // ⚡ INVALIDATE CACHE TO RE-OPEN THE SLOT
    if (docSlotsCache.has(appointment.doctorId.toString())) {
      docSlotsCache.delete(appointment.doctorId.toString());
    }

    // Notify Patient
    sendCancellationEmail(
      appointment.patientEmail,
      appointment.patientName,
      `Dr. ${appointment.doctorName}`,
      appointment.appointmentDate || appointment.preferredDate,
      appointment.appointmentTime || appointment.preferredTime,
      'patient',
      appointment.cancellationReason
    ).catch(err => console.error('Error sending cancellation email to patient:', err));

    // Notify Doctor
    try {
      const doctor = await Doctor.findById(appointment.doctorId);
      if (doctor && doctor.email) {
        sendCancellationEmail(
          doctor.email,
          doctor.name,
          appointment.patientName,
          appointment.appointmentDate || appointment.preferredDate,
          appointment.appointmentTime || appointment.preferredTime,
          'patient',
          appointment.cancellationReason
        ).catch(err => console.error('Error sending cancellation email to doctor:', err));
      }
    } catch (err) {
      console.error('Failed to notify doctor of cancellation:', err);
    }

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: appointment
    });

  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel appointment' });
  }
};

// Delete Appointment (Patient - Only for Cancelled or Completed)
export const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const patientId = req.user._id;

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (!patientOwnsAppointment(appointment, req.user)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this appointment' });
    }

    if (appointment.patientId.toString() !== req.user._id.toString()) {
      appointment.patientId = req.user._id;
      await appointment.save();
    }

    // Only allow deletion of cancelled or completed appointments
    if (appointment.status === 'pending' || appointment.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: `Cannot delete a ${appointment.status} appointment. Please cancel it first if not needed.`
      });
    }

    await Appointment.findByIdAndDelete(id);

    // ⚡ INVALIDATE CACHE
    if (docSlotsCache.has(appointment.doctorId.toString())) {
      docSlotsCache.delete(appointment.doctorId.toString());
    }

    res.status(200).json({
      success: true,
      message: 'Appointment record removed from history'
    });

  } catch (error) {
    console.error('Delete appointment error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete appointment' });
  }
};


// Submit Review
export const submitReview = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const { appointmentId, rating, comment } = req.body;

    const Appointment = (await import('../Models/Appointment.js')).default;
    const Review = (await import('../Models/Review.js')).default;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      patientId: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Reviews are only allowed for appointments that have actually taken place.
    if (appointment.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'You can only review a doctor after your appointment is completed.'
      });
    }

    // Check if already reviewed
    const existingReview = await Review.findOne({ appointmentId });
    if (existingReview) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this appointment' });
    }

    const review = await Review.create({
      doctorId: appointment.doctorId,
      patientId: req.user._id,
      appointmentId,
      rating,
      comment
    });

    // Mark appointment as reviewed
    appointment.isReviewed = true;
    await appointment.save();

    // ⚡ SYNC RATINGS: Update doctor's cached rating and count
    try {
      const { updateDoctorRating } = await import('../utils/ratingUtils.js');
      await updateDoctorRating(appointment.doctorId);
    } catch (syncError) {
      console.error('[RATING_SYNC_ERROR] Post-submission sync failed:', syncError.message);
    }

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review
    });

  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit review' });
  }
};

// Get Doctor Availability Slots
export const getDoctorSlots = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { clinicId } = req.query;

    const cacheKey = clinicId ? `${doctorId}:${clinicId}` : doctorId.toString();
    const cachedData = docSlotsCache.get(cacheKey);
    if (cachedData && (Date.now() - cachedData.timestamp < 5 * 60 * 1000)) {
      return res.status(200).json({ success: true, data: cachedData.data, source: 'cache' });
    }

    const doctor = await Doctor.findById(doctorId).select('_id');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const slotsData = await generateDoctorSlots(doctorId, 14, clinicId ? { clinicId } : {});
    docSlotsCache.set(cacheKey, { timestamp: Date.now(), data: slotsData });

    res.status(200).json({ success: true, data: slotsData, source: 'database' });
  } catch (error) {
    console.error('Get doctor slots error:', error);
    res.status(500).json({ success: false, message: 'Schedule sync failed' });
  }
};

// Get Doctor Reviews (Public/Patient)
export const getDoctorReviews = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const cleanId = doctorId ? doctorId.trim() : null;

    if (!cleanId || !mongoose.Types.ObjectId.isValid(cleanId)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }

    // 1. Primary search by Object ID
    let reviews = await Review.find({ doctorId: cleanId })
      .populate('patientId', 'name profileImage profilePicture')
      .sort({ createdAt: -1 })
      .lean();

    // 2. Fallback: If empty, find by doctor's manual name
    if (reviews.length === 0) {
      const doctor = await Doctor.findById(cleanId).lean();
      if (doctor) {
        reviews = await Review.find({ manualDoctorName: doctor.name }).lean();
      }
    }

    // Map reviews to ensure frontend compatibility
    const processedReviews = reviews.map(r => ({
      ...r,
      _id: r._id.toString(),
      patientName: r.patientId?.name || r.manualPatientName || 'Verified Patient',
      patientImage: r.patientId?.profileImage || r.patientId?.profilePicture || r.manualPatientImage || null
    }));

    res.status(200).json({
      success: true,
      data: processedReviews
    });
  } catch (error) {
    console.error('Final Review Sync Error:', error);
    res.status(200).json({ success: true, data: [] });
  }
};

// Middleware to check if patient is authenticated
export const requirePatientAuth = async (req, res, next) => {
  try {
    if (!req.user || req.userRole !== 'patient') {
      return res.status(401).json({
        success: false,
        message: 'Patient authentication required'
      });
    }

    // Verify patient still exists (in case they were deleted)
    const patient = await Patient.findById(req.user._id);

    if (!patient || patient.role !== 'patient') {
      // Patient account has been deleted
      return res.status(401).json({
        success: false,
        message: 'Your account has been removed from the system. Please contact support.'
      });
    }

    next();
  } catch (error) {
    console.error('Patient auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }

};

/** Finishes a patient sign-in: session, audit, payload. */
export const completePatientLogin = async (req, res, patient, cleanedEmail) => {
    // Update last login
    patient.lastLogin = new Date();
    await patient.save();

    await syncAppointmentsToPatient(patient);

    const token = generateToken(res, patient._id, 'patient');
    await createAuthSession(req, token);
    await recordAudit({ action: 'patient.login.success', actorId: patient._id, actorRole: 'patient', actorEmail: cleanedEmail, req });
    const refreshed = await Patient.findById(patient._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: toSafePatientPayload(refreshed)
    });
};
