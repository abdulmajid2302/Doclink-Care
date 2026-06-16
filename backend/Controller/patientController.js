import Patient from '../Models/Patient.js';
import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 🚀 High-Speed Slot Cache
export const docSlotsCache = new Map();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Patient Signup

import generateToken from '../utils/generateToken.js';
import { sendCancellationEmail, sendAppointmentRequestEmail, sendOTPEmail, sendPatientWelcomeEmail } from '../config/emailService.js';
import { OAuth2Client } from 'google-auth-library';
import Review from '../Models/Review.js';
import mongoose from 'mongoose';
// SMS Import removed per user request

export const patientSignup = async (req, res) => {

  try {
    const { name, email, phone, password, dateOfBirth, gender } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields'
      });
    }

    // Check if patient already exists (cross-collection check)
    const cleanedEmail = email.toLowerCase().trim();
    const cleanedPhone = phone.trim();

    // ❌ Block re-registration from admin-deleted accounts
    const deletedAccount = await Patient.findOne({ email: cleanedEmail, isDeleted: true });
    if (deletedAccount) {
      return res.status(403).json({
        success: false,
        message: 'This email address has been permanently removed from our system and cannot be used to register again. Please contact support.',
        field: 'email'
      });
    }

    const suspendedAccount = await Patient.findOne({ email: cleanedEmail, isSuspended: true });
    if (suspendedAccount) {
      return res.status(403).json({
        success: false,
        message: 'This account has been suspended by the administration. Please contact us to recover your account.',
        field: 'email'
      });
    }

    const [
      userByEmail,
      userByPhone,
      doctorByEmail,
      doctorByPhone
    ] = await Promise.all([
      Patient.findOne({ email: cleanedEmail }),
      Patient.findOne({
        $or: [
          { phone: cleanedPhone },
          { phone: cleanedPhone.replace(/^\+920?/, '0') },
          { phone: '0' + cleanedPhone.replace(/^\+92/, '') },
          { phone: cleanedPhone.startsWith('0') ? '+92' + cleanedPhone.substring(1) : cleanedPhone },
          { phone: cleanedPhone.startsWith('0') ? '+92' + cleanedPhone : cleanedPhone }
        ]
      }),
      Doctor.findOne({ email: cleanedEmail }),
      Doctor.findOne({ phone: cleanedPhone })
    ]);

    // Strictly block if email/phone already used by ANOTHER patient in the User collection
    if (userByEmail) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already in use by another patient.',
        field: 'email'
      });
    }

    if (userByPhone) {
      return res.status(409).json({
        success: false,
        message: 'This phone number is already registered to another patient.',
        field: 'phone'
      });
    }

    // Note: If doctorByEmail or doctorByPhone exist, we ALLOW signup to support dual-role accounts.
    // The patient record will be created in the User collection independently.


    // Enhanced Validation
    const passwordRegex = /.{6,}/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    // Flexible phone validation for Pakistan (03... or +92...)
    const phoneTrimmed = phone.trim().replace(/\s/g, '');
    const pkLocalRegex = /^0\d{10}$/;
    const pkIntlRegex = /^\+920?\d{10}$/; // Allows +9203... or +923...

    if (!(pkLocalRegex.test(phoneTrimmed) || pkIntlRegex.test(phoneTrimmed))) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid Pakistani phone number (e.g. 03001234567 or +9203001234567)'
      });
    }

    // Create patient user
    const patient = await Patient.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password, // Will be hashed by pre-save middleware
      role: 'patient',
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      gender: gender || 'other',
      isVerified: true, // Patients don't need admin verification
      profileImage: doctorByEmail?.profileImage || null
    });


    // Generate token
    const token = generateToken(res, patient._id, 'patient');

    // sendPatientWelcomeEmail(patient.email, patient.name).catch(err => console.error('Welcome email failed:', err));

    // Return safe patient object (no password)
    const safePatient = {
      _id: patient._id,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
      role: patient.role,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      profileImage: patient.profileImage,
      createdAt: patient.createdAt
    };


    res.status(201).json({
      success: true,
      message: 'Patient account created successfully',
      token,
      data: safePatient
    });

  } catch (error) {
    console.error('Patient signup error:', error);

    let errorMessage = 'Registration failed. Please try again.';
    let statusCode = 400;

    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      errorMessage = validationErrors.join(', ');
    } else if (error.code === 11000) {
      errorMessage = 'An account with this email already exists.';
      statusCode = 409;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Google Login
export const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ success: false, message: 'Google credential is required' });
    }

    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { email, name, picture, sub: googleId } = payload;

    // Find or create user
    let user = await Patient.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Create new patient account
      user = await Patient.create({
        name,
        email: email.toLowerCase(),
        password: Math.random().toString(36).slice(-10),
        role: 'patient',
        isVerified: true,
        profileImage: picture,
        googleId,
        createdVia: 'google'
      });
    } else if (user.role !== 'patient') {
      return res.status(403).json({
        success: false,
        message: `This account is registered as a ${user.role}. Please login via the correct portal.`
      });
    } else if (!user.googleId) {
      user.googleId = googleId;
      if (picture && !user.profileImage) user.profileImage = picture;
      await user.save();
    }

    // Generate token
    const token = generateToken(res, user._id, 'patient');

    res.status(200).json({
      success: true,
      token,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
        isAuthenticated: true
      }
    });

  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ success: false, message: 'Google authentication failed' });
  }
};

