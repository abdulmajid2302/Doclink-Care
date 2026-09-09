import express from 'express';

import { requireAuth, requirePatient } from '../middleware/authMiddleware.js';
import {
  patientSignup,
  patientLogin,
  phoneLogin,
  patientLogout,
  getPatientProfile,
  checkAppointments,
  bookAppointment,
  getPatientAppointments,
  submitReview,
  getDoctorSlots,
  getDoctorReviews,
  resetPassword,
  verifyPhoneResetToken,
  resetPasswordWithPhone,
  findAccountByEmail,
  sendOTP,
  verifyOTP,
  uploadProfileImage,
  deleteProfileImage,
  cancelAppointment,
  deleteAppointment,
  googleLogin,
  updatePatientProfile
} from '../Controller/patientController.js';
import { getPublicAnnouncements } from '../Controller/adminController.js';
import { getAIRecommendation, transcribeAudio, getAIHelp, getSpeech, analyzeLabReport } from '../Controller/aiController.js';
import { getMySessions, revokeMySession, revokeMyOtherSessions } from '../Controller/sessionController.js';
import uploadAudio from '../config/multerAudio.js';
import uploadProfile from '../config/multerProfileCloudinary.js';
import {
  checkQuestionSafety,
  submitQuestion,
  getPatientQuestions,
  acknowledgeEmergencyAction
} from '../Controller/healthQuestionController.js';

import { verifyCaptcha } from '../middleware/captchaMiddleware.js';

const router = express.Router();

// Logging middleware for patient routes
router.use((req, res, next) => {
  console.log(`[PATIENT-ROUTE] ${req.method} ${req.path}`);
  next();
});

// Public routes
router.post('/signup', verifyCaptcha, patientSignup);
router.post('/login', verifyCaptcha, patientLogin);
router.post('/phone-login', verifyCaptcha, phoneLogin);
router.post('/google-login', verifyCaptcha, googleLogin);
router.post('/reset-password', verifyCaptcha, resetPassword);
router.post('/verify-phone-reset', verifyPhoneResetToken);
router.post('/reset-password-phone', resetPasswordWithPhone);
router.post('/find-account', findAccountByEmail);
router.post('/send-otp', verifyCaptcha, sendOTP);
router.post('/verify-otp', verifyOTP);
router.get('/doctors/:doctorId/reviews', getDoctorReviews); // Made public so guests can see reviews

// Protected routes
router.post('/logout', requireAuth, requirePatient, patientLogout);
router.get('/sessions', requireAuth, requirePatient, getMySessions);
router.delete('/sessions/:id', requireAuth, requirePatient, revokeMySession);
router.post('/sessions/revoke-others', requireAuth, requirePatient, revokeMyOtherSessions);
router.get('/profile', requireAuth, requirePatient, getPatientProfile);
router.put('/profile', requireAuth, requirePatient, updatePatientProfile);
// Profile Image Routes
router.post('/profile/upload-image', requireAuth, requirePatient, uploadProfile.single('profileImage'), uploadProfileImage);
router.delete('/profile/delete-image', requireAuth, requirePatient, deleteProfileImage);

// Appointment routes
router.get('/appointments/check', requireAuth, requirePatient, checkAppointments);
router.post('/appointments/book', requireAuth, requirePatient, bookAppointment);
router.get('/appointments', requireAuth, requirePatient, getPatientAppointments);
router.put('/appointments/:id/cancel', requireAuth, requirePatient, cancelAppointment);
router.delete('/appointments/:id', requireAuth, requirePatient, deleteAppointment);
router.post('/appointments/review', requireAuth, requirePatient, submitReview);
router.get('/doctors/:doctorId/slots', requireAuth, getDoctorSlots);
router.post('/ai-recommend', getAIRecommendation);
router.get('/announcements', (req, res) => {
  req.query.role = 'patients';
  getPublicAnnouncements(req, res);
});
router.post('/ai/transcribe', uploadAudio.single('audio'), transcribeAudio);
// router.post('/ai/analyze-report', analyzeLabReport);
router.post('/ai/help', getAIHelp);
router.post('/ai/speech', getSpeech);
// Health Question & Emergency Safety Routes
router.post('/questions/check-safety', requireAuth, requirePatient, checkQuestionSafety);
router.post('/questions', requireAuth, requirePatient, submitQuestion);
router.get('/questions', requireAuth, requirePatient, getPatientQuestions);
router.post('/questions/emergency-ack', requireAuth, requirePatient, acknowledgeEmergencyAction);

export default router;