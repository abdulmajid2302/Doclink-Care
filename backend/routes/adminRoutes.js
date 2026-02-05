import express from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  adminSignup,
  adminLogin,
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
  getDoctorDetails
} from "../Controller/adminController.js";

const router = express.Router();

// ✅ Public Routes
router.post("/signup", adminSignup);
router.post("/login", adminLogin);

// ✅ Protected Admin Routes (all routes below require admin authentication)
router.post("/logout", requireAuth, requireAdmin, adminLogout);
router.get("/me", requireAuth, requireAdmin, getAdminProfile);
router.get("/dashboard/stats", requireAuth, requireAdmin, getDashboardStats);

// ✅ Doctor Management Routes
router.get("/doctors/pending", requireAuth, requireAdmin, getPendingDoctors);
router.get("/doctors/all", requireAuth, requireAdmin, getAllDoctors);
router.get("/doctors/:id", requireAuth, requireAdmin, getDoctorDetails);
router.put("/doctors/verify/:id", requireAuth, requireAdmin, verifyDoctor);
router.put("/doctors/reject/:id", requireAuth, requireAdmin, rejectDoctor);
router.delete("/doctors/delete/:id", requireAuth, requireAdmin, deleteDoctor);
router.get("/doctors/license/:id/view", requireAuth, requireAdmin, viewDoctorLicense);
router.get("/doctors/license/:id", requireAuth, requireAdmin, downloadDoctorLicense);

// ✅Patient Management Routes
// Note: Specific routes must come before parameterized routes
router.get("/patients/all", requireAuth, requireAdmin, getAllPatients);
router.delete("/patients/delete/:id", requireAuth, requireAdmin, deletePatient);

export default router;