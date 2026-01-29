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
  getDoctorReviews,
  resetPassword,
  findAccountByPhone,
  sendOTP,
  verifyOTP,
  updatePatientProfile,
  uploadProfileImage,
  deleteProfileImage
} from '../Controller/patientController.js';
import { getAIRecommendation } from '../Controller/aiController.js';
import uploadProfile from '../config/multerProfile.js';

const router = express.Router();

// Logging middleware for patient routes
router.use((req, res, next) => {
  console.log(`[PATIENT-ROUTE] ${req.method} ${req.path}`);
  next();
});

// Public routes
router.post('/signup', patientSignup);
router.post('/login', patientLogin);
router.post('/reset-password', resetPassword);
router.post('/find-account', findAccountByPhone);
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);
router.get('/doctors/:doctorId/reviews', getDoctorReviews); // Made public so guests can see reviews

// Protected routes
router.post('/logout', requirePatientAuth, patientLogout);
router.get('/profile', requirePatientAuth, getPatientProfile);
router.put('/profile', requirePatientAuth, updatePatientProfile);
// Profile Image Routes
router.post('/profile/upload-image', requirePatientAuth, uploadProfile.single('profileImage'), uploadProfileImage);
router.delete('/profile/delete-image', requirePatientAuth, deleteProfileImage);

// Appointment routes
router.get('/appointments/check', requirePatientAuth, checkAppointments);
router.post('/appointments/book', requirePatientAuth, bookAppointment);
router.get('/appointments', requirePatientAuth, getPatientAppointments);
router.post('/appointments/review', requirePatientAuth, submitReview);
router.get('/doctors/:doctorId/slots', requirePatientAuth, getDoctorSlots);
router.post('/ai-recommend', requirePatientAuth, getAIRecommendation);


export default router;