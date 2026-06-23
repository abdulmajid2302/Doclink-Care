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
