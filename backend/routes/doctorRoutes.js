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
  doctorListThreads,
  doctorGetThread,
  doctorSendMessage,
  doctorCloseThread,
  doctorUploadChatImage,
  doctorUploadChatVoice,
  doctorSendActionCard
} from '../Controller/chatController.js';
import {
  postEmergencyCase,
  getMyPostedCases,
  getOpenCasesForSpecialists,
  getMyAssignedCases,
  getMyResolutions,
  getMyBids,
  getCaseDetail,
  placeBid,
  acceptBid,
  cancelCase,
  startCall,
  endCall,
  documentOutcome
} from '../Controller/emergencyController.js';
import {
  listOpenQuestions,
  getQuestionForDoctor,
  answerQuestion,
  listMyBoardAnswers
} from '../Controller/questionBoardController.js';
import {
  requestRecordAccess,
  listDoctorAccessRequests,
  getPatientRecords,
  getPatientRecord
} from '../Controller/medicalRecordController.js';
import { getDoctorInbox } from '../Controller/doctorInboxController.js';
import { listTasks, createTask, updateTask, deleteTask } from '../Controller/taskController.js';
import { searchCaseHistory } from '../Controller/clinicalMemoryController.js';
import upload from '../config/multerCloudinary.js';
import uploadProfile from '../config/multerProfileCloudinary.js';
import chatUpload from '../config/chatUpload.js';
import chatAudioUpload from '../config/chatAudioUpload.js';

import { getNextSlots } from '../Controller/nextSlotsController.js';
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
// Next free times for doctor cards (public, times only).
router.get('/next-slots', getNextSlots);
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

// Patient-Doctor Chat (async messaging, patient identity masked)
router.get('/chats', requireAuth, requireDoctor, doctorListThreads);
router.get('/chats/:id', requireAuth, requireDoctor, doctorGetThread);
router.post('/chats/:id/messages', requireAuth, requireDoctor, doctorSendMessage);
router.post('/chats/:id/upload', requireAuth, requireDoctor, chatUpload.single('image'), doctorUploadChatImage);
router.post('/chats/:id/voice', requireAuth, requireDoctor, chatAudioUpload.single('audio'), doctorUploadChatVoice);
router.post('/chats/:id/action', requireAuth, requireDoctor, doctorSendActionCard);
router.put('/chats/:id/close', requireAuth, requireDoctor, doctorCloseThread);

// Ask All Doctors — medical Q&A board (answers are sealed between doctors)
router.get('/questions/my-answers', requireAuth, requireDoctor, listMyBoardAnswers);
router.get('/questions', requireAuth, requireDoctor, listOpenQuestions);
router.get('/questions/:id', requireAuth, requireDoctor, getQuestionForDoctor);
router.post('/questions/:id/answer', requireAuth, requireDoctor, answerQuestion);

// Emergency Response Network (doctor-to-doctor)
router.post('/emergency/cases', requireAuth, requireDoctor, postEmergencyCase);
router.get('/emergency/cases', requireAuth, requireDoctor, getOpenCasesForSpecialists);
router.get('/emergency/cases/:id', requireAuth, requireDoctor, getCaseDetail);
router.post('/emergency/cases/:id/bids', requireAuth, requireDoctor, placeBid);
router.post('/emergency/cases/:id/bids/:bidId/accept', requireAuth, requireDoctor, acceptBid);
router.put('/emergency/cases/:id/cancel', requireAuth, requireDoctor, cancelCase);
router.post('/emergency/cases/:id/call/start', requireAuth, requireDoctor, startCall);
router.post('/emergency/cases/:id/call/end', requireAuth, requireDoctor, endCall);
router.post('/emergency/cases/:id/outcome', requireAuth, requireDoctor, documentOutcome);
router.get('/emergency/my-cases', requireAuth, requireDoctor, getMyPostedCases);
router.get('/emergency/my-assigned', requireAuth, requireDoctor, getMyAssignedCases);
router.get('/emergency/my-resolutions', requireAuth, requireDoctor, getMyResolutions);
router.get('/emergency/my-bids', requireAuth, requireDoctor, getMyBids);

// Medical Data Passport — patient-controlled record sharing (consent-gated)
router.post('/access-requests', requireAuth, requireDoctor, requestRecordAccess);
router.get('/access-requests', requireAuth, requireDoctor, listDoctorAccessRequests);
router.get('/patients/:patientId/records', requireAuth, requireDoctor, getPatientRecords);
router.get('/patients/:patientId/records/:recordId', requireAuth, requireDoctor, getPatientRecord);

// Intelligent Inbox — one prioritized feed (chats, questions, appointments, access requests)
router.get('/inbox', requireAuth, requireDoctor, getDoctorInbox);

// Smart Task Delegation — doctor creates, delegates to own clinic assistants
router.get('/tasks', requireAuth, requireDoctor, listTasks);
router.post('/tasks', requireAuth, requireDoctor, createTask);
router.put('/tasks/:id', requireAuth, requireDoctor, updateTask);
router.delete('/tasks/:id', requireAuth, requireDoctor, deleteTask);

// Clinical Memory — natural-language search over this doctor's case history
router.get('/case-search', requireAuth, requireDoctor, searchCaseHistory);

// Protected verification document download endpoint (IDOR protected)
router.get('/:id/license', requireAuth, downloadLicense);

// ⚠️ Wildcard route MUST be last to avoid intercepting named routes above
router.get('/:id', getDoctorById);

export default router;
