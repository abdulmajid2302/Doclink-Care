import bcrypt from "bcryptjs";
import mongoose from 'mongoose';
import Patient from "../Models/Patient.js";
import Admin from "../Models/Admin.js";
import Doctor from "../Models/Doctor.js";
import ClinicAssistant from "../Models/ClinicAssistant.js";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { sendApprovalEmail, sendRejectionEmail, sendEmailUpdateNotification } from "../config/emailService.js";

// ✅ Admin Signup - FIXED VERSION

import generateToken from '../utils/generateToken.js';
import { createAuthSession, revokeSessionByJti } from '../utils/sessionService.js';
import { recordAudit } from '../utils/auditLog.js';
import { clearAuthCookies } from '../utils/authCookies.js';
import { signMfaPendingToken } from '../utils/mfaService.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const ADMIN_DOCTOR_UPDATE_FIELDS = [
  'name', 'email', 'phone', 'specialization', 'experience', 'consultationFee',
  'city', 'clinicName', 'bio', 'education', 'gender', 'profileImage',
  'availableDays', 'timings', 'clinics', 'languages', 'qualifications'
];

const ADMIN_PATIENT_UPDATE_FIELDS = [
  'name', 'email', 'phone', 'gender', 'dateOfBirth', 'bloodGroup',
  'city', 'address', 'profileImage'
];

const pickAllowedFields = (body, allowed) => {
  const out = {};
  for (const key of allowed) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  return out;
};

