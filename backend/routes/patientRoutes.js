import express from 'express';
import {
  patientSignup,
  patientLogin,
  patientLogout,
  getPatientProfile,
  checkAppointments,
  bookAppointment,
  getPatientAppointments,
  requirePatientAuth
} from '../Controller/patientController.js';

const router = express.Router();

// Debug: Log route registration
console.log('📋 Registering patient routes...');
console.log('  - POST /api/patient/signup');
console.log('  - POST /api/patient/login');

// Test route to verify patient routes are working
router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Patient routes are working!',
    timestamp: new Date().toISOString()
  });
});

// Public routes
router.post('/signup', patientSignup);
router.post('/login', patientLogin);

// Protected patient routes
router.post('/logout', requirePatientAuth, patientLogout);
router.get('/profile', requirePatientAuth, getPatientProfile);
router.get('/appointments/check', requirePatientAuth, checkAppointments);
router.post('/appointments/book', requirePatientAuth, bookAppointment);
router.get('/appointments', requirePatientAuth, getPatientAppointments);

export default router;

