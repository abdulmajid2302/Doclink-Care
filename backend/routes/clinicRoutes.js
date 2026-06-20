import express from 'express';
import { requireAuth, requireDoctor, requireAssistant } from '../middleware/authMiddleware.js';
import {
    assistantLogin,
    assistantGoogleLogin,
    findAssistantAccountByEmail,
    sendAssistantOTP,
    verifyAssistantOTP,
    resetAssistantPassword,
    getAssistantProfile,
    getAssistants,
    createAssistant,
    toggleAssistantStatus,
    deleteAssistant,
    getClinicPatients,
    checkPatientPhone,
    registerClinicPatient,
    getAssistantDashboardStats,
    getAssistantAppointments,
    updateAssistantAppointment,
    getAssistantPatientHistory,
    exportAssistantPatients,
    getAssistantWeeklySchedule,
    getAssistantSlots,
    bookAssistantSlotAppointment,
    registerWalkInAndBook
} from '../Controller/clinicController.js';

const router = express.Router();

// Public assistant auth
router.post('/assistant/login', assistantLogin);
router.post('/assistant/google-login', assistantGoogleLogin);
router.post('/assistant/find-account', findAssistantAccountByEmail);
router.post('/assistant/send-otp', sendAssistantOTP);
router.post('/assistant/verify-otp', verifyAssistantOTP);
router.post('/assistant/reset-password', resetAssistantPassword);

// Assistant routes
router.get('/assistant/profile', requireAuth, requireAssistant, getAssistantProfile);
router.get('/assistant/dashboard-stats', requireAuth, requireAssistant, getAssistantDashboardStats);
router.get('/assistant/appointments', requireAuth, requireAssistant, getAssistantAppointments);
router.put('/assistant/appointments/:id/status', requireAuth, requireAssistant, updateAssistantAppointment);
router.get('/assistant/patient-history', requireAuth, requireAssistant, getAssistantPatientHistory);
router.get('/assistant/schedule', requireAuth, requireAssistant, getAssistantWeeklySchedule);
router.get('/assistant/slots', requireAuth, requireAssistant, getAssistantSlots);
router.post('/assistant/appointments/book-slot', requireAuth, requireAssistant, bookAssistantSlotAppointment);
router.post('/assistant/walk-in', requireAuth, requireAssistant, registerWalkInAndBook);
router.get('/assistant/patients/export', requireAuth, requireAssistant, exportAssistantPatients);
router.get('/assistant/patients', requireAuth, requireAssistant, getClinicPatients);
router.get('/assistant/patients/check-phone/:phone', requireAuth, requireAssistant, checkPatientPhone);
router.post('/assistant/patients/register', requireAuth, requireAssistant, registerClinicPatient);

// Doctor clinic management routes
router.get('/assistants', requireAuth, requireDoctor, getAssistants);
router.post('/assistants', requireAuth, requireDoctor, createAssistant);
router.put('/assistants/:id/toggle', requireAuth, requireDoctor, toggleAssistantStatus);
router.delete('/assistants/:id', requireAuth, requireDoctor, deleteAssistant);
router.get('/patients', requireAuth, requireDoctor, getClinicPatients);
router.get('/patients/check-phone/:phone', requireAuth, requireDoctor, checkPatientPhone);
router.post('/patients/register', requireAuth, requireDoctor, registerClinicPatient);

export default router;
