import crypto from 'crypto';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';
import generateToken from '../utils/generateToken.js';
import { sendSMS } from '../config/smsService.js';
import { normalizePhone } from '../utils/phoneNormalization.js';
import { generateDoctorSlots, getWeeklyScheduleTemplate, findSlotAvailability } from '../utils/slotEngine.js';
import { docSlotsCache } from '../Controller/patientController.js';
import Appointment from '../Models/Appointment.js';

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

// ─── Assistant: Dashboard, Appointments, Patient History ─────────────────────

const getLinkedDoctorId = (req) => {
    if (req.userRole === 'assistant') return req.user.doctorId;
    return req.user._id;
};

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
            .sort({ appointmentDate: 1, preferredDate: 1, createdAt: -1 })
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
        } else if (status === 'completed') {
            appointment.status = 'completed';
        } else if (status === 'cancelled' || status === 'rejected') {
            appointment.status = 'cancelled';
            appointment.cancelledBy = 'doctor';
            appointment.cancellationReason = cancellationReason || 'Cancelled by clinic';
            appointment.cancelledAt = new Date();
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
        const cacheKey = doctorId;
        const cached = docSlotsCache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp < 5 * 60 * 1000)) {
            return res.json({ success: true, data: cached.data, schedule: cached.schedule, source: 'cache' });
        }

        const doctor = await Doctor.findById(doctorId).select('name clinics timings visitDuration clinicName city consultationFee specialization isApproved verificationStatus');
        if (!doctor) {
            return res.status(404).json({ success: false, message: 'Doctor not found' });
        }

        const [slotsData, schedule] = await Promise.all([
            generateDoctorSlots(doctorId),
            Promise.resolve(getWeeklyScheduleTemplate(doctor))
        ]);

        docSlotsCache.set(cacheKey, { timestamp: Date.now(), data: slotsData, schedule });

        res.json({ success: true, data: slotsData, schedule, source: 'database' });
    } catch (error) {
        console.error('Assistant slots error:', error);
        res.status(500).json({ success: false, message: 'Failed to load fixed slots' });
    }
};

export const bookAssistantSlotAppointment = async (req, res) => {
    try {
        const doctorId = getLinkedDoctorId(req);
        const { patientId, date, time, notes } = req.body;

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

        const slotCheck = await findSlotAvailability(doctorId, date, time);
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
            duration: slot.duration || 30,
            clinicName: slot.clinicName || 'Main Clinic',
            city: slot.city || '',
            status: 'confirmed',
            confirmedAt: new Date(),
            notes: notes || 'Booked at clinic desk (fixed slot)',
            bookedVia: 'clinic_assistant'
        });

        if (docSlotsCache.has(doctorId.toString())) {
            docSlotsCache.delete(doctorId.toString());
        }

        res.status(201).json({
            success: true,
            message: `Fixed slot booked for ${patient.name} at ${slot.displayTime}`,
            data: appointment
        });
    } catch (error) {
        console.error('Book assistant slot error:', error);
        res.status(500).json({ success: false, message: 'Failed to book fixed slot' });
    }
};
