import Admin from '../Models/Admin.js';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';

export const isEmailUniqueGlobally = async (email) => {
    const cleanedEmail = email?.toLowerCase().trim();
    if (!cleanedEmail) return false;

    const activeFilter = { email: cleanedEmail, isDeleted: { $ne: true } };

    const [admin, assistant, doctor, patient] = await Promise.all([
        Admin.findOne({ email: cleanedEmail }),
        ClinicAssistant.findOne(activeFilter),
        Doctor.findOne(activeFilter),
        Patient.findOne(activeFilter),
    ]);

    return !admin && !assistant && !doctor && !patient;
};

/**
 * Assistant email rules:
 * - Block: admin, any doctor, another assistant
 * - Allow: same email as an existing patient (dual-role receptionist + patient)
 */
export const isEmailAllowedForAssistant = async (email, options = {}) => {
    const { excludeAssistantId = null } = options;
    const cleanedEmail = email?.toLowerCase().trim();
    if (!cleanedEmail) {
        return { allowed: false, message: 'A valid email is required.' };
    }

    const activeFilter = { email: cleanedEmail, isDeleted: { $ne: true } };

    const assistantQuery = { ...activeFilter };
    if (excludeAssistantId) {
        assistantQuery._id = { $ne: excludeAssistantId };
    }

    const [admin, doctor, otherAssistant] = await Promise.all([
        Admin.findOne({ email: cleanedEmail }),
        Doctor.findOne(activeFilter),
        ClinicAssistant.findOne(assistantQuery),
    ]);

    if (admin) {
        return { allowed: false, message: 'This email is reserved and cannot be used for a clinic assistant.' };
    }
    if (doctor) {
        return {
            allowed: false,
            message: 'This email is already registered as a doctor. Clinic assistants must use a different email than any doctor account.',
        };
    }
    if (otherAssistant) {
        return { allowed: false, message: 'This email is already registered as a clinic assistant.' };
    }

    return { allowed: true };
};
