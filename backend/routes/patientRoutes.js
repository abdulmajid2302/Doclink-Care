import express from 'express';

import { requireAuth, requirePatient, requireAuthIfPresent } from '../middleware/authMiddleware.js';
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
import { deleteMyPatientAccount } from '../Controller/accountController.js';
import { appleLogin } from '../Controller/appleController.js';
import { getMyQueueStatus } from '../Controller/queueController.js';
import {
  patientListThreads,
  patientOpenThread,
  patientGetThread,
  patientSendMessage,
  patientUploadChatImage,
  patientUploadChatVoice,
  patientRespondActionCard
} from '../Controller/chatController.js';
import uploadAudio from '../config/multerAudio.js';
import uploadProfile from '../config/multerProfileCloudinary.js';
import chatUpload from '../config/chatUpload.js';
import chatAudioUpload from '../config/chatAudioUpload.js';
import {
  askQuestion,
  listMyQuestions,
  getMyQuestionDetail,
  markAnswerHelpful,
  closeQuestion
} from '../Controller/questionBoardController.js';
import {
  listMedicalRecords,
  createMedicalRecord,
  getMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord,
  listAccessRequests,
  shareWithDoctor,
  decideAccessRequest,
  revokeAccessRequest,
  getAccessAudit,
  getHealthJourney
} from '../Controller/medicalRecordController.js';
import recordUpload from '../config/recordUpload.js';
import { getPatientSummary } from '../Controller/patientSummaryController.js';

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
router.post('/apple-login', verifyCaptcha, appleLogin);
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
// The patient deletes their own account (required by the app stores).
router.delete('/account', requireAuth, requirePatient, deleteMyPatientAccount);
router.get('/profile', requireAuth, requirePatient, getPatientProfile);
router.put('/profile', requireAuth, requirePatient, updatePatientProfile);
// Profile Image Routes
router.post('/profile/upload-image', requireAuth, requirePatient, uploadProfile.single('profileImage'), uploadProfileImage);
router.delete('/profile/delete-image', requireAuth, requirePatient, deleteProfileImage);

// Appointment routes
router.get('/appointments/check', requireAuth, requirePatient, checkAppointments);
router.post('/appointments/book', requireAuth, requirePatient, bookAppointment);
router.get('/appointments', requireAuth, requirePatient, getPatientAppointments);
router.get('/queue/:appointmentId', requireAuth, requirePatient, getMyQueueStatus);
router.put('/appointments/:id/cancel', requireAuth, requirePatient, cancelAppointment);
router.delete('/appointments/:id', requireAuth, requirePatient, deleteAppointment);
router.post('/appointments/review', requireAuth, requirePatient, submitReview);
router.get('/doctors/:doctorId/slots', requireAuth, getDoctorSlots);
// The AI endpoints stay usable without a login — a guest still gets a few free
// questions — but a token that IS sent must be genuinely valid. Checking only
// for a token's presence would let any junk string skip the guest quota.
router.post('/ai-recommend', requireAuthIfPresent, getAIRecommendation);
router.get('/announcements', (req, res) => {
  req.query.role = 'patients';
  getPublicAnnouncements(req, res);
});
router.post('/ai/transcribe', requireAuthIfPresent, uploadAudio.single('audio'), transcribeAudio);
// router.post('/ai/analyze-report', analyzeLabReport);
router.post('/ai/help', requireAuthIfPresent, getAIHelp);
router.post('/ai/speech', requireAuthIfPresent, getSpeech);

// Patient-Doctor Chat (async messaging, identity masked for doctor)
router.get('/chats', requireAuth, requirePatient, patientListThreads);
router.post('/chats', requireAuth, requirePatient, patientOpenThread);
router.get('/chats/:id', requireAuth, requirePatient, patientGetThread);
router.post('/chats/:id/messages', requireAuth, requirePatient, patientSendMessage);
router.post('/chats/:id/upload', requireAuth, requirePatient, chatUpload.single('image'), patientUploadChatImage);
router.post('/chats/:id/voice', requireAuth, requirePatient, chatAudioUpload.single('audio'), patientUploadChatVoice);
router.put('/chats/:id/messages/:msgId/action', requireAuth, requirePatient, patientRespondActionCard);

// Ask All Doctors — medical Q&A board
router.get('/questions', requireAuth, requirePatient, listMyQuestions);
router.post('/questions', requireAuth, requirePatient, askQuestion);
router.get('/questions/:id', requireAuth, requirePatient, getMyQuestionDetail);
router.put('/questions/:id/answers/:answerId/helpful', requireAuth, requirePatient, markAnswerHelpful);
router.put('/questions/:id/close', requireAuth, requirePatient, closeQuestion);

// Personal Medical Data Passport (records + document intelligence)
router.get('/records', requireAuth, requirePatient, listMedicalRecords);
router.post('/records', requireAuth, requirePatient, recordUpload.single('file'), createMedicalRecord);
router.get('/records/:id', requireAuth, requirePatient, getMedicalRecord);
router.put('/records/:id', requireAuth, requirePatient, updateMedicalRecord);
router.delete('/records/:id', requireAuth, requirePatient, deleteMedicalRecord);

// Patient-controlled sharing permissions + medical access audit
router.get('/access-requests', requireAuth, requirePatient, listAccessRequests);
router.post('/access-requests/share', requireAuth, requirePatient, shareWithDoctor);
router.put('/access-requests/:id', requireAuth, requirePatient, decideAccessRequest);
router.delete('/access-requests/:id', requireAuth, requirePatient, revokeAccessRequest);
router.get('/access-audit', requireAuth, requirePatient, getAccessAudit);

// Personal Healthcare Journey (timeline + unfinished activity detection)
router.get('/journey', requireAuth, requirePatient, getHealthJourney);

// Shell summary (sidebar badges + next-visit card; polled by the frontend)
router.get('/summary', requireAuth, requirePatient, getPatientSummary);

export default router;