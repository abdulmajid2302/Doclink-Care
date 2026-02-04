import express from "express";
import { requireAdmin } from "../middleware/authMiddleware.js";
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
router.post("/logout", requireAdmin, adminLogout);
router.get("/me", requireAdmin, getAdminProfile);
router.get("/dashboard/stats", requireAdmin, getDashboardStats);

// ✅ Doctor Management Routes
router.get("/doctors/pending", requireAdmin, getPendingDoctors);
router.get("/doctors/all", requireAdmin, getAllDoctors);
router.get("/doctors/:id", requireAdmin, getDoctorDetails);
router.put("/doctors/verify/:id", requireAdmin, verifyDoctor);
router.put("/doctors/reject/:id", requireAdmin, rejectDoctor);
router.delete("/doctors/delete/:id", requireAdmin, deleteDoctor);
router.get("/doctors/license/:id/view", requireAdmin, viewDoctorLicense);
router.get("/doctors/license/:id", requireAdmin, downloadDoctorLicense);

// ✅ Patient Management Routes
// Note: Specific routes must come before parameterized routes
router.get("/patients/all", requireAdmin, getAllPatients);
router.delete("/patients/delete/:id", requireAdmin, deletePatient);

export default router;