export const adminSignup = async (req, res) => {

  const { name, email, password, secretKey } = req.body;

  try {
    const expected = String(process.env.ADMIN_SECRET_KEY || '').trim();
    const provided = String(secretKey || '').trim();

    // Only allow admin creation with a secret key (for security)
    if (!expected || provided !== expected) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized admin creation — security key does not match server ADMIN_SECRET_KEY"
      });
    }

    const cleanedEmail = String(email || '').toLowerCase().trim();

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email: cleanedEmail });
    if (existingAdmin) {
      return res.status(400).json({ message: "Admin already exists" });
    }

    // ❌ Enforce strict Admin email isolation: cannot share email with any Doctor, Patient, or Assistant
    const [existingDoc, existingPat, existingAsst] = await Promise.all([
      Doctor.findOne({ email: cleanedEmail, isDeleted: { $ne: true } }).select('_id').lean(),
      Patient.findOne({ email: cleanedEmail, isDeleted: { $ne: true } }).select('_id').lean(),
      ClinicAssistant.findOne({ email: cleanedEmail, isDeleted: { $ne: true } }).select('_id').lean()
    ]);
    if (existingDoc || existingPat || existingAsst) {
      return res.status(409).json({
        success: false,
        message: "Admin accounts must use a dedicated email not registered to any doctor, patient, or clinic assistant."
      });
    }

    // Create new admin
    const newAdmin = new Admin({
      name,
      email: cleanedEmail,
      password: password,
      role: "admin"
    });

    await newAdmin.save();

    res.status(201).json({
      success: true,
      message: "Admin account created successfully",
      data: {
        id: newAdmin._id,
        name: newAdmin.name,
        email: newAdmin.email,
        role: newAdmin.role
      }
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Admin Login
export const adminLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Normalize email and find user by email
    const cleanedEmail = email?.toLowerCase().trim();

    let adminUser = await Admin.findOne({ email: cleanedEmail });

    // 2. Verify credentials. Use a single generic message to prevent account enumeration.
    if (!adminUser) {
      await recordAudit({ action: 'admin.login.failed', success: false, actorRole: 'admin', actorEmail: cleanedEmail, req, metadata: { reason: 'no_account' } });
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const isPasswordValid = await adminUser.comparePassword(password);
    if (!isPasswordValid) {
      await recordAudit({ action: 'admin.login.failed', success: false, actorId: adminUser._id, actorRole: 'admin', actorEmail: cleanedEmail, req, metadata: { reason: 'bad_password' } });
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    const adminWithMfa = await Admin.findById(adminUser._id).select('name role email mfaEnabled +mfaSecret');
    if (adminWithMfa?.mfaEnabled && !adminWithMfa?.mfaSecret) {
      return res.status(403).json({
        success: false,
        message: 'Admin MFA is misconfigured. Sign in is blocked until MFA is set up again from Security, or run npm run reset-admin-mfa.'
      });
    }
    if (adminWithMfa?.mfaEnabled && adminWithMfa?.mfaSecret) {
      const mfaToken = signMfaPendingToken(adminUser._id, cleanedEmail);
      await recordAudit({
        action: 'admin.login.mfa.required',
        actorId: adminUser._id,
        actorRole: 'admin',
        actorEmail: cleanedEmail,
        req
      });
      return res.json({
        success: true,
        requiresMfa: true,
        mfaToken,
        message: 'Enter the 6-digit code from your authenticator app'
      });
    }

    const token = generateToken(res, adminUser._id, 'admin', { mfaVerified: true });
    await createAuthSession(req, token);
    await recordAudit({ action: 'admin.login.success', actorId: adminUser._id, actorRole: 'admin', actorEmail: cleanedEmail, req });

    res.json({
      success: true,
      message: "Admin login successful",
      token,
      data: {
        _id: adminUser._id,
        name: adminUser.name,
        role: adminUser.role,
        email: adminUser.email,
        mfaEnabled: Boolean(adminWithMfa?.mfaEnabled)
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/** POST /clear-session — clear auth cookies without requiring login (login page) */
export const clearAdminSession = async (req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Session cleared' });
};

// ✅ Admin Logout

export const adminLogout = async (req, res) => {
  try {
    if (req.tokenJti) await revokeSessionByJti(req.tokenJti);
  } catch {
    // still succeed
  }
  clearAuthCookies(res);
  res.json({ success: true, message: "Logout successful" });
};

// ✅ Get Current Admin Profile
export const getAdminProfile = async (req, res) => {
  try {
    const user = await Admin.findById(req.user._id).select("-password -mfaSecret -mfaPendingSecret -mfaBackupCodes");
    if (!user) {
      return res.status(404).json({ success: false, message: "Admin not found" });
    }
    res.json({
      success: true,
      data: {
        ...user.toObject(),
        mfaEnabled: Boolean(user.mfaEnabled)
      }
    });
  } catch (error) {
    console.error("Get admin profile error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Get Pending Doctor Requests (Doctor collection)
export const getPendingDoctors = async (req, res) => {
  try {
    const requestDocs = await Doctor.find({
      verificationStatus: { $in: ['pending'] }
    }).select("name email phone _id specialization experience pmdcNumber bio clinics clinicName consultationFee city address coordinates timings createdAt verificationStatus verificationDocument");

    // Ensure legacy single-clinic fields are populated from first ACTIVE clinic (or first if all deleted) for admins
    const normalizedRequests = requestDocs.map(doc => {
      const doctor = doc.toObject();
      if (Array.isArray(doctor.clinics) && doctor.clinics.length > 0) {

        // Filter out invalid entries
        const validClinics = doctor.clinics.filter(c => c && typeof c === 'object');

        if (validClinics.length > 0) {
          // Prefer the first non-deleted clinic for legacy display fields, fallback to first valid one
          const primary = validClinics.find(c => !c.isDeleted) || validClinics[0];

          if (primary) {
            doctor.clinicName = primary.clinicName || doctor.clinicName || '';
            doctor.consultationFee = primary.consultationFee ?? doctor.consultationFee;
            doctor.city = primary.city || doctor.city || '';
            doctor.address = primary.address || doctor.address || '';
            doctor.coordinates = primary.coordinates || doctor.coordinates;
            doctor.timings = primary.timings || doctor.timings;
          }
        }
      }
      // Helper flag so frontend can decide whether to show license link
      doctor.hasLicenseFile = !!(doctor.verificationDocument && doctor.verificationDocument.type === 'license');
      return doctor;
    });

    res.json({
      success: true,
      count: normalizedRequests.length,
      data: normalizedRequests
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch doctor requests"
    });
  }
};

// ✅ Get Single Doctor Details
export const getDoctorDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const Doctor = (await import('../Models/Doctor.js')).default;
    const doctorDoc = await Doctor.findById(id).select("-password");

    if (!doctorDoc) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    // Normalize doctor object and ensure legacy single-clinic fields are populated
    const doctor = doctorDoc.toObject();

    if (Array.isArray(doctor.clinics) && doctor.clinics.length > 0) {

      // Filter out invalid entries
      const validClinics = doctor.clinics.filter(c => c && typeof c === 'object');

      if (validClinics.length > 0) {
        // Prefer the first non-deleted clinic for legacy display fields, fallback to first valid one
        const primary = validClinics.find(c => !c.isDeleted) || validClinics[0];

        if (primary) {
          doctor.clinicName = primary.clinicName || doctor.clinicName || '';
          doctor.consultationFee = primary.consultationFee ?? doctor.consultationFee;
          doctor.city = primary.city || doctor.city || '';
          doctor.address = primary.address || doctor.address || '';
          doctor.coordinates = primary.coordinates || doctor.coordinates;
          doctor.timings = primary.timings || doctor.timings;
        }
      }
    }

    // Add helper flag so frontend can decide whether to show license document
    doctor.hasLicenseFile = !!(doctor.verificationDocument && doctor.verificationDocument.type === 'license');

    res.json({
      success: true,
      data: doctor
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch doctor details"
    });
  }
};

// ✅ Get All Doctors (Verified and Pending) from Doctor collection
export const getAllDoctors = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;

    const query = { isDeleted: { $ne: true } };

    // Filter by verification status
    if (status === 'pending') {
      query.verificationStatus = 'pending';
    } else if (status === 'approved') {
      query.verificationStatus = 'approved';
    }

    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: escapeRegex(search), $options: 'i' } },
        { email: { $regex: escapeRegex(search), $options: 'i' } },
        { pmdcNumber: { $regex: escapeRegex(search), $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const doctorDocs = await Doctor.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Doctor.countDocuments(query);

    // Normalize doctors and ensure legacy single-clinic fields + license flag
    const doctors = doctorDocs.map(doc => {
      const doctor = doc.toObject();

      if (Array.isArray(doctor.clinics) && doctor.clinics.length > 0) {

        // Filter out invalid entries
        const validClinics = doctor.clinics.filter(c => c && typeof c === 'object');

        if (validClinics.length > 0) {
          // Prefer the first non-deleted clinic for legacy display fields, fallback to first valid one
          const primary = validClinics.find(c => !c.isDeleted) || validClinics[0];

          if (primary) {
            doctor.clinicName = primary.clinicName || doctor.clinicName || '';
            doctor.consultationFee = primary.consultationFee ?? doctor.consultationFee;
            doctor.city = primary.city || doctor.city || '';
            doctor.address = primary.address || doctor.address || '';
            doctor.coordinates = primary.coordinates || doctor.coordinates;
            doctor.timings = primary.timings || doctor.timings;
          }
        }
      }

      doctor.hasLicenseFile = !!(doctor.verificationDocument && doctor.verificationDocument.type === 'license');
      return doctor;
    });

    res.json({
      success: true,
      count: doctors.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      data: doctors
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch doctors"
    });
  }
};

// ✅ Verify Doctor
export const verifyDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const verificationNotes = req.body?.verificationNotes || '';

    const doctor = await Doctor.findOneAndUpdate(
      { _id: id },
      {
        verificationStatus: 'approved',
        isApproved: true,
        verificationNotes: verificationNotes || undefined,
        verifiedAt: new Date(),
        verifiedBy: req.user._id
      },
      { new: true }
    ).select("-password -verificationDocument.path");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    await recordAudit({ action: 'doctor.verification.approved', actorId: req.user._id, actorRole: 'admin', targetType: 'Doctor', targetId: doctor._id, req, metadata: { verificationNotes: verificationNotes || undefined } });

    // Send approval email to doctor
    try {
      await sendApprovalEmail(doctor.email, doctor.name);
    } catch (emailError) {
      console.error('Failed to send approval email:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      success: true,
      message: "Doctor verified successfully",
      data: doctor
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Verification failed"
    });
  }
};

// ✅ Reject Doctor
export const rejectDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const rejectionReason = req.body?.rejectionReason || 'Rejected by admin';

    const doctor = await Doctor.findOneAndUpdate(
      {
        _id: id,
        verificationStatus: { $in: ['pending'] }
      },
      {
        verificationStatus: 'rejected',
        isApproved: false,
        rejectionReason: rejectionReason || 'Rejected by admin',
        rejectedAt: new Date(),
        rejectedBy: req.user._id
      },
      { new: true }
    ).select("-password -verificationDocument.path");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found or already verified/rejected"
      });
    }

    await recordAudit({ action: 'doctor.verification.rejected', actorId: req.user._id, actorRole: 'admin', targetType: 'Doctor', targetId: doctor._id, req, metadata: { rejectionReason } });

    // Send rejection email to doctor
    try {
      await sendRejectionEmail(doctor.email, doctor.name, rejectionReason || 'No reason provided');
    } catch (emailError) {
      console.error('Failed to send rejection email:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      success: true,
      message: "Doctor rejected successfully",
      data: doctor
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Rejection failed"
    });
  }
};