// Patient Login
export const patientLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    const cleanedEmail = email.toString().toLowerCase().trim();
    console.log(`[PATIENT LOGIN] Attempting login for: ${cleanedEmail}`);

    // Check if this email belongs to a deleted (admin-removed) account
    const deletedAccount = await Patient.findOne({
      email: cleanedEmail,
      isDeleted: true
    });

    if (deletedAccount) {
      console.log(`[PATIENT LOGIN] Blocked — account deleted by admin: ${cleanedEmail}`);
      return res.status(403).json({
        success: false,
        message: 'This account has been permanently removed by an administrator. Please contact support for assistance.',
        field: 'email'
      });
    }

    // Find patient with password field included
    const patient = await Patient.findOne({
      email: cleanedEmail,
      role: 'patient'
    }).select('+password');

    if (!patient) {
      console.log(`[PATIENT LOGIN] Patient not found in User collection with email: ${cleanedEmail}`);
      return res.status(401).json({
        success: false,
        message: 'Invalid or wrong email',
        field: 'email'
      });
    }

    // Check password
    const isMatch = await patient.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password',
        field: 'password'
      });
    }

    // Check if account is suspended
    if (patient.isSuspended) {
      console.log(`[PATIENT LOGIN] Blocked — account suspended by admin: ${cleanedEmail}`);
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by the administration. Please contact us to recover your account.',
        field: 'email'
      });
    }

    // Update last login
    patient.lastLogin = new Date();
    await patient.save();


    // Generate token
    const token = generateToken(res, patient._id, 'patient');

    // Return safe patient object
    const safePatient = {
      _id: patient._id,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
      role: patient.role,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      profileImage: patient.profileImage, // Include profile image
      lastLogin: patient.lastLogin,
      isAuthenticated: true // Added for frontend consistency
    };

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: safePatient
    });

  } catch (error) {
    console.error('Patient login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Find Account by Email (Replaced Phone per user request)
export const findAccountByEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required'
      });
    }

    const patient = await Patient.findOne({
      email: email.toLowerCase().trim(),
      role: 'patient'
    }).select('name email');

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'No patient account found with this email address'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Account found. Please proceed to receive your security code via email.'
    });

  } catch (error) {
    console.error('Find account error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Send OTP (Email only per user request)
export const sendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const patient = await Patient.findOne({ email: email.toLowerCase().trim(), role: 'patient' });
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Account not found' });
    }

    // Check if an OTP was recently sent (2-minute cooldown)
    if (patient.otpExpiry && patient.otp) {
      const timeSinceSent = 10 * 60 * 1000 - (new Date(patient.otpExpiry).getTime() - Date.now());
      const cooldownPeriod = 2 * 60 * 1000;
      if (timeSinceSent < cooldownPeriod) {
        const remainingMs = cooldownPeriod - timeSinceSent;
        const remainingSeconds = Math.ceil(remainingMs / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`
        });
      }
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60000); // 10 minutes

    patient.otp = otp;
    patient.otpExpiry = otpExpiry;
    patient.otpAttempts = 0;
    await patient.save();

    // EMAIL ONLY (SMS disabled per user request)
    console.log(`[AUTH] OTP for ${email}: ${otp}`);

    // Send via email
    if (patient.email) {
      await sendOTPEmail(patient.email, patient.name, otp);
    }

    res.status(200).json({
      success: true,
      message: 'Verification code has been sent to your registered email'
    });

  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ success: false, message: 'Failed to send verification code' });
  }
};

// Verify OTP
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and verification code are required' });
    }

    const patient = await Patient.findOne({
      email: email.toLowerCase().trim(),
      role: 'patient'
    });

    if (!patient || !patient.otp || !patient.otpExpiry || new Date(patient.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new one.'
      });
    }

    if (patient.otpAttempts >= 3) {
      patient.otp = undefined;
      patient.otpExpiry = undefined;
      patient.otpAttempts = 0;
      await patient.save();
      return res.status(400).json({
        success: false,
        message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
      });
    }

    if (patient.otp !== otp) {
      const updatedAttempts = (patient.otpAttempts || 0) + 1;
      if (updatedAttempts >= 3) {
        patient.otp = undefined;
        patient.otpExpiry = undefined;
        patient.otpAttempts = 0;
        await patient.save();
        return res.status(400).json({
          success: false,
          message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
        });
      } else {
        patient.otpAttempts = updatedAttempts;
        await patient.save();
        return res.status(400).json({
          success: false,
          message: `Invalid verification code. You have ${3 - updatedAttempts} attempt(s) remaining.`
        });
      }
    }

    // OTP correct - reset attempts
    patient.otpAttempts = 0;
    await patient.save();

    res.status(200).json({
      success: true,
      message: 'Code verified successfully',
      data: {
        name: patient.name,
        email: patient.email.replace(/(.{2})(.*)(?=@)/, (gp1, gp2, gp3) => gp2 + '*'.repeat(gp3.length))
      }
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ success: false, message: 'Verification failed' });
  }
};

// Reset Password with OTP
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Secure password validation
    const passwordRegex = /.{8,}/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.'
      });
    }

    const patient = await Patient.findOne({
      email: email.toLowerCase().trim(),
      role: 'patient'
    });

    if (!patient || !patient.otp || !patient.otpExpiry || new Date(patient.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new one.'
      });
    }

    // Enforce brute-force limit (max 3 attempts)
    if (patient.otpAttempts >= 3) {
      patient.otp = undefined;
      patient.otpExpiry = undefined;
      patient.otpAttempts = 0;
      await patient.save();
      return res.status(400).json({
        success: false,
        message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
      });
    }

    if (patient.otp !== otp) {
      const updatedAttempts = (patient.otpAttempts || 0) + 1;
      if (updatedAttempts >= 3) {
        patient.otp = undefined;
        patient.otpExpiry = undefined;
        patient.otpAttempts = 0;
        await patient.save();
        return res.status(400).json({
          success: false,
          message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
        });
      } else {
        patient.otpAttempts = updatedAttempts;
        await patient.save();
        return res.status(400).json({
          success: false,
          message: `Invalid verification code. You have ${3 - updatedAttempts} attempt(s) remaining.`
        });
      }
    }

    // OTP correct — update password and clear OTP fields
    patient.password = newPassword;
    patient.otp = undefined;
    patient.otpExpiry = undefined;
    patient.otpAttempts = 0;

    await patient.save();

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. Please login with your new password.'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password. Please try again.'
    });
  }
};

// Patient Logout
export const patientLogout = (req, res) => {
  // With JWT, logout is handled on the client side by removing the token
  // We just confirm the logout request
  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
};

// Get Patient Profile
export const getPatientProfile = async (req, res) => {
  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const patient = await Patient.findById(req.user._id)
      .select('-password');

    if (!patient || patient.role !== 'patient') {
      // Patient account has been deleted
      // No session to destroy with JWT
      return res.status(401).json({
        success: false,
        message: 'Your account has been removed from the system. Please contact support.'
      });
    }

    res.status(200).json({
      success: true,
      data: patient
    });

  } catch (error) {
    console.error('Get patient profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Upload Profile Image
export const uploadProfileImage = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const patient = await Patient.findById(req.user._id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Delete old profile image if exists and it's not an external URL (like dicebear)
    if (patient.profileImage && !patient.profileImage.startsWith('http')) {
      const oldImagePath = path.join(__dirname, '..', patient.profileImage);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // Save new profile image path
    // If using Cloudinary, req.file.path will be the full URL
    // If using Disk, we save a relative path
    const useCloudinary = process.env.USE_CLOUDINARY === 'true' || (req.file.path && req.file.path.startsWith('http'));
    let profileImage;

    if (useCloudinary && req.file.path.startsWith('http')) {
      profileImage = req.file.path;
    } else {
      profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    // Use findByIdAndUpdate to bypass pre-save hooks and complex validation for simple image update
    const updatedPatient = await Patient.findByIdAndUpdate(
      req.user._id,
      { profileImage },
      { new: true, runValidators: false }
    );

    if (!updatedPatient) {
      return res.status(404).json({ success: false, message: 'Patient not found after update' });
    }

    // [DUAL-ROLE SYNC] If patient has a doctor account with same email, sync the profile picture
    try {
      if (updatedPatient.email) {
        await Doctor.findOneAndUpdate(
          { email: updatedPatient.email.toLowerCase().trim() },
          { profileImage },
          { new: true, runValidators: false }
        );
      }
    } catch (syncError) {
      console.error('Dual-role image sync failed (Patient -> Doctor):', syncError);
      // Non-blocking
    }

    res.status(200).json({
      success: true,
      message: 'Profile image uploaded successfully',
      data: {
        profileImage: updatedPatient.profileImage
      }
    });

  } catch (error) {
    console.error('Upload profile image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload profile image'
    });
  }
};

// Delete Profile Image
export const deleteProfileImage = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const patient = await Patient.findById(req.user._id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Delete image file if exists
    if (patient.profileImage && !patient.profileImage.startsWith('http')) {
      const imagePath = path.join(__dirname, '..', patient.profileImage);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    // Remove profile image from database
    patient.profileImage = null;
    await patient.save();

    res.status(200).json({
      success: true,
      message: 'Profile image deleted successfully'
    });

  } catch (error) {
    console.error('Delete profile image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete profile image'
    });
  }
};

// Update Patient Profile
export const updatePatientProfile = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const { name, phone, city, age, gender, bloodGroup } = req.body;

    // Find and update the patient
    const patient = await Patient.findById(req.user._id);

    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({
        success: false,
        message: 'Patient account not found'
      });
    }

    // Update fields if provided
    if (name) patient.name = name.trim();
    if (phone) patient.phone = phone.trim();
    if (city) patient.city = city.trim();
    if (gender) patient.gender = gender;
    if (bloodGroup) patient.bloodGroup = bloodGroup;

    // Convert age to DOB if needed, or just store age if you add it to schema
    // For now we'll assume the schema handles what we send or we map purposefully.
    // Based on user.js, it has dateOfBirth, gender, bloodGroup.
    if (age) {
      // Simple conversion: subtract age from current year
      const dob = new Date();
      dob.setFullYear(dob.getFullYear() - parseInt(age));
      patient.dateOfBirth = dob;
    }

    await patient.save();

    // Return safe patient object
    const safePatient = {
      _id: patient._id,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
      role: patient.role,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      city: patient.city,
      profileImage: patient.profileImage,
      isAuthenticated: true
    };

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: safePatient
    });

  } catch (error) {
    console.error('Update patient profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Check pending appointments count (to prevent multiple bookings)
export const checkAppointments = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const pendingCount = await Appointment.countDocuments({
      patientId: req.user._id,
      status: 'pending'
    });

    res.status(200).json({
      success: true,
      data: {
        pendingCount,
        canBook: true // Multiple pending appointments now allowed
      }
    });

  } catch (error) {
    console.error('Check appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check appointments',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Book appointment
export const bookAppointment = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in to book an appointment.'
      });
    }

    const { doctorId, doctorName, specialization, consultationFee, preferredDate, preferredTime } = req.body;

    if (!doctorId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor ID is required'
      });
    }

    // Check if patient is blocked by the doctor (3-Strikes Rule)
    const BlockedPatient = (await import('../Models/BlockedPatient.js')).default;
    const isBlocked = await BlockedPatient.findOne({
      doctorId,
      patientId: req.user._id,
      isBlocked: true
    });

    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'You are unable to book an appointment with this doctor.'
      });
    }

    // Limit patient to 3 total active (pending/confirmed) appointments
    const activeAppointmentsCount = await Appointment.countDocuments({
      patientId: req.user._id,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (activeAppointmentsCount >= 3) {
      console.log(`[BOOKING_LIMIT] User ${req.user.email} has ${activeAppointmentsCount} active appointments.`);
      return res.status(400).json({
        success: false,
        message: `Appointment limit reached. You currently have ${activeAppointmentsCount} active sessions (Pending or Confirmed). Please wait for these to be completed before booking more.`
      });
    }

    // Check for overlapping appointments (same date and time)
    if (preferredDate && preferredTime) {
      const targetDate = new Date(preferredDate);
      // We look for appointments that are either pending or confirmed at the same time
      const timeConflict = await Appointment.findOne({
        patientId: req.user._id,
        preferredDate: {
          $gte: new Date(targetDate.setHours(0, 0, 0, 0)),
          $lt: new Date(targetDate.setHours(23, 59, 59, 999))
        },
        preferredTime: preferredTime,
        status: { $in: ['pending', 'confirmed'] }
      }).select('doctorName doctorId');

      if (timeConflict) {
        if (timeConflict.doctorId.toString() === doctorId) {
          return res.status(400).json({
            success: false,
            message: `You already have a pending appointment request with this doctor at ${preferredTime}.`
          });
        } else {
          return res.status(400).json({
            success: false,
            message: `You already have an appointment scheduled with ${timeConflict.doctorName} at this time.`,
            conflictDoctor: timeConflict.doctorName
          });
        }
      }
    }

    // Get patient details
    const patient = await Patient.findById(req.user._id);
    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Get doctor details
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isApproved) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or not verified'
      });
    }

    // Prevent self-booking (Doctor booking with themselves)
    if (patient.email === doctor.email) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book an appointment with yourself.'
      });
    }

    // Create appointment
    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId: doctorId,
      patientName: patient.name,
      patientEmail: patient.email,
      patientPhone: patient.phone || 'Not Provided',
      doctorName: doctorName || doctor.name,
      specialization: specialization || doctor.specialization,
      consultationFee: consultationFee || doctor.consultationFee,
      preferredDate: preferredDate ? new Date(preferredDate) : undefined,
      preferredTime: preferredTime || undefined,
      duration: parseInt(req.body.duration) || parseInt(doctor.visitDuration) || 30,
      clinicName: req.body.clinicName || 'Main Clinic',
      city: req.body.city || '',
      status: 'pending'
    });

    // ⚡ INVALIDATE CACHE TO PREVENT OVERBOOKING
    if (docSlotsCache.has(doctorId.toString())) {
      docSlotsCache.delete(doctorId.toString());
    }

    // Send notification email to patient
    sendAppointmentRequestEmail(
      patient.email,
      patient.name,
      doctor.name,
      appointment.preferredDate,
      appointment.preferredTime
    ).catch(err => console.error('Failed to send appointment request email:', err));

    res.status(201).json({
      success: true,
      message: 'Appointment request submitted successfully. The doctor will confirm your appointment.',
      data: appointment
    });

  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to book appointment: ' + error.message,
      error: error.stack
    });
  }
};

// Get patient appointments
export const getPatientAppointments = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const appointments = await Appointment.find({
      patientId: req.user._id
    })
      .populate('doctorId', 'name specialization city clinicName consultationFee phone email hospital profileImage')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });

  } catch (error) {
    console.error('Get patient appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Cancel Appointment (Patient)
export const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { cancellationReason } = req.body;
    const patientId = req.user._id;

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== patientId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this appointment' });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a completed appointment' });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Appointment is already cancelled' });
    }

    appointment.status = 'cancelled';
    appointment.cancelledBy = 'patient';
    appointment.cancellationReason = cancellationReason || 'Cancelled by patient';
    appointment.cancelledAt = new Date();

    await appointment.save();

    // ⚡ INVALIDATE CACHE TO RE-OPEN THE SLOT
    if (docSlotsCache.has(appointment.doctorId.toString())) {
      docSlotsCache.delete(appointment.doctorId.toString());
    }

    // Notify Patient
    sendCancellationEmail(
      appointment.patientEmail,
      appointment.patientName,
      `Dr. ${appointment.doctorName}`,
      appointment.appointmentDate || appointment.preferredDate,
      appointment.appointmentTime || appointment.preferredTime,
      'patient',
      appointment.cancellationReason
    ).catch(err => console.error('Error sending cancellation email to patient:', err));

    // Notify Doctor
    try {
      const doctor = await Doctor.findById(appointment.doctorId);
      if (doctor && doctor.email) {
        sendCancellationEmail(
          doctor.email,
          doctor.name,
          appointment.patientName,
          appointment.appointmentDate || appointment.preferredDate,
          appointment.appointmentTime || appointment.preferredTime,
          'patient',
          appointment.cancellationReason
        ).catch(err => console.error('Error sending cancellation email to doctor:', err));
      }
    } catch (err) {
      console.error('Failed to notify doctor of cancellation:', err);
    }

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: appointment
    });

  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ success: false, message: 'Failed to cancel appointment' });
  }
};

// Delete Appointment (Patient - Only for Cancelled or Completed)
export const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const patientId = req.user._id;

    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== patientId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this appointment' });
    }

    // Only allow deletion of cancelled or completed appointments
    if (appointment.status === 'pending' || appointment.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: `Cannot delete a ${appointment.status} appointment. Please cancel it first if not needed.`
      });
    }

    await Appointment.findByIdAndDelete(id);

    // ⚡ INVALIDATE CACHE
    if (docSlotsCache.has(appointment.doctorId.toString())) {
      docSlotsCache.delete(appointment.doctorId.toString());
    }

    res.status(200).json({
      success: true,
      message: 'Appointment record removed from history'
    });

  } catch (error) {
    console.error('Delete appointment error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete appointment' });
  }
};


// Submit Review
export const submitReview = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const { appointmentId, rating, comment } = req.body;

    const Appointment = (await import('../Models/Appointment.js')).default;
    const Review = (await import('../Models/Review.js')).default;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      patientId: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Check if already reviewed
    const existingReview = await Review.findOne({ appointmentId });
    if (existingReview) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this appointment' });
    }

    const review = await Review.create({
      doctorId: appointment.doctorId,
      patientId: req.user._id,
      appointmentId,
      rating,
      comment
    });

    // Mark appointment as reviewed
    appointment.isReviewed = true;
    await appointment.save();

    // ⚡ SYNC RATINGS: Update doctor's cached rating and count
    try {
      const { updateDoctorRating } = await import('../utils/ratingUtils.js');
      await updateDoctorRating(appointment.doctorId);
    } catch (syncError) {
      console.error('[RATING_SYNC_ERROR] Post-submission sync failed:', syncError.message);
    }

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review
    });

  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit review' });
  }
};

// Get Doctor Availability Slots
export const getDoctorSlots = async (req, res) => {
  try {
    const { doctorId } = req.params;

    // 🚀 High-Speed Memory Cache: Return in 1ms if available and fresh (under 5 mins)
    const cacheKey = doctorId.toString();
    const cachedData = docSlotsCache.get(cacheKey);
    if (cachedData && (Date.now() - cachedData.timestamp < 5 * 60 * 1000)) {
      console.log(`[SLOTS CACHE] HIT for Doctor ${doctorId}`);
      return res.status(200).json({ success: true, data: cachedData.data, source: 'cache' });
    }

    const Doctor = (await import('../Models/Doctor.js')).default;
    const Appointment = (await import('../Models/Appointment.js')).default;

    const doctor = await Doctor.findById(doctorId).select('clinics visitDuration timings');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Aggressively extract the timing object from various formats (String, Object, Array of Strings)
    const normalizeTimings = (t) => {
      if (!t) return {};
      if (Array.isArray(t)) {
        const latestValid = [...t].reverse().find(item =>
          item && (typeof item === 'object' || (typeof item === 'string' && item.length > 5))
        );
        t = latestValid || {};
      }

      let parsed = {};
      if (typeof t === 'string' && t.trim().startsWith('{')) {
        try { parsed = JSON.parse(t); } catch (e) { parsed = {}; }
      } else {
        parsed = (t && typeof t === 'object' && !Array.isArray(t)) ? t : {};
      }

      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      const defaults = {
        monday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        tuesday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        wednesday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        thursday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        friday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        saturday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        sunday: { start: '', end: '', isAvailable: false, slotLimit: 1 }
      };

      days.forEach(day => {
        const capitalizedDay = day.charAt(0).toUpperCase() + day.slice(1);
        const dayKey = parsed[day] ? day : (parsed[capitalizedDay] ? capitalizedDay : null);

        if (!dayKey || !parsed[dayKey] || typeof parsed[dayKey] !== 'object') {
          parsed[day] = { ...defaults[day] };
        } else {
          const timing = parsed[dayKey];
          // Harden: Preserve exactly what the doctor entered
          if (timing.start === undefined || timing.start === null) timing.start = '';
          if (timing.end === undefined || timing.end === null) timing.end = '';
          if (timing.isAvailable === undefined || timing.isAvailable === null) timing.isAvailable = false;
          if (timing.slotLimit === undefined || timing.slotLimit === null || timing.slotLimit === '') {
            timing.slotLimit = 1;
          }
          parsed[day] = timing;
          if (dayKey === capitalizedDay) delete parsed[capitalizedDay];
        }
      });
      return parsed;
    };

    // Create a strict de-duplication fingerprint map to prevent "48 slots" or "missing slots" bugs
    const uniqueTimingConfigs = new Map();
    const clinicCandidates = (doctor.clinics || []).filter(c => !c.isDeleted);

    clinicCandidates.forEach(clinic => {
      const ct = normalizeTimings(clinic.timings);
      // Ensure there's at least one available day in this clinic
      const isAvailable = Object.values(ct).some(t => t && (t.isAvailable === true || t.isAvailable === 'true' || t.isAvailable === 1));

      if (isAvailable) {
        // Use a logic-based fingerprint (Time Window + Interval) to merge identical clinics
        const fingerprint = JSON.stringify(ct) + (parseInt(clinic.visitDuration) || parseInt(doctor.visitDuration) || 30);

        if (!uniqueTimingConfigs.has(fingerprint)) {
          uniqueTimingConfigs.set(fingerprint, {
            _id: clinic._id,
            timings: ct,
            clinicName: clinic.clinicName || 'Clinic',
            city: clinic.city || doctor.city || 'Hyderabad',
            visitDuration: parseInt(clinic.visitDuration) || parseInt(doctor.visitDuration) || 30
          });
        }
      }
    });

    // Fallback to Profile Timings ONLY if no active clinics were found
    if (uniqueTimingConfigs.size === 0) {
      const rootTimings = normalizeTimings(doctor.timings);
      const hasRoot = Object.values(rootTimings).some(t => t && (t.isAvailable === true || t.isAvailable === 'true' || t.isAvailable === 1));
      if (hasRoot) {
        uniqueTimingConfigs.set('profile-fallback', {
          timings: rootTimings,
          clinicName: doctor.clinicName || 'Main Clinic',
          city: doctor.city || 'Available',
          visitDuration: parseInt(doctor.visitDuration) || 30
        });
      }
    }

    const allTimings = Array.from(uniqueTimingConfigs.values());

    const today = new Date();
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const slotsData = [];

    const startOfToday = new Date(today);
    startOfToday.setHours(0, 0, 0, 0);

    // ⚡ PERFORMANCE: Only fetch the 4 fields needed for conflict detection.
    // .lean() returns plain JS objects (no Mongoose overhead), making this ~5x faster.
    const appointments = await Appointment.find({
      doctorId,
      appointmentDate: { $gte: startOfToday },
      status: { $in: ['pending', 'confirmed', 'completed', 'booked', 'accepted'] }
    })
      .select('appointmentDate appointmentTime preferredTime duration')
      .lean();

    const parseTime = (timeStr, baseDate) => {
      const d = new Date(baseDate);
      let [h, m] = timeStr.split(':');
      if (timeStr.toLowerCase().includes('pm') || timeStr.toLowerCase().includes('am')) {
        const match = timeStr.match(/(\d+):(\d+)\s*(am|pm)/i);
        if (match) {
          h = parseInt(match[1]);
          m = parseInt(match[2]);
          if (match[3].toLowerCase() === 'pm' && h < 12) h += 12;
          if (match[3].toLowerCase() === 'am' && h === 12) h = 0;
        }
      }
      d.setHours(parseInt(h), parseInt(m), 0, 0);
      return d;
    };

    // PERFORMANCE OPTIMIZATION: Pre-process appointments into a high-speed lookup map
    const appointmentMap = {};
    appointments.forEach(app => {
      const dateKey = new Date(app.appointmentDate).toISOString().split('T')[0];
      if (!appointmentMap[dateKey]) appointmentMap[dateKey] = [];

      const appStart = parseTime(app.appointmentTime || app.preferredTime, app.appointmentDate);
      const appDuration = parseInt(app.duration) || 30;
      const appEnd = new Date(appStart);
      appEnd.setMinutes(appEnd.getMinutes() + appDuration);

      appointmentMap[dateKey].push({
        start: appStart.getTime(),
        end: appEnd.getTime()
      });
    });

    for (let i = 0; i < 14; i++) {
      const currentDate = new Date(today);
      currentDate.setDate(today.getDate() + i);
      const dayName = days[currentDate.getDay()];
      const dateStr = currentDate.toISOString().split('T')[0];

      const daySlots = {
        date: dateStr,
        day: dayName,
        isAvailable: false,
        slots: []
      };

      const usedTimesForDay = new Set(); // Ensure absolute uniqueness across all clinics

      allTimings.forEach(config => {
        const dayTiming = config.timings[dayName] || config.timings[dayName.charAt(0).toUpperCase() + dayName.slice(1)];
        if (dayTiming && (dayTiming.isAvailable === true || dayTiming.isAvailable === 'true')) {
          const startParts = (dayTiming.start || "09:00").split(':');
          const endParts = (dayTiming.end || "17:00").split(':');
          const visitDuration = config.visitDuration || 30;
          const totalSlotsToGenerate = parseInt(dayTiming.slotLimit) || 1;
          const slotCapacity = 1; // Each session is for 1 patient

          let cursor = new Date(currentDate);
          cursor.setHours(parseInt(startParts[0]) || 0, parseInt(startParts[1]) || 0, 0, 0);

          let slotsGeneratedCount = 0;
          while (slotsGeneratedCount < totalSlotsToGenerate) {
            const time24 = cursor.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
            const displayTime = cursor.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

            const slotStart = new Date(cursor);
            const slotEnd = new Date(cursor);
            slotEnd.setMinutes(slotEnd.getMinutes() + visitDuration);

            const slotStartNum = slotStart.getTime();
            const slotEndNum = slotEnd.getTime();

            // PERFORMANCE OPTIMIZATION: Use the pre-indexed map for O(1) conflict lookups
            const appointmentsForThisDate = appointmentMap[dateStr] || [];
            const intersectingAppointments = appointmentsForThisDate.filter(app => {
              return (slotStartNum < app.end && slotEndNum > app.start);
            });

            const isBooked = intersectingAppointments.length >= slotCapacity;

            const now = new Date();
            const isPast = currentDate.toDateString() === now.toDateString() && cursor < now;

            if (!isPast && !usedTimesForDay.has(time24)) {
              daySlots.isAvailable = true;
              daySlots.slots.push({
                time: time24,
                displayTime: displayTime,
                clinicName: config.clinicName,
                city: config.city,
                isBooked: isBooked,
                bookedCount: intersectingAppointments.length,
                maxLimit: slotCapacity,
                duration: visitDuration
              });
              usedTimesForDay.add(time24);
            }

            cursor.setMinutes(cursor.getMinutes() + visitDuration);
            slotsGeneratedCount++;
            if (slotsGeneratedCount > 500) break;
          }
        }
      });

      // Sort and calculate final meta
      daySlots.slots.sort((a, b) => a.time.localeCompare(b.time));
      daySlots.availableSlotsCount = daySlots.slots.filter(s => !s.isBooked).length;
      daySlots.totalSlotsCount = daySlots.slots.length;

      slotsData.push(daySlots);
    }

    // 🚀 Store generated slots in high-speed map
    docSlotsCache.set(cacheKey, { timestamp: Date.now(), data: slotsData });

    res.status(200).json({ success: true, data: slotsData, source: 'database' });
  } catch (error) {
    console.error('Get doctor slots error:', error);
    res.status(500).json({ success: false, message: 'Schedule sync failed' });
  }
};

// Get Doctor Reviews (Public/Patient)
export const getDoctorReviews = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const cleanId = doctorId ? doctorId.trim() : null;

    if (!cleanId || !mongoose.Types.ObjectId.isValid(cleanId)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }

    // 1. Primary search by Object ID
    let reviews = await Review.find({ doctorId: cleanId })
      .populate('patientId', 'name profileImage profilePicture')
      .sort({ createdAt: -1 })
      .lean();

    // 2. Fallback: If empty, find by doctor's manual name
    if (reviews.length === 0) {
      const doctor = await Doctor.findById(cleanId).lean();
      if (doctor) {
        reviews = await Review.find({ manualDoctorName: doctor.name }).lean();
      }
    }

    // Map reviews to ensure frontend compatibility
    const processedReviews = reviews.map(r => ({
      ...r,
      _id: r._id.toString(),
      patientName: r.patientId?.name || r.manualPatientName || 'Verified Patient',
      patientImage: r.patientId?.profileImage || r.patientId?.profilePicture || r.manualPatientImage || null
    }));

    res.status(200).json({
      success: true,
      data: processedReviews
    });
  } catch (error) {
    console.error('Final Review Sync Error:', error);
    res.status(200).json({ success: true, data: [] });
  }
};

// Middleware to check if patient is authenticated
export const requirePatientAuth = async (req, res, next) => {
  try {
    if (!req.user || req.userRole !== 'patient') {
      return res.status(401).json({
        success: false,
        message: 'Patient authentication required'
      });
    }

    // Verify patient still exists (in case they were deleted)
    const patient = await Patient.findById(req.user._id);

    if (!patient || patient.role !== 'patient') {
      // Patient account has been deleted
      return res.status(401).json({
        success: false,
        message: 'Your account has been removed from the system. Please contact support.'
      });
    }

    next();
  } catch (error) {
    console.error('Patient auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }

};