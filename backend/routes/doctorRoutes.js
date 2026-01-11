import express from 'express';
import {
  signup,
  login,
  getProfile,
  logout,
  downloadLicense,
  getAllDoctors,
  getAllApprovedDoctors,
  updateApprovalStatus,
  requireAuth,
  requireAdmin,
  checkStatus,
  validateDoctor
} from '../Controller/doctorController.js';
import upload from '../config/multer.js';

const router = express.Router();

// Public routes
router.post('/signup', upload.single('license'), signup);
router.post('/login', login);
router.get('/check-status', checkStatus);
router.get('/validate', validateDoctor); // Add validation endpoint
router.get('/approved', getAllApprovedDoctors); // Public endpoint for patients to view approved doctors

// Protected doctor routes
router.get('/profile', requireAuth, getProfile);
router.post('/logout', requireAuth, logout);

// Admin routes (commented but ready)
// router.get('/all', requireAdmin, getAllDoctors);
// router.put('/:id/approval', requireAdmin, updateApprovalStatus);
// router.get('/:id/license', requireAdmin, downloadLicense);

export default router;