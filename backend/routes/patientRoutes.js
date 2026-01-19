import express from 'express';
import {
  patientSignup,
  patientLogin,
  patientLogout,
  getPatientProfile,
  checkAppointments,
  bookAppointment,
  getPatientAppointments,
  requirePatientAuth,
  submitReview,
  getDoctorSlots,
  resetPassword,
  findAccountByPhone,
  sendOTP,
  verifyOTP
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
router.post('/reset-password', resetPassword);
router.post('/find-account', findAccountByPhone);
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);

// Protected patient routes
router.post('/logout', requirePatientAuth, patientLogout);
router.get('/profile', requirePatientAuth, getPatientProfile);
router.get('/appointments/check', requirePatientAuth, checkAppointments);
router.post('/appointments/book', requirePatientAuth, bookAppointment);
router.get('/appointments', requirePatientAuth, getPatientAppointments);
router.post('/appointments/review', requirePatientAuth, submitReview);
router.get('/doctors/:doctorId/slots', requirePatientAuth, getDoctorSlots);

export default router;