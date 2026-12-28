import Patient from '../Models/Patient.js';
import Appointment from '../Models/Appointment.js';
import { normalizePhone } from './phoneNormalization.js';

/**
 * Find an existing patient by email first, then by phone.
 * Email match wins so assistant-entered email links to the right account.
 */
export const findPatientByEmailOrPhone = async (email, phone) => {
    const cleanedEmail = email?.toLowerCase().trim();
    const normalizedPhone = phone ? normalizePhone(phone) : '';

    if (cleanedEmail) {
        const byEmail = await Patient.findOne({
            email: cleanedEmail,
            isDeleted: { $ne: true }
        });
        if (byEmail) return byEmail;
    }

    if (normalizedPhone) {
        const byPhone = await Patient.findOne({
            isDeleted: { $ne: true },
            $or: [{ phone: normalizedPhone }, { phone: phone?.trim() }]
        });
        if (byPhone) return byPhone;
    }

    return null;
};

/**
 * Attach clinic-desk appointments to the logged-in patient when they used
 * the same email or phone but a different patientId was stored at booking time.
 */
export const syncAppointmentsToPatient = async (patient) => {
    if (!patient?._id) return { updated: 0 };

    const email = patient.email?.toLowerCase().trim();
    const phone = patient.phone ? normalizePhone(patient.phone) : '';

    const relinkConditions = [];

    if (email) relinkConditions.push({ patientEmail: email });
    if (phone) relinkConditions.push({ patientPhone: phone });

    if (!relinkConditions.length) return { updated: 0 };

    const result = await Appointment.updateMany(
        {
            $or: relinkConditions,
            patientId: { $ne: patient._id }
        },
        {
            $set: {
                patientId: patient._id,
                patientName: patient.name,
                patientEmail: email || patient.email,
                patientPhone: phone || patient.phone || ''
            }
        }
    );

    return { updated: result.modifiedCount || 0 };
};

/**
 * Full patient payload for login/signup responses and localStorage.
 */
export const toSafePatientPayload = (patient, extras = {}) => {
    if (!patient) return null;
    return {
        _id: patient._id,
        name: patient.name || '',
        email: patient.email || '',
        phone: patient.phone || '',
        role: patient.role || 'patient',
        dateOfBirth: patient.dateOfBirth || null,
        gender: patient.gender || '',
        bloodGroup: patient.bloodGroup || '',
        heightCm: patient.heightCm ?? null,
        weightKg: patient.weightKg ?? null,
        medicalConditions: patient.medicalConditions || [],
        allergies: patient.allergies || [],
        currentMedicines: patient.currentMedicines || [],
        basicsCompleted: Boolean(patient.basicsCompleted),
        profileImage: patient.profileImage || null,
        createdVia: patient.createdVia || 'self',
        // True when the account signs in with Google (no password to confirm with).
        signsInWithGoogle: Boolean(patient.googleId),
        signsInWithApple: Boolean(patient.appleId),
        mustChangePassword: patient.mustChangePassword || false,
        lastLogin: patient.lastLogin || null,
        createdAt: patient.createdAt || null,
        isAuthenticated: true,
        ...extras
    };
};

/**
 * Fill only empty profile fields from a signup/update form.
 * Never overwrites data the clinic assistant already set.
 */
export const mergePatientProfile = (existing, updates) => {
    if (updates.name?.trim() && !existing.name?.trim()) {
        existing.name = updates.name.trim();
    }
    if (updates.gender && !existing.gender) existing.gender = updates.gender;
    if (updates.dateOfBirth && !existing.dateOfBirth) {
        existing.dateOfBirth = updates.dateOfBirth instanceof Date
            ? updates.dateOfBirth
            : new Date(updates.dateOfBirth);
    }
    if (updates.bloodGroup?.trim()) {
        if (!existing.bloodGroup || existing.createdVia === 'clinic_assistant') {
            existing.bloodGroup = updates.bloodGroup.trim();
        }
    }
    if (updates.phone) {
        const normalized = normalizePhone(updates.phone);
        if (!existing.phone) existing.phone = normalized;
    }
    return existing;
};

/**
 * Link Google sign-in to an existing clinic account without wiping clinic profile data.
 */
export const mergeGoogleWithClinicProfile = (patient, { name, picture, googleId }) => {
    if (googleId) patient.googleId = googleId;

    if (picture && !patient.profileImage) {
        patient.profileImage = picture;
    }

    // Keep clinic-assistant name; only use Google display name if none exists
    if (!patient.name?.trim() && name?.trim()) {
        patient.name = name.trim();
    }

    if (patient.createdVia === 'clinic_assistant') {
        patient.mustChangePassword = false;
    }

    return patient;
};
