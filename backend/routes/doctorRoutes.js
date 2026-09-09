import express from 'express';
import { requireAuth, requireAdmin, requireDoctor } from '../middleware/authMiddleware.js';
import {
  signup,
  login,
  getProfile,
  logout,
  downloadLicense,
  getAllDoctors,
  getAllApprovedDoctors,
  getDoctorById,
  updateApprovalStatus,
  checkStatus,
  validateDoctor,
  getDashboardStats,
  getDoctorAppointments,
  handleAppointment,
  deleteAppointment,
  getReviews,
  updateProfile,
  updateEmergencyAvailability,
  findDoctorByEmailAndPmdc,
  sendDoctorOTP,
  verifyDoctorOTP,
  resetDoctorPassword,
  verifyDoctorPhoneResetToken,
  resetDoctorPasswordWithPhone,
  getNotifications,
  markNotificationsRead,
  uploadProfileImage,
  deleteProfileImage,
  deleteReview,
  getMyPatients,
  sendVerificationOTP,
  verifyOTP,
  changePassword,
  updateSettings,
  requestClinicDeletionOTP,
  getTopRatedDoctors,
  verifyClinicDeletionOTP
} from '../Controller/doctorController.js';
import { getPublicAnnouncements } from '../Controller/adminController.js';
import { getDoctorAIAssistant, getDoctorAIStatus } from '../Controller/doctorAiController.js';
import { getMySessions, revokeMySession, revokeMyOtherSessions } from '../Controller/sessionController.js';
import {
  getDoctorQuestions,
  acceptQuestion,
  respondToQuestion,
  getDoctorEmergencyAlerts
} from '../Controller/healthQuestionController.js';
import upload from '../config/multerCloudinary.js';
import uploadProfile from '../config/multerProfileCloudinary.js';

import { verifyCaptcha } from '../middleware/captchaMiddleware.js';

const router = express.Router();

// Middleware to log form data for debugging
const logFormData = (req, res, next) => {
  console.log('=== MULTER PARSED FORM DATA ===');
  console.log('req.body keys:', Object.keys(req.body));
  console.log('req.body.clinicType:', req.body.clinicType);
  console.log('req.body.clinics type:', typeof req.body.clinics);
  console.log('req.body.clinics exists:', !!req.body.clinics);
  if (req.body.clinics) {
    console.log('req.body.clinics length:', req.body.clinics?.length);
    console.log('req.body.clinics preview:', typeof req.body.clinics === 'string'
      ? req.body.clinics.substring(0, 500)
      : JSON.stringify(req.body.clinics).substring(0, 500));
  }
  console.log('req.file:', req.file ? 'File uploaded' : 'No file');
  next();
};

// Public routes
router.post('/signup', upload.single('license'), logFormData, verifyCaptcha, signup);
router.post('/login', verifyCaptcha, login);
router.post('/find-account', findDoctorByEmailAndPmdc);
router.post('/send-otp', verifyCaptcha, sendDoctorOTP);
router.post('/verify-otp', verifyDoctorOTP);
router.post('/reset-password', verifyCaptcha, resetDoctorPassword);
router.post('/verify-phone-reset', verifyDoctorPhoneResetToken);
router.post('/reset-password-phone', resetDoctorPasswordWithPhone);
router.get('/check-status', checkStatus);
router.get('/validate', validateDoctor); // Add validation endpoint
router.get('/approved', getAllApprovedDoctors);
router.get('/top-rated', getTopRatedDoctors);

// Protected doctor routes
router.get('/profile', requireAuth, requireDoctor, getProfile);
router.put('/profile', requireAuth, requireDoctor, updateProfile);
router.put('/emergency-availability', requireAuth, requireDoctor, updateEmergencyAvailability);
router.post('/profile/upload-image', requireAuth, requireDoctor, uploadProfile.single('profileImage'), uploadProfileImage);
router.delete('/profile/delete-image', requireAuth, requireDoctor, deleteProfileImage);
router.get('/dashboard-stats', requireAuth, requireDoctor, getDashboardStats);
router.get('/appointments', requireAuth, requireDoctor, getDoctorAppointments);
router.put('/appointments/:id/status', requireAuth, requireDoctor, handleAppointment);
router.delete('/appointments/:id', requireAuth, requireDoctor, deleteAppointment);
router.get('/reviews', requireAuth, requireDoctor, getReviews);
router.delete('/reviews/:id', requireAuth, requireDoctor, deleteReview);
router.get('/notifications', requireAuth, requireDoctor, getNotifications);
router.put('/notifications/read', requireAuth, requireDoctor, markNotificationsRead);
router.get('/patients', requireAuth, requireDoctor, getMyPatients);
router.get('/ai/status', requireAuth, requireDoctor, getDoctorAIStatus);
router.post('/ai/assistant', requireAuth, requireDoctor, getDoctorAIAssistant);
router.post('/send-verification-otp', requireAuth, requireDoctor, sendVerificationOTP);
router.post('/verify-profile-otp', requireAuth, requireDoctor, verifyOTP);
router.put('/change-password', requireAuth, requireDoctor, changePassword);
router.put('/settings', requireAuth, requireDoctor, updateSettings);
router.post('/logout', requireAuth, requireDoctor, logout);
router.get('/sessions', requireAuth, requireDoctor, getMySessions);
router.delete('/sessions/:id', requireAuth, requireDoctor, revokeMySession);
router.post('/sessions/revoke-others', requireAuth, requireDoctor, revokeMyOtherSessions);
router.get('/announcements', (req, res) => {
  req.query.role = 'doctors';
  getPublicAnnouncements(req, res);
});

// Clinic management
router.post('/clinics/request-deletion', requireAuth, requireDoctor, requestClinicDeletionOTP);
router.post('/clinics/verify-deletion', requireAuth, requireDoctor, verifyClinicDeletionOTP);

// Health Questions & Emergency Alerts (Patient identity completely hidden)
router.get('/questions', requireAuth, requireDoctor, getDoctorQuestions);
router.put('/questions/:id/accept', requireAuth, requireDoctor, acceptQuestion);
router.put('/questions/:id/respond', requireAuth, requireDoctor, respondToQuestion);
router.get('/questions/emergency-alerts', requireAuth, requireDoctor, getDoctorEmergencyAlerts);

// Protected verification document download endpoint (IDOR protected)
router.get('/:id/license', requireAuth, downloadLicense);

// ⚠️ Wildcard route MUST be last to avoid intercepting named routes above
router.get('/:id', getDoctorById);

export default router;
