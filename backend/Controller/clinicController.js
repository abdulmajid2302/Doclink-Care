import crypto from 'crypto';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';
import generateToken from '../utils/generateToken.js';
import { sendSMS } from '../config/smsService.js';
import { normalizePhone } from '../utils/phoneNormalization.js';

const FRONTEND_URL = process.env.FRONTEND_URL || 'https://doclink.life';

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
    const doctor = await Doctor.findById(doctorId).select('name specialization clinics clinicName isApproved verificationStatus');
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

        const assistant = await ClinicAssistant.findOne({ email: email.toLowerCase().trim() });
        if (!assistant || !assistant.isActive) {
            return res.status(401).json({ success: false, message: 'Invalid credentials or inactive account' });
        }

        const isMatch = await assistant.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const doctor = await getDoctorContext(assistant.doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Linked doctor account is not active' });
        }

        const token = generateToken(res, assistant._id, 'assistant');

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
        console.error('Assistant login error:', error);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
};

export const getAssistantProfile = async (req, res) => {
    try {
        const doctor = await getDoctorContext(req.user.doctorId);
        if (!doctor) {
            return res.status(403).json({ success: false, message: 'Linked doctor account is not active' });
        }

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
                clinicName: doctor.clinics?.[0]?.clinicName || doctor.clinicName || `${doctor.name}'s Clinic`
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
        const assistants = await ClinicAssistant.find({ doctorId: req.user._id })
            .select('-password')
            .sort({ createdAt: -1 });

        res.json({ success: true, data: assistants });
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

        const existing = await ClinicAssistant.findOne({ email: email.toLowerCase().trim() });
        if (existing) {
            return res.status(409).json({ success: false, message: 'An assistant with this email already exists' });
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
        const assistant = await ClinicAssistant.findOne({ _id: req.params.id, doctorId: req.user._id });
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
        const assistant = await ClinicAssistant.findOneAndDelete({ _id: req.params.id, doctorId: req.user._id });
        if (!assistant) {
            return res.status(404).json({ success: false, message: 'Assistant not found' });
        }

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

        const normalized = normalizePhone(phone);
        const existing = await Patient.findOne({
            $or: [{ phone: normalized }, { phone: phone.trim() }],
            isDeleted: { $ne: true }
        }).select('name email phone');

        res.json({
            success: true,
            exists: !!existing,
            data: existing || null
        });
    } catch (error) {
        console.error('Check phone error:', error);
        res.status(500).json({ success: false, message: 'Failed to check phone' });
    }
};

export const registerClinicPatient = async (req, res) => {
    try {
        const { name, phone, email, gender, dateOfBirth } = req.body;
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

        let existing = await Patient.findOne({
            $or: [{ phone: normalizedPhone }, { phone: phone.trim() }],
            isDeleted: { $ne: true }
        });

        if (existing) {
            if (!existing.registeredByDoctor) {
                existing.registeredByDoctor = doctorId;
                if (assistantId) existing.registeredByAssistant = assistantId;
                await existing.save();
            }

            return res.status(200).json({
                success: true,
                message: 'Patient already has a DocLink account',
                isExisting: true,
                data: {
                    _id: existing._id,
                    name: existing.name,
                    email: existing.email,
                    phone: existing.phone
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

        res.status(201).json({
            success: true,
            message: 'Patient registered successfully',
            isExisting: false,
            data: {
                _id: patient._id,
                name: patient.name,
                email: patient.email,
                phone: patient.phone,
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
