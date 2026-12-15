import express from 'express';
import { requireAuth, requireDoctor, requireAssistant, requireClinicStaff } from '../middleware/authMiddleware.js';
import { getQueue, checkIn, callNext, updateQueueEntry } from '../Controller/queueController.js';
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
    lookupClinicPatient,
    changeAssistantPassword,
    sendAssistantChangePasswordOTP,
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
import { getMySessions, revokeMySession, revokeMyOtherSessions, logoutCurrentSession } from '../Controller/sessionController.js';
import { listMyTasks, updateMyTaskStatus } from '../Controller/taskController.js';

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
router.post('/assistant/logout', requireAuth, requireAssistant, logoutCurrentSession);
router.get('/assistant/sessions', requireAuth, requireAssistant, getMySessions);
router.delete('/assistant/sessions/:id', requireAuth, requireAssistant, revokeMySession);
router.post('/assistant/sessions/revoke-others', requireAuth, requireAssistant, revokeMyOtherSessions);
router.get('/assistant/dashboard-stats', requireAuth, requireAssistant, getAssistantDashboardStats);
router.get('/assistant/appointments', requireAuth, requireAssistant, getAssistantAppointments);
router.put('/assistant/appointments/:id/status', requireAuth, requireAssistant, updateAssistantAppointment);
router.get('/assistant/patient-history', requireAuth, requireAssistant, getAssistantPatientHistory);
router.get('/assistant/schedule', requireAuth, requireAssistant, getAssistantWeeklySchedule);
router.get('/assistant/slots', requireAuth, requireAssistant, getAssistantSlots);
router.post('/assistant/appointments/book-slot', requireAuth, requireAssistant, bookAssistantSlotAppointment);
router.post('/assistant/walk-in', requireAuth, requireAssistant, registerWalkInAndBook);
router.get('/assistant/patients/export', requireAuth, requireAssistant, exportAssistantPatients);
router.get('/assistant/patients/lookup', requireAuth, requireAssistant, lookupClinicPatient);
router.get('/assistant/patients/check-phone/:phone', requireAuth, requireAssistant, checkPatientPhone);
router.get('/assistant/patients', requireAuth, requireAssistant, getClinicPatients);
router.post('/assistant/patients/register', requireAuth, requireAssistant, registerClinicPatient);
router.put('/assistant/change-password', requireAuth, requireAssistant, changeAssistantPassword);
router.post('/assistant/change-password/send-otp', requireAuth, requireAssistant, sendAssistantChangePasswordOTP);

// Smart Task Delegation — tasks the doctor delegated to this assistant
router.get('/assistant/tasks', requireAuth, requireAssistant, listMyTasks);
router.put('/assistant/tasks/:id/status', requireAuth, requireAssistant, updateMyTaskStatus);

// Live clinic queue — shared by the doctor and the doctor's assistants
router.get('/queue', requireAuth, requireClinicStaff, getQueue);
router.post('/queue/call-next', requireAuth, requireClinicStaff, callNext);
router.post('/queue/:id/check-in', requireAuth, requireClinicStaff, checkIn);
router.put('/queue/:id', requireAuth, requireClinicStaff, updateQueueEntry);

// Doctor clinic management routes
router.get('/assistants', requireAuth, requireDoctor, getAssistants);
router.post('/assistants', requireAuth, requireDoctor, createAssistant);
router.put('/assistants/:id/toggle', requireAuth, requireDoctor, toggleAssistantStatus);
router.delete('/assistants/:id', requireAuth, requireDoctor, deleteAssistant);
router.get('/patients', requireAuth, requireDoctor, getClinicPatients);
router.get('/patients/check-phone/:phone', requireAuth, requireDoctor, checkPatientPhone);
router.post('/patients/register', requireAuth, requireDoctor, registerClinicPatient);

export default router;
