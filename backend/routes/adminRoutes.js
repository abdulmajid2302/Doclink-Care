import express from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  adminSignup,
  adminLogin,
  clearAdminSession,
  adminLogout,
  getAdminProfile,
  getPendingDoctors,
  getAllDoctors,
  verifyDoctor,
  rejectDoctor,
  deleteDoctor,
  getAllPatients,
  deletePatient,
  getDashboardStats,
  downloadDoctorLicense,
  viewDoctorLicense,
  getDoctorDetails,
  // New feature exports
  getAnalyticsData,
  toggleSuspendDoctor,
  toggleSuspendPatient,
  createAnnouncement,
  getAnnouncements,
  deleteAnnouncement,
  getAllReviews,
  deleteReview,
  getActiveAnnouncements,
  updateDoctorDetails,
  updatePatientDetails,
  addManualReview,
  toggleEliteStatus,
  getAuditLogs
} from "../Controller/adminController.js";
import { getMySessions, revokeMySession, revokeMyOtherSessions } from "../Controller/sessionController.js";
import {
  getMfaStatus,
  setupMfa,
  verifyMfaSetup,
  verifyMfaLogin,
  disableMfa,
  regenerateBackupCodes
} from "../Controller/mfaController.js";

const router = express.Router();

// ✅ Public Routes
router.post("/signup", adminSignup);
router.post("/login", adminLogin);
router.post("/clear-session", clearAdminSession);
router.post("/mfa/verify-login", verifyMfaLogin);

// ✅ Protected Admin Routes (all routes below require admin authentication)
router.post("/logout", requireAuth, requireAdmin, adminLogout);
router.get("/sessions", requireAuth, requireAdmin, getMySessions);
router.delete("/sessions/:id", requireAuth, requireAdmin, revokeMySession);
router.post("/sessions/revoke-others", requireAuth, requireAdmin, revokeMyOtherSessions);
router.get("/me", requireAuth, requireAdmin, getAdminProfile);
router.get("/mfa/status", requireAuth, requireAdmin, getMfaStatus);
router.post("/mfa/setup", requireAuth, requireAdmin, setupMfa);
router.post("/mfa/verify-setup", requireAuth, requireAdmin, verifyMfaSetup);
router.post("/mfa/disable", requireAuth, requireAdmin, disableMfa);
router.post("/mfa/regenerate-backup-codes", requireAuth, requireAdmin, regenerateBackupCodes);
router.get("/dashboard/stats", requireAuth, requireAdmin, getDashboardStats);

// ✅ Analytics Route
router.get("/analytics", requireAuth, requireAdmin, getAnalyticsData);

// ✅ Doctor Management Routes
router.get("/doctors/pending", requireAuth, requireAdmin, getPendingDoctors);
router.get("/doctors/all", requireAuth, requireAdmin, getAllDoctors);
router.get("/doctors/:id", requireAuth, requireAdmin, getDoctorDetails);
router.put("/doctors/verify/:id", requireAuth, requireAdmin, verifyDoctor);
router.put("/doctors/reject/:id", requireAuth, requireAdmin, rejectDoctor);
router.put("/doctors/suspend/:id", requireAuth, requireAdmin, toggleSuspendDoctor);
router.put("/doctors/elite/:id", requireAuth, requireAdmin, toggleEliteStatus);
router.put("/doctors/update/:id", requireAuth, requireAdmin, updateDoctorDetails);
router.delete("/doctors/delete/:id", requireAuth, requireAdmin, deleteDoctor);
router.get("/doctors/license/:id/view", requireAuth, requireAdmin, viewDoctorLicense);
router.get("/doctors/license/:id", requireAuth, requireAdmin, downloadDoctorLicense);

// ✅ Patient Management Routes
router.get("/patients/all", requireAuth, requireAdmin, getAllPatients);
router.put("/patients/update/:id", requireAuth, requireAdmin, updatePatientDetails);
router.delete("/patients/delete/:id", requireAuth, requireAdmin, deletePatient);
router.put("/patients/suspend/:id", requireAuth, requireAdmin, toggleSuspendPatient);

// ✅ Announcements / Broadcast Routes
router.get("/announcements", requireAuth, requireAdmin, getAnnouncements);
router.post("/announcements", requireAuth, requireAdmin, createAnnouncement);
router.delete("/announcements/:id", requireAuth, requireAdmin, deleteAnnouncement);

// ✅ Active Announcements (for users - patients/doctors)
router.get("/announcements/active", requireAuth, getActiveAnnouncements);

// ✅ Security Audit Log (read-only)
router.get("/audit-logs", requireAuth, requireAdmin, getAuditLogs);

// ✅ Reviews Management Routes
router.get("/reviews", requireAuth, requireAdmin, getAllReviews);
router.delete("/reviews/:id", requireAuth, requireAdmin, deleteReview);
router.post("/reviews/manual", requireAuth, requireAdmin, addManualReview);

export default router;