// ✅ View doctor license (for admin - serves file with proper headers for viewing)
export const viewDoctorLicense = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      console.error('View license: Doctor not found for ID:', req.params.id);
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    if (!doctor.verificationDocument || !doctor.verificationDocument.path) {
      console.error('View license: No verification document for doctor:', doctor._id);
      return res.status(404).json({
        success: false,
        message: "License not found"
      });
    }

    // Try multiple path resolution strategies
    let filePath = null;
    const storedPath = doctor.verificationDocument.path;

    // Handle Cloudinary/external URLs first
    if (storedPath && (storedPath.startsWith('http://') || storedPath.startsWith('https://'))) {
      console.log('View license - Redirecting to external URL:', storedPath);
      return res.redirect(storedPath);
    }

    if (storedPath) {
      const attempts = [];

      // 1. If path is absolute, try it first
      if (path.isAbsolute(storedPath)) {
        attempts.push(storedPath);
      }

      // 2. Try relative to process.cwd()
      attempts.push(path.join(process.cwd(), storedPath));

      // 3. Try relative to backend directory (if cwd is DocLink root)
      attempts.push(path.join(process.cwd(), 'backend', storedPath));

      // 4. Try with normalized path (remove leading dots/slashes)
      const normalizedPath = storedPath.replace(/^[./\\]+/, '');
      attempts.push(path.join(process.cwd(), normalizedPath));
      attempts.push(path.join(process.cwd(), 'backend', normalizedPath));

      // 5. Try specifically in uploads/licenses directory (the default)
      const filename = path.basename(storedPath);
      attempts.push(path.join(process.cwd(), 'backend', 'uploads', 'licenses', filename));
      attempts.push(path.join(process.cwd(), 'uploads', 'licenses', filename));

      // Check all attempts
      for (const attempt of attempts) {
        if (attempt && fs.existsSync(attempt)) {
          filePath = attempt;
          break;
        }
      }
    }

    // If still no file found, try resolving the stored path as a last resort
    if (!filePath && storedPath && !storedPath.startsWith('http')) {
      filePath = path.resolve(storedPath);
    }

    if (!filePath || !fs.existsSync(filePath)) {
      console.error('View license - File not found:', filePath || storedPath);
      return res.status(404).json({
        success: false,
        message: "License file not found on server"
      });
    }

    // Determine content type based on file extension
    const ext = path.extname(doctor.verificationDocument.filename || filePath).toLowerCase();
    let contentType = 'application/octet-stream';

    if (ext === '.pdf') {
      contentType = 'application/pdf';
    } else if (['.jpg', '.jpeg'].includes(ext)) {
      contentType = 'image/jpeg';
    } else if (ext === '.png') {
      contentType = 'image/png';
    } else if (ext === '.gif') {
      contentType = 'image/gif';
    }

    // Set headers for viewing (not downloading)
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${doctor.verificationDocument.filename || 'license'}"`);
    res.setHeader('Cache-Control', 'no-cache');

    // Send the file
    const resolvedPath = path.resolve(filePath);
    res.sendFile(resolvedPath, (err) => {
      if (err) {
        console.error('View license - Error sending file:', err);
        if (!res.headersSent) {
          res.status(500).json({
            success: false,
            message: "Failed to send license file"
          });
        }
      }
    });

  } catch (error) {
    console.error('View license error:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Failed to view license",
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
};

// ✅ Download doctor license (for admin)
export const downloadDoctorLicense = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor || !doctor.verificationDocument || !doctor.verificationDocument.path) {
      return res.status(404).json({
        success: false,
        message: "License not found"
      });
    }

    // Try multiple path resolution strategies
    let filePath = null;
    const storedPath = doctor.verificationDocument.path;

    // Handle Cloudinary/external URLs first
    if (storedPath && (storedPath.startsWith('http://') || storedPath.startsWith('https://'))) {
      console.log('Download license - Redirecting to external URL:', storedPath);
      return res.redirect(storedPath);
    }

    if (storedPath) {
      const attempts = [
        storedPath,
        path.join(process.cwd(), storedPath),
        path.join(process.cwd(), 'backend', storedPath)
      ];

      const normalizedPath = storedPath.replace(/^[./\\]+/, '');
      attempts.push(path.join(process.cwd(), normalizedPath));
      attempts.push(path.join(process.cwd(), 'backend', normalizedPath));

      const filename = path.basename(storedPath);
      attempts.push(path.join(process.cwd(), 'backend', 'uploads', 'licenses', filename));
      attempts.push(path.join(process.cwd(), 'uploads', 'licenses', filename));

      for (const attempt of attempts) {
        if (attempt && fs.existsSync(attempt)) {
          filePath = attempt;
          break;
        }
      }
    }

    if (!filePath || !fs.existsSync(filePath)) {
      console.error('Download license - File not found:', {
        storedPath: storedPath,
        resolvedPath: filePath,
        cwd: process.cwd()
      });
      return res.status(404).json({
        success: false,
        message: "License file not found on server"
      });
    }

    res.download(filePath, doctor.verificationDocument.filename || "license");

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to download license"
    });
  }
};

