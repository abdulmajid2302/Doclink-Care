import express from 'express';
import { requireAuth, requireDoctor, requireAssistant } from '../middleware/authMiddleware.js';
import {
    assistantLogin,
    getAssistantProfile,
    getAssistants,
    createAssistant,
    toggleAssistantStatus,
    deleteAssistant,
    getClinicPatients,
    checkPatientPhone,
    registerClinicPatient
} from '../Controller/clinicController.js';

const router = express.Router();

// Public assistant auth
router.post('/assistant/login', assistantLogin);

// Assistant routes
router.get('/assistant/profile', requireAuth, requireAssistant, getAssistantProfile);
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
