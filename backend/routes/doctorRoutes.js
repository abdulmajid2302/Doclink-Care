import express from 'express';
import {
  signup,
  login,
  getProfile,
  logout,
  downloadLicense,
  getAllDoctors,
  updateApprovalStatus,
  requireAuth,
  requireAdmin,
  checkStatus
} from '../Controller/doctorController.js';
import upload from '../config/multer.js';

const router = express.Router();

// Public routes
router.post('/signup', upload.single('license'), signup);
router.post('/login', login);
router.get('/check-status', checkStatus); // Check approval status by email

// Protected doctor routes
router.get('/profile', requireAuth, getProfile);
router.post('/logout', requireAuth, logout);

// // Admin routes
// router.get('/all', requireAdmin, getAllDoctors);
// router.put('/:id/approval', requireAdmin, updateApprovalStatus);
// router.get('/:id/license', requireAdmin, downloadLicense);

export default router;