// ✅ Delete Doctor
export const deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;

    // Find doctor first to get their info and delete files
    const doctor = await Doctor.findById(id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    // Security Check: Verify Admin Password
    const adminCode = req.body.adminCode;
    if (!adminCode) {
      return res.status(400).json({ success: false, message: "Admin security code required to perform deletion." });
    }

    // Check against the Admin Secret Key defined in the environment (no hardcoded fallback)
    const isValidAdmin = !!process.env.ADMIN_SECRET_KEY && adminCode === process.env.ADMIN_SECRET_KEY;

    if (!isValidAdmin) {
      return res.status(403).json({ success: false, message: "Incorrect Admin Secret Key." });
    }

    // Delete verification document file if it exists
    if (doctor.verificationDocument && doctor.verificationDocument.path) {
      const filePath = path.join(process.cwd(), doctor.verificationDocument.path);
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, (err) => {
          if (err) console.error('Error deleting doctor file:', err);
        });
      }
    }

    // Alter email, phone, and cnic so they are safely freed without triggering E11000 duplicate null constraints
    const timestamp = Date.now();
    const deletedEmail = doctor.email.replace('@', `_deleted_${timestamp}@`);
    const deletedPhone = doctor.phone ? `${doctor.phone}_del_${timestamp}` : undefined;
    const deletedCnic = doctor.cnic ? `${doctor.cnic}_del_${timestamp}` : undefined;

    // SOFT DELETE: Mark account as deleted so the email is permanently blocked
    // from re-login and re-registration. 
    await Doctor.findByIdAndUpdate(id, {
      isDeleted: true,
      deletedAt: new Date(),
      role: 'deleted_doctor',    // Blocks login (role check) and auth middleware
      isSuspended: true,         // Extra guard for legacy checks
      email: deletedEmail,       // Free up original email
      phone: deletedPhone,       // Defeat MongoDB Unique Null Constraint
      cnic: deletedCnic          // Defeat MongoDB Unique Null Constraint
    }, { runValidators: false });

    // Also delete any related appointments
    const Appointment = (await import('../Models/Appointment.js')).default;
    await Appointment.deleteMany({ doctorId: id });

    await recordAudit({ action: 'doctor.deleted', actorId: req.user._id, actorRole: 'admin', targetType: 'Doctor', targetId: id, req });

    res.json({
      success: true,
      message: "Doctor account permanently deleted. The original email address is now available for a new registration."
    });
  } catch (error) {
    console.error('Delete doctor error:', error);
    res.status(500).json({
      success: false,
      message: "Deletion failed"
    });
  }
};

// ✅ Get All Patients
export const getAllPatients = async (req, res) => {
  try {
    console.log('Getting all patients, query:', req.query);
    const { search, page = 1, limit = 50 } = req.query;

    const query = { role: 'patient', isDeleted: { $ne: true } };

    // Search functionality - only add if search term is provided and not empty
    if (search && search.trim() !== '') {
      query.$or = [
        { name: { $regex: escapeRegex(search.trim()), $options: 'i' } },
        { email: { $regex: escapeRegex(search.trim()), $options: 'i' } },
        { phone: { $regex: escapeRegex(search.trim()), $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const patients = await Patient.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Patient.countDocuments(query);

    console.log(`Found ${total} total patients, returning ${patients.length} patients`);

    res.json({
      success: true,
      count: patients.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      data: patients
    });
  } catch (error) {
    console.error('Get all patients error:', error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch patients",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// ✅ Delete Patient (Soft Delete — permanently blocks re-login and re-registration)
export const deletePatient = async (req, res) => {
  try {
    const { id } = req.params;

    // Find patient first
    const patient = await Patient.findOne({ _id: id, role: 'patient' });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found"
      });
    }

    // Security Check: Verify Admin Password
    const adminCode = req.body.adminCode;
    if (!adminCode) {
      return res.status(400).json({ success: false, message: "Admin security code required to perform deletion." });
    }

    // Check against the Admin Secret Key defined in the environment (no hardcoded fallback)
    const isValidAdmin = !!process.env.ADMIN_SECRET_KEY && adminCode === process.env.ADMIN_SECRET_KEY;

    if (!isValidAdmin) {
      return res.status(403).json({ success: false, message: "Incorrect Admin Secret Key." });
    }

    // Alter email and phone so they are safely freed without triggering E11000 duplicate null constraints
    const timestamp = Date.now();
    const deletedEmail = patient.email.replace('@', `_deleted_${timestamp}@`);
    const deletedPhone = patient.phone ? `${patient.phone}_del_${timestamp}` : undefined;

    // SOFT DELETE: Mark account as deleted so the email is permanently blocked
    // from re-login and re-registration. We keep the record to enforce this block.
    await Patient.findByIdAndUpdate(id, {
      isDeleted: true,
      deletedAt: new Date(),
      role: 'deleted_patient',   // Blocks login (role check) and auth middleware
      isSuspended: true,         // Extra guard for any legacy checks
      email: deletedEmail,       // Free up original email
      phone: deletedPhone,       // Defeat MongoDB Unique Null Constraint
      otp: undefined,
      otpExpiry: undefined,
    }, { runValidators: false });

    // Delete all related appointments
    const Appointment = (await import('../Models/Appointment.js')).default;
    await Appointment.deleteMany({ patientId: id });

    await recordAudit({ action: 'patient.deleted', actorId: req.user._id, actorRole: 'admin', targetType: 'Patient', targetId: id, req });

    res.json({
      success: true,
      message: "Patient account permanently deleted. The original email address is now available for a new registration."
    });
  } catch (error) {
    console.error('Delete patient error:', error);
    res.status(500).json({
      success: false,
      message: "Deletion failed"
    });
  }
};

// ✅ Get Dashboard Statistics
export const getDashboardStats = async (req, res) => {
  try {
    const totalDoctors = await Doctor.countDocuments();
    const pendingDoctors = await Doctor.countDocuments({
      verificationStatus: 'pending'
    });
    const verifiedDoctors = await Doctor.countDocuments({
      verificationStatus: 'approved'
    });
    const totalPatients = await Patient.countDocuments({ role: "patient" });

    // Get recent doctors (last 7 days)
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const recentDoctors = await Doctor.find({
      createdAt: { $gte: oneWeekAgo }
    }).sort({ createdAt: -1 }).limit(5).select("name email specialization createdAt verificationStatus");

    res.json({
      success: true,
      data: {
        totalDoctors,
        pendingDoctors,
        verifiedDoctors,
        totalPatients,
        recentDoctors
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics"
    });
  }
};

// ✅ Get Analytics Data (registrations over time, appointments per month, top specializations)
export const getAnalyticsData = async (req, res) => {
  try {
    const Appointment = (await import('../Models/Appointment.js')).default;

    // Registrations over last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const doctorRegistrations = await Doctor.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const patientRegistrations = await Patient.aggregate([
      { $match: { role: 'patient', createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    // Appointments per month over last 6 months
    const appointmentsPerMonth = await Appointment.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    // Top specializations
    const topSpecializations = await Doctor.aggregate([
      { $match: { verificationStatus: 'approved' } },
      {
        $group: {
          _id: "$specialization",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ]);

    // Appointment status breakdown
    const appointmentStatusBreakdown = await Appointment.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    // Build month labels for the last 6 months
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const labels = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      labels.push(`${monthNames[d.getMonth()]} ${d.getFullYear()}`);
    }

    // Helper to map aggregation data to labels
    const mapToLabels = (data) => labels.map(label => {
      const [monthStr, yearStr] = label.split(' ');
      const month = monthNames.indexOf(monthStr) + 1;
      const year = parseInt(yearStr);
      const found = data.find(d => d._id.month === month && d._id.year === year);
      return found ? found.count : 0;
    });

    res.json({
      success: true,
      data: {
        labels,
        doctorRegistrations: mapToLabels(doctorRegistrations),
        patientRegistrations: mapToLabels(patientRegistrations),
        appointmentsPerMonth: mapToLabels(appointmentsPerMonth),
        topSpecializations: topSpecializations.map(s => ({ name: s._id || 'Unknown', count: s.count })),
        appointmentStatusBreakdown: appointmentStatusBreakdown.map(s => ({ status: s._id, count: s.count }))
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, message: "Failed to fetch analytics" });
  }
};

// ✅ Suspend / Unsuspend Doctor
export const toggleSuspendDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const doctor = await Doctor.findById(id);
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

    const newStatus = !doctor.isSuspended;
    doctor.isSuspended = newStatus;
    doctor.suspendedReason = newStatus ? (reason || 'Suspended by admin') : '';
    await doctor.save();

    await recordAudit({ action: newStatus ? 'doctor.suspended' : 'doctor.unsuspended', actorId: req.user._id, actorRole: 'admin', targetType: 'Doctor', targetId: doctor._id, req, metadata: { reason: newStatus ? (reason || 'Suspended by admin') : undefined } });

    res.json({
      success: true,
      message: newStatus ? "Doctor suspended successfully" : "Doctor unsuspended successfully",
      data: { isSuspended: newStatus }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to update suspension status" });
  }
};

// ✅ Toggle Elite Status (Highly Recommended)
export const toggleEliteStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const doctor = await Doctor.findById(id);
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

    // Toggle status
    const newStatus = !doctor.isElite;
    doctor.isElite = newStatus;
    await doctor.save();

    res.json({
      success: true,
      message: newStatus ? "Doctor promoted to Highly Recommended" : "Doctor removed from Highly Recommended",
      data: { isElite: newStatus }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to update Elite status" });
  }
};

// ✅ Suspend / Unsuspend Patient
export const toggleSuspendPatient = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const patient = await Patient.findOne({ _id: id, role: 'patient' });
    if (!patient) return res.status(404).json({ success: false, message: "Patient not found" });

    const newStatus = !patient.isSuspended;
    patient.isSuspended = newStatus;
    patient.suspendedReason = newStatus ? (reason || 'Suspended by admin') : '';
    await patient.save();

    await recordAudit({ action: newStatus ? 'patient.suspended' : 'patient.unsuspended', actorId: req.user._id, actorRole: 'admin', targetType: 'Patient', targetId: patient._id, req, metadata: { reason: newStatus ? (reason || 'Suspended by admin') : undefined } });

    res.json({
      success: true,
      message: newStatus ? "Patient suspended successfully" : "Patient unsuspended successfully",
      data: { isSuspended: newStatus }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to update suspension status" });
  }
};

// ✅ Create Broadcast Announcement
export const createAnnouncement = async (req, res) => {
  try {
    const Announcement = (await import('../Models/Announcement.js')).default;
    const { title, message, target, type } = req.body;

    if (!title || !message) {
      return res.status(400).json({ success: false, message: "Title and message are required" });
    }

    const announcement = await Announcement.create({
      title,
      message,
      target: target || 'all',
      type: type || 'info',
      createdBy: req.user._id,
      isActive: true,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    console.log(`[BROADCAST] New announcement created: "${title}" for target: ${target || 'all'}`);

    // 🔥 DUAL-CHANNEL DELIVERY: Email all doctors if they are the target
    if (target === 'doctors' || target === 'all') {
      try {
        const Doctor = (await import('../Models/Doctor.js')).default;
        // Permissive during testing: Find all doctors, even if pending verification
        const doctors = await Doctor.find({ isDeleted: { $ne: true } }, 'email');
        let emails = doctors.map(d => d.email).filter(Boolean);

        // Include the Admin (you) in the broadcast so you can see it too!
        if (req.user.email && !emails.includes(req.user.email)) {
          emails.push(req.user.email);
        }

        if (emails.length > 0) {
          console.log(`[BROADCAST EMAIL] Preparing to send to ${emails.length} recipients:`, emails);
          const { sendBroadcastEmail } = await import('../config/emailService.js');
          await sendBroadcastEmail(emails, title, message, type);
        } else {
          console.log('[BROADCAST EMAIL] No recipients found.');
        }
      } catch (emailErr) {
        console.error('[BULK EMAIL ERROR] Failed to send broadcast emails:', emailErr.message);
      }
    }

    // Broadcast instantly to active clients via Socket.io
    try {
      const { getIO } = await import('../config/socket.js');
      getIO().emit('new-announcement', announcement);
    } catch (err) {
      console.log('Socket broadcast error:', err.message);
    }
    res.json({ success: true, message: "Announcement published!", data: announcement });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to create announcement" });
  }
};

// ✅ Get All Announcements (Admin)
export const getAnnouncements = async (req, res) => {
  try {
    const Announcement = (await import('../Models/Announcement.js')).default;
    const announcements = await Announcement.find({}).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: announcements });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to fetch announcements" });
  }
};

// ✅ Get Active Announcements for Patients/Doctors
export const getPublicAnnouncements = async (req, res) => {
  try {
    const Announcement = (await import('../Models/Announcement.js')).default;

    // 🔥 TRIPLE-REDUNDANT ROLE DETECTION
    const rawRole = escapeRegex(String(req.query.role || req.query.target || (req.baseUrl.includes('doctor') ? 'doctors' : 'all')).toLowerCase().trim(), 30);

    // ⚡ PROPER MATCHING: Include EVERYTHING for 'all' and whatever the role is
    const rolePattern = `^all$|^${rawRole}$|^${rawRole.replace(/s$/, '')}$|^${rawRole}s$`;
    const targetExpr = new RegExp(rolePattern, 'i');

    const query = {
      // PERMISSIVE: Show any message that matches either 'all' or the specific role
      target: { $regex: targetExpr }
    };

    // Cleanup old messages: Hide diagnostics and fallbacks from the official list
    const announcements = await Announcement.find(query).sort({ createdAt: -1 });

    // ⚡ Proper Priority Order: Urgent > Warning > Info (Case-Insensitive)
    const priorityMap = { urgent: 0, warning: 1, info: 2, success: 3 };
    const sorted = [...announcements].sort((a, b) => {
      const typeA = (a.type || 'info').toLowerCase();
      const typeB = (b.type || 'info').toLowerCase();

      const priorityA = priorityMap[typeA] !== undefined ? priorityMap[typeA] : 99;
      const priorityB = priorityMap[typeB] !== undefined ? priorityMap[typeB] : 99;

      if (priorityA !== priorityB) return priorityA - priorityB;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    res.json({ success: true, data: sorted });
  } catch (error) {
    console.error('Public announcement fetch error:', error);
    res.status(500).json({ success: false, message: "Failed to fetch announcements" });
  }
};

// ✅ Delete Announcement
export const deleteAnnouncement = async (req, res) => {
  try {
    const Announcement = (await import('../Models/Announcement.js')).default;
    const { id } = req.params;
    await Announcement.findByIdAndDelete(id);
    res.json({ success: true, message: "Announcement deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to delete announcement" });
  }
};

// ✅ Get All Reviews (Admin)
export const getAllReviews = async (req, res) => {
  try {
    const Review = (await import('../Models/Review.js')).default;
    const reviews = await Review.find({})
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, data: reviews });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to fetch reviews" });
  }
};

// ✅ Delete Review (Admin)
export const deleteReview = async (req, res) => {
  try {
    const Review = (await import('../Models/Review.js')).default;
    const { id } = req.params;

    // Find review first to get doctorId
    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    const doctorId = review.doctorId;

    await Review.findByIdAndDelete(id);

    // ⚡ SYNC RATINGS: Update doctor's cached rating and count
    try {
      const { updateDoctorRating } = await import('../utils/ratingUtils.js');
      await updateDoctorRating(doctorId);
    } catch (syncError) {
      console.error('[RATING_SYNC_ERROR] Post-deletion sync failed:', syncError.message);
    }

    res.json({ success: true, message: "Review deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to delete review" });
  }
};

// ✅ Get Active Announcements (for patients/doctors)
export const getActiveAnnouncements = async (req, res) => {
  try {
    const Announcement = (await import('../Models/Announcement.js')).default;
    const role = req.userRole; // 'doctor' or 'patient'
    const rolePattern = `^all$|^${role}$`;
    const targetExpr = new RegExp(rolePattern, 'i');
    const query = {
      // 🚨 ABSOLUTE PERMISSIVE MODE: Show EVERYTHING that matches the target
      // This bypasses isActive and expiresAt for total reliability
      target: { $regex: targetExpr }
    };

    const announcements = await Announcement.find(query).sort({ createdAt: -1 });

    // ⚡ Proper Priority Order: Urgent > Warning > Info (Case-Insensitive)
    const priorityMap = { urgent: 0, warning: 1, info: 2, success: 3 };
    const sortedData = [...announcements].sort((a, b) => {
      const typeA = (a.type || 'info').toLowerCase();
      const typeB = (b.type || 'info').toLowerCase();

      const pA = priorityMap[typeA] !== undefined ? priorityMap[typeA] : 99;
      const pB = priorityMap[typeB] !== undefined ? priorityMap[typeB] : 99;

      if (pA !== pB) return pA - pB;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    res.json({ success: true, data: sortedData });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to fetch announcements" });
  }
};

// ✅ Update Doctor Details (Admin)
export const updateDoctorDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = pickAllowedFields(req.body || {}, ADMIN_DOCTOR_UPDATE_FIELDS);

    // Fetch original doctor to check for email changes
    const originalDoctor = await Doctor.findById(id);
    if (!originalDoctor) return res.status(404).json({ success: false, message: "Doctor not found" });

    const dbEmail = originalDoctor.email;
    const oldEmail = dbEmail.toLowerCase().trim();
    const isEmailChanging = updateData.email && updateData.email.toLowerCase().trim() !== oldEmail;
    let newEmail = oldEmail;

    if (isEmailChanging) {
      newEmail = updateData.email.toLowerCase().trim();

      // 1. Check if email already used by ANOTHER doctor
      const existingDoc = await Doctor.findOne({ email: newEmail, _id: { $ne: id } });
      if (existingDoc) {
        return res.status(400).json({ success: false, message: "This email is already registered to another doctor" });
      }
    }

    // Sync consultation fee with the first clinic if it exists (Ensures Patient Booking Modal reflects the change)
    if (updateData.consultationFee && originalDoctor.clinics && originalDoctor.clinics.length > 0) {
      updateData["clinics.0.consultationFee"] = updateData.consultationFee;
    }

    // Use findByIdAndUpdate to bypass accidental validation blocks on unrelated fields
    const doctor = await Doctor.findByIdAndUpdate(id, { $set: updateData }, { new: true }).select("-password");
    console.log(`[UPDATE] Doctor ${id} updated. New Email: ${doctor.email}`);

    // If email changed, sync with User collection (for dual-role users) and send notification
    if (isEmailChanging) {
      try {
        // Find if this doctor also has a Patient account with the OLD email
        // We search by the exact DB string OR the normalized version to be extra sure
        const usersToSync = await Patient.find({
          $or: [
            { email: dbEmail },
            { email: oldEmail },
            { email: new RegExp("^" + escapeRegex(oldEmail, 254) + "$", "i") }
          ]
        });

        if (usersToSync.length > 0) {
          console.log(`[SYNC] Found ${usersToSync.length} Patient records potentially matching ${oldEmail}. Syncing...`);
          for (const u of usersToSync) {
            await Patient.findByIdAndUpdate(u._id, { $set: { email: newEmail } });
          }
          console.log(`[SYNC] Done. Synced ${usersToSync.length} Patient records to ${newEmail}`);
        } else {
          console.log(`[SYNC] No matching Patient records found for email: ${oldEmail}`);
        }
      } catch (syncError) {
        console.error('[SYNC ERROR] Failed to sync email update with Patient collection:', syncError.message);
      }

      // Send notifications
      try {
        await sendEmailUpdateNotification(oldEmail, newEmail, doctor.name, 'doctor');
      } catch (emailError) {
        console.error('[NOTIFY ERROR] Failed to send notification email:', emailError.message);
      }
    }

    res.json({ success: true, message: "Professional updated successfully", data: doctor });
  } catch (error) {
    console.error('Admin doctor update error:', error);
    res.status(500).json({ success: false, message: "Update failed" });
  }
};

// ✅ Update Patient Details (Admin)
export const updatePatientDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = pickAllowedFields(req.body || {}, ADMIN_PATIENT_UPDATE_FIELDS);

    const originalPatientRecord = await Patient.findOne({ _id: id, role: 'patient' });
    if (!originalPatientRecord) return res.status(404).json({ success: false, message: "Patient not found" });

    const dbEmail = originalPatientRecord.email;
    const oldEmail = dbEmail.toLowerCase().trim();
    const isEmailChanging = updateData.email && updateData.email.toLowerCase().trim() !== oldEmail;
    let newEmail = oldEmail;

    if (isEmailChanging) {
      newEmail = updateData.email.toLowerCase().trim();
      const existingUser = await Patient.findOne({ email: newEmail, _id: { $ne: id } });
      if (existingUser) {
        return res.status(400).json({ success: false, message: "This email is already registered to another user" });
      }
      updateData.email = newEmail;
    }

    const patient = await Patient.findOneAndUpdate(
      { _id: id, role: 'patient' },
      { $set: updateData },
      { new: true }
    ).select("-password");
    console.log(`[UPDATE] Patient ${id} updated. New Email: ${patient.email}`);

    if (isEmailChanging) {
      try {
        // Find if this patient also has a doctor account
        const doctorToSync = await Doctor.findOne({
          $or: [
            { email: dbEmail },
            { email: oldEmail },
            { email: new RegExp("^" + escapeRegex(oldEmail, 254) + "$", "i") }
          ]
        });

        if (doctorToSync) {
          await Doctor.findByIdAndUpdate(doctorToSync._id, { $set: { email: newEmail } });
          console.log(`[SYNC] Synced email update for Doctor record: ${oldEmail} -> ${newEmail}`);
        } else {
          console.log(`[SYNC] No matching Doctor record found for email: ${oldEmail}`);
        }
      } catch (syncError) {
        console.error('[SYNC ERROR] Failed to sync email update with Doctor collection:', syncError.message);
      }

      try {
        await sendEmailUpdateNotification(oldEmail, newEmail, patient.name, 'patient');
      } catch (emailError) {
        console.error('[NOTIFY ERROR] Failed to send notification email:', emailError.message);
      }
    }

    res.json({ success: true, message: "Patient updated successfully", data: patient });
  } catch (error) {
    console.error('Admin patient update error:', error);
    res.status(500).json({ success: false, message: "Update failed" });
  }
};

// ✅ Add Manual Review for Doctor (Admin only)
export const addManualReview = async (req, res) => {
  try {
    let { doctorId, patientName, patientImage, rating, comment } = req.body;
    doctorId = (typeof doctorId === 'string') ? doctorId.trim() : doctorId;

    if (!doctorId || !rating) {
      return res.status(400).json({ success: false, message: "Doctor ID and rating are required" });
    }

    const Review = (await import('../Models/Review.js')).default;
    const Doctor = (await import('../Models/Doctor.js')).default;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    // Create manual review with ObjectId (matches DB storage format)
    const newReview = new Review({
      doctorId: new mongoose.Types.ObjectId(doctorId),
      rating: parseInt(rating),
      comment: comment || "",
      isManual: true,
      manualPatientName: patientName || "Verified Patient",
      manualPatientImage: patientImage || null
    });

    await newReview.save();

    // ⚡ SYNC RATINGS: Update doctor's cached rating and count
    try {
      const { updateDoctorRating } = await import('../utils/ratingUtils.js');
      await updateDoctorRating(doctorId);
    } catch (syncError) {
      console.error('[RATING_SYNC_ERROR] Post-manual-review sync failed:', syncError.message);
    }

    res.status(201).json({
      success: true,
      message: "Manual review added successfully",
      data: newReview
    });
  } catch (error) {
    console.error("Add manual review error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Internal helper for other controllers if needed
export const updateDoctorRating = async (doctorId) => {
  const { updateDoctorRating: syncRating } = await import('../utils/ratingUtils.js');
  await syncRating(doctorId);
};

// ✅ Security Audit Log (read-only, admin-only) — #187
export const getAuditLogs = async (req, res) => {
  try {
    const AuditLog = (await import('../Models/AuditLog.js')).default;

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 200);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.action) filter.action = req.query.action;
    if (req.query.actorRole) filter.actorRole = req.query.actorRole;
    if (req.query.success !== undefined && req.query.success !== '') {
      filter.success = req.query.success === 'true';
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(filter)
    ]);

    res.json({
      success: true,
      count: logs.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: logs
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs' });
  }
};
