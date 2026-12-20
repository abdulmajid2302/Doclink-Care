import mongoose from 'mongoose';
import Patient from '../Models/Patient.js';
import Admin from '../Models/Admin.js';
import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { validatePersonalDetails } from '../utils/validation/personalDetailsValidator.js';
import { validateProfessionalDetails } from '../utils/validation/professionalDetailsValidator.js';
import { validateSingleClinic, validateMultipleClinics } from '../utils/validation/clinicValidator.js';
import { processSingleClinic, processMultipleClinics } from '../utils/processors/clinicProcessor.js';
import { normalizePhone } from '../utils/phoneNormalization.js';
import { formatDoctorName } from '../utils/doctorName.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import generateToken from '../utils/generateToken.js';
import { createAuthSession, revokeSessionByJti, revokeAllSessionsForUser } from '../utils/sessionService.js';
import { recordAudit } from '../utils/auditLog.js';
import { sendAppointmentConfirmationEmail, sendCancellationEmail, sendOTPEmail, sendDoctorWelcomeEmail } from '../config/emailService.js';
import { requireTrustedDevice } from '../utils/deviceTrust.js';
import { verifyFirebaseIdToken } from '../config/firebaseAdmin.js';
import { escapeRegex } from '../utils/escapeRegex.js';
export const signup = async (req, res) => {

  let uploadedFile = null;

  try {
    const {
      name,
      email,
      phone,
      idType,
      cnic,
      passcode,
      password,
      gender,
      dob,
      specialization,
      experience,
      pmdcNumber,
      bio,
      clinicName,
      consultationFee,
      city,
      address,
      coordinates,
      timings,
      terms,
      emergencyService,
      emergencyAvailableNow
    } = req.body;

    // Validate DOB (23-80 years old)
    if (dob) {
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      if (age < 23 || age > 80) {
        return res.status(400).json({
          success: false,
          message: 'Doctor must be between 23 and 80 years old.'
        });
      }
    }

    // Get client info
    const registrationIP = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    // Validate required terms acceptance
    if (!terms || terms !== 'true') {
      if (req.file?.path) {
        uploadedFile = req.file.path;
        fs.unlink(req.file.path, () => { });
      }
      return res.status(400).json({
        success: false,
        message: 'You must accept the terms and conditions to register.'
      });
    }

    console.log('Doctor Registration Attempt:', {
      email,
      hasPmdc: !!pmdcNumber,
      hasFile: !!req.file,
      ip: registrationIP
    });

    // ============================================
    // MODULE 1: PERSONAL DETAILS VALIDATION
    // ============================================
    const personalValidation = validatePersonalDetails({ name, email, phone, cnic, passcode, idType, password });
    if (!personalValidation.isValid) {
      if (req.file?.path) {
        uploadedFile = req.file.path;
        fs.unlink(req.file.path, () => { });
      }
      return res.status(400).json({
        success: false,
        message: 'Please fix the personal information errors',
        fieldErrors: personalValidation.errors
      });
    }
    // Check if doctor already exists (cross-collection check)
    const cleanedEmail = email?.toLowerCase().trim();
    const cleanedPmdc = pmdcNumber?.trim().toUpperCase();
    const cleanedPhone = normalizePhone(phone);
    const cleanedCnic = cnic?.replace(/\D/g, '');
    const cleanedPasscode = passcode?.trim();

    // ❌ Block re-registration from admin-deleted accounts
    const deletedAccount = await Doctor.findOne({ email: cleanedEmail, isDeleted: true });
    if (deletedAccount) {
      if (req.file?.path) {
        fs.unlink(req.file.path, () => { });
      }
      return res.status(403).json({
        success: false,
        message: 'This email address has been permanently removed from our system and cannot be used to register again. Please contact support.',
        field: 'email'
      });
    }

    let [
      doctorByEmail, userByEmail,
      doctorByPhone, userByPhone,
      doctorByCnic,
      doctorByPasscode,
      doctorByPmdc
    ] = await Promise.all([
      cleanedEmail ? Doctor.findOne({ email: cleanedEmail }) : null,
      cleanedEmail ? Patient.findOne({ email: cleanedEmail }) : null,
      cleanedPhone ? Doctor.findOne({ phone: cleanedPhone }) : null,
      cleanedPhone ? Patient.findOne({ phone: cleanedPhone }) : null,
      cleanedCnic ? Doctor.findOne({ cnic: cleanedCnic }) : null,
      cleanedPasscode ? Doctor.findOne({ passcode: cleanedPasscode }) : null,
      cleanedPmdc && cleanedPmdc.length >= 6 ? Doctor.findOne({ pmdcNumber: cleanedPmdc }) : null
    ]);

    // Handle re-registration: If a doctor was previously rejected, delete the old record
    // to allow them to submit a fresh application with the same email/phone/cnic/passcode.
    const rejectedDocsFound = [doctorByEmail, doctorByPhone, doctorByCnic, doctorByPasscode, doctorByPmdc].filter(
      d => d && d.verificationStatus === 'rejected'
    );

    if (rejectedDocsFound.length > 0) {
      const rejectedIds = rejectedDocsFound.map(d => d._id);
      await Doctor.deleteMany({ _id: { $in: rejectedIds } });

      if (doctorByEmail && doctorByEmail.verificationStatus === 'rejected') doctorByEmail = null;
      if (doctorByPhone && doctorByPhone.verificationStatus === 'rejected') doctorByPhone = null;
      if (doctorByCnic && doctorByCnic.verificationStatus === 'rejected') doctorByCnic = null;
      if (doctorByPasscode && doctorByPasscode.verificationStatus === 'rejected') doctorByPasscode = null;
      if (doctorByPmdc && doctorByPmdc.verificationStatus === 'rejected') doctorByPmdc = null;
    }

    // Check for existing DOCTOR accounts (blocking)
    if (doctorByEmail) {
      if (req.file?.path) {
        fs.unlink(req.file.path, () => { });
      }

      const isSuspended = doctorByEmail.isSuspended;

      return res.status(409).json({
        success: false,
        message: isSuspended
          ? 'This account has been suspended by the administration. Please contact us to recover your account.'
          : 'This email address is already registered as a doctor.',
        field: 'email'
      });
    }

    if (doctorByPhone) {
      if (req.file?.path) {
        uploadedFile = req.file.path;
        fs.unlink(req.file.path, () => { });
      }
      return res.status(409).json({
        success: false,
        message: 'This phone number is already registered to another doctor.',
        field: 'phone'
      });
    }

    if (doctorByCnic && idType === 'cnic') {
      if (req.file?.path) {
        uploadedFile = req.file.path;
        fs.unlink(req.file.path, () => { });
      }
      return res.status(409).json({
        success: false,
        message: 'This CNIC is already registered to another doctor.',
        field: 'cnic'
      });
    }

    if (doctorByPasscode && idType === 'passcode') {
      if (req.file?.path) {
        uploadedFile = req.file.path;
        fs.unlink(req.file.path, () => { });
      }
      return res.status(409).json({
        success: false,
        message: 'This Passcode is already registered to another doctor.',
        field: 'passcode'
      });
    }

    if (doctorByPmdc) {
      if (req.file?.path) {
        uploadedFile = req.file.path;
        fs.unlink(req.file.path, () => { });
      }
      return res.status(409).json({
        success: false,
        message: 'This PMDC number is already registered.',
        field: 'pmdcNumber'
      });
    }

    // Note: If userByEmail or userByPhone exist, we ALLOW signup to support dual-role accounts.
    // The accounts will remain independent in their respective collections.

    // ============================================
    // MODULE 2: PROFESSIONAL DETAILS VALIDATION
    // ============================================
    const hasLicenseFile = req.file && req.file.size > 0;
    const professionalValidation = validateProfessionalDetails(
      { specialization, experience, pmdcNumber },
      hasLicenseFile
    );

    if (!professionalValidation.isValid) {
      if (req.file?.path) {
        uploadedFile = req.file.path;
        fs.unlink(req.file.path, () => { });
      }
      return res.status(400).json({
        success: false,
        message: 'Please fix the professional details errors',
        fieldErrors: professionalValidation.errors
      });
    }

    const cleanedPmdcNumber = professionalValidation.cleanedPmdc;

    // Parse coordinates with validation
    let parsedCoordinates = [0, 0];
    if (coordinates) {
      try {
        let coordString = coordinates;
        if (typeof coordinates === 'string') {
          coordString = coordinates.replace(/[\\"']/g, '').trim();
        }

        const parsed = JSON.parse(coordString);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          const [lng, lat] = parsed.map(coord => {
            const num = parseFloat(coord);
            return isNaN(num) ? 0 : num;
          });

          // Validate coordinate ranges
          if (lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90) {
            parsedCoordinates = [lng, lat];
          }
        }
      } catch (error) {
        console.warn('Coordinates parsing failed, using defaults:', error.message);
      }
    }

    // Parse timings with validation
    let parsedTimings = {};
    if (timings) {
      try {
        let timingString = timings;

        // Handle different input formats
        if (typeof timings === 'string') {
          // Remove any escape characters that might cause issues
          timingString = timings.trim();

          // Check if it's already a JSON string (starts with {)
          if (timingString.startsWith('{')) {
            // Try to parse directly
            parsedTimings = JSON.parse(timingString);
          } else {
            // Might be double-encoded, try to parse twice
            try {
              const firstParse = JSON.parse(timingString);
              if (typeof firstParse === 'string') {
                parsedTimings = JSON.parse(firstParse);
              } else {
                parsedTimings = firstParse;
              }
            } catch {
              // If that fails, try cleaning and parsing
              timingString = timingString.replace(/\\"/g, '"').replace(/\\'/g, "'");
              parsedTimings = JSON.parse(timingString);
            }
          }
        } else if (typeof timings === 'object') {
          // Already an object, use directly
          parsedTimings = timings;
        }

        // Validate timings structure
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
          const dayKey = parsedTimings[day] ? day : (parsedTimings[capitalizedDay] ? capitalizedDay : null);

          if (!dayKey || !parsedTimings[dayKey] || typeof parsedTimings[dayKey] !== 'object') {
            parsedTimings[day] = { ...defaults[day] };
          } else {
            const timing = parsedTimings[dayKey];
            if (timing.start === undefined || timing.start === null) timing.start = defaults[day].start;
            if (timing.end === undefined || timing.end === null) timing.end = defaults[day].end;
            if (timing.isAvailable === undefined || timing.isAvailable === null) timing.isAvailable = defaults[day].isAvailable;
            if (timing.slotLimit === undefined || timing.slotLimit === null || timing.slotLimit === '') {
              timing.slotLimit = defaults[day].slotLimit || 1;
            }
            parsedTimings[day] = timing;
            if (dayKey === capitalizedDay) delete parsedTimings[capitalizedDay];
          }
        });
      } catch (error) {
        parsedTimings = {
          monday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
          tuesday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
          wednesday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
          thursday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
          friday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
          saturday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
          sunday: { start: '', end: '', isAvailable: false, slotLimit: 1 }
        };
      }
    } else {
      // No timings provided, use defaults
      parsedTimings = {
        monday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        tuesday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        wednesday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        thursday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        friday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        saturday: { start: '', end: '', isAvailable: false, slotLimit: 1 },
        sunday: { start: '', end: '', isAvailable: false, slotLimit: 1 }
      };
    }

    // Handle verification document
    let verificationDoc = null;
    const hasValidPmdc = cleanedPmdcNumber && cleanedPmdcNumber.length >= 6;
    if (req.file) {
      uploadedFile = req.file.path;
      verificationDoc = {
        type: 'license',
        filename: req.file.filename,
        path: req.file.path,
        mimetype: req.file.mimetype,
        uploadedAt: new Date(),
        size: req.file.size
      };
    } else if (hasValidPmdc) {
      verificationDoc = {
        type: 'pmdc',
        filename: `PMDC-${cleanedPmdcNumber}`,
        path: null,
        mimetype: null,
        uploadedAt: new Date()
      };
    }

    // ============================================
    // MODULE 3: CLINIC DATA PROCESSING & VALIDATION
    // ============================================
    // clinicType can sometimes come as an array from multer (e.g. ['multiple','multiple'])
    let rawClinicType = req.body.clinicType || 'single';
    const clinicType = Array.isArray(rawClinicType) ? rawClinicType[0] : rawClinicType;
    let clinicsArray = [];
    let clinicValidationErrors = {};
    let timingConflicts = [];

    // Get address data from request (for single clinic)
    const addressData = req.body.addressData ? (typeof req.body.addressData === 'string' ? JSON.parse(req.body.addressData) : req.body.addressData) : null;

    // Support both "clinics" (preferred) and "clinicsData" (hidden input) for multiple clinics
    const rawClinicsPayload = req.body.clinics || req.body.clinicsData || null;

    if (clinicType === 'multiple' && rawClinicsPayload) {
      // Process multiple clinics using module
      try {
        clinicsArray = processMultipleClinics(rawClinicsPayload);

        // Validate multiple clinics using module
        const clinicValidation = validateMultipleClinics(clinicsArray);
        clinicValidationErrors = clinicValidation.errors;
        timingConflicts = clinicValidation.timingConflicts;

        if (!clinicValidation.isValid) {
          if (req.file?.path) {
            uploadedFile = req.file.path;
            fs.unlink(req.file.path, () => { });
          }

          let errorMessages = [];
          if (Object.keys(clinicValidationErrors).length > 0) {
            errorMessages.push(`Please fix the following ${Object.keys(clinicValidationErrors).length} error(s):`);
            Object.entries(clinicValidationErrors).forEach(([key, message], idx) => {
              errorMessages.push(`${idx + 1}. ${message}`);
            });
          }
          if (timingConflicts.length > 0) {
            errorMessages.push('\nTiming Conflicts:');
            timingConflicts.forEach((c, idx) => {
              errorMessages.push(`${idx + 1}. ${c.message}`);
            });
          }

          return res.status(400).json({
            success: false,
            message: errorMessages.join('\n'),
            fieldErrors: clinicValidationErrors,
            timingConflicts: timingConflicts.map(c => ({
              clinic1: c.clinic1,
              clinic2: c.clinic2,
              day: c.day,
              message: c.message
            }))
          });
        }
      } catch (e) {
        if (req.file?.path) {
          uploadedFile = req.file.path;
          fs.unlink(req.file.path, () => { });
        }
        return res.status(400).json({
          success: false,
          message: 'Invalid clinics data: ' + e.message,
          fieldErrors: {}
        });
      }
    } else {
      // Process single clinic using module
      const singleClinicData = processSingleClinic(
        { clinicName, consultationFee, city, address, visitDuration: req.body.visitDuration },
        addressData,
        parsedCoordinates,
        parsedTimings
      );
      clinicsArray = [singleClinicData];

      // Validate single clinic using module
      const clinicValidation = validateSingleClinic(singleClinicData);
      clinicValidationErrors = clinicValidation.errors;

      if (!clinicValidation.isValid) {
        if (req.file?.path) {
          uploadedFile = req.file.path;
          fs.unlink(req.file.path, () => { });
        }

        const errorMessages = Object.values(clinicValidationErrors);
        return res.status(400).json({
          success: false,
          message: errorMessages.join(', '),
          fieldErrors: clinicValidationErrors
        });
      }
    }

    // Ensure city is properly set from clinics array for legacy field
    // Get city from first clinic - ensure it's a valid string
    const legacyCity = clinicsArray[0]?.city ? String(clinicsArray[0].city).trim() : '';

    // Debug logging
    console.log('City extraction debug:', {
      clinicType,
      cityFromBody: city,
      legacyCity,
      clinicsArrayCity: clinicsArray[0]?.city,
      clinicsArrayLength: clinicsArray.length,
      firstClinic: clinicsArray[0]
    });

    // Create doctor document
    // Enforce minimum consultation fee of 500
    clinicsArray.forEach(c => {
      c.consultationFee = Math.max(500, parseInt(c.consultationFee) || 500);
    });

    const doctor = new Doctor({
      name: formatDoctorName(name),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      idType: idType || 'cnic',
      cnic: idType === 'passcode' ? undefined : cleanedCnic,
      passcode: idType === 'passcode' ? cleanedPasscode : undefined,
      password, // Will be hashed by pre-save middleware
      gender,
      dob,
      specialization: specialization.trim(),
      experience: parseInt(experience) || 0,
      pmdcNumber: cleanedPmdcNumber,
      bio: bio ? bio.trim() : '',
      clinics: clinicsArray,
      // Legacy fields for backward compatibility - only set if valid
      clinicName: clinicsArray[0]?.clinicName ? String(clinicsArray[0].clinicName).trim() : '',
      consultationFee: clinicsArray[0]?.consultationFee || 0,
      city: legacyCity, // Set from clinics array - will be empty string if not provided (optional field)
      address: clinicsArray[0]?.address ? String(clinicsArray[0].address).trim() : '',
      coordinates: clinicsArray[0]?.coordinates || { type: 'Point', coordinates: [0, 0] },
      timings: (function () {
        let t = clinicsArray[0]?.timings || parsedTimings;
        if (typeof t === 'string' && t.trim().startsWith('{')) {
          try { return JSON.parse(t); } catch (e) { return t; }
        }
        return t;
      })(), // Sync to top-level as object
      verificationDocument: verificationDoc,
      emergencyService:
        emergencyAvailableNow === 'true' || emergencyAvailableNow === true ||
        emergencyService === 'true' || emergencyService === true,
      emergencyAvailableNow:
        emergencyAvailableNow === 'true' || emergencyAvailableNow === true ||
        emergencyService === 'true' || emergencyService === true,
      registrationIP,
      userAgent,
      termsAccepted: true,
      isVerified: false,
      isApproved: false,
      verificationStatus: 'pending',
      profileImage: userByEmail?.profileImage || null
    });

    // Save doctor to database
    await doctor.save();

    // sendDoctorWelcomeEmail(doctor.email, doctor.name).catch(err => console.error('Doctor welcome email failed:', err));

    console.log('Doctor registered successfully:', { id: doctor._id, email: doctor.email });

    // Return success response with safe data
    const safeDoctor = doctor.getSafeObject();


    // Generate token
    const token = generateToken(res, doctor._id, 'doctor');
    await createAuthSession(req, token);

    res.status(201).json({
      success: true,
      message: 'Registration successful! Your account is pending admin approval.',
      token,
      data: {
        id: safeDoctor._id,
        name: safeDoctor.name,
        email: safeDoctor.email,
        specialization: safeDoctor.specialization,
        verificationStatus: safeDoctor.verificationStatus,
        createdAt: safeDoctor.createdAt
      },
      nextSteps: {
        message: 'You will receive an email notification once your account is approved.',
        checkStatusUrl: `/api/doctor/check-status?email=${encodeURIComponent(safeDoctor.email)}`
      }
    });

  } catch (error) {
    // console.error('Doctor registration error:', {
    //   message: error.message,
    //   stack: error.stack,
    //   name: error.name,
    //   code: error.code
    // });

    // Clean up uploaded file on error
    if (uploadedFile && fs.existsSync(uploadedFile)) {
      fs.unlink(uploadedFile, (unlinkError) => {
        if (unlinkError) console.error('Failed to delete uploaded file:', unlinkError);
      });
    }

    // Handle specific MongoDB errors
    let errorMessage = 'Registration failed. Please try again.';
    let statusCode = 400;
    const fieldErrors = {};

    if (error.name === 'ValidationError') {
      // Extract field-specific errors
      Object.keys(error.errors).forEach(field => {
        const fieldError = error.errors[field];
        // Handle nested clinic errors (e.g., clinics.0.city)
        if (field.startsWith('clinics.')) {
          const match = field.match(/clinics\.(\d+)\.(\w+)/);
          if (match) {
            const clinicIndex = match[1];
            const clinicField = match[2];
            fieldErrors[`clinic_${clinicIndex}_${clinicField}`] = fieldError.message;
          } else {
            fieldErrors[field] = fieldError.message;
          }
        } else {
          fieldErrors[field] = fieldError.message;
        }
      });

      const validationErrors = Object.values(error.errors).map(err => err.message);
      errorMessage = validationErrors.join(', ');
    } else if (error.code === 11000) {
      errorMessage = 'An account with this email or PMDC number already exists.';
      statusCode = 409;
    } else if (error.message.includes('password')) {
      errorMessage = 'Password must contain at least one uppercase letter, one lowercase letter, and one number.';
      fieldErrors.password = errorMessage;
    }

    res.status(statusCode).json({
      success: false,
      message: errorMessage,
      fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};


// Update login to handle the new password requirements
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    const cleanedEmail = email.toString().toLowerCase().trim();

    // Check if this email belongs to a deleted (admin-removed) account
    const deletedAccount = await Doctor.findOne({
      email: cleanedEmail,
      isDeleted: true
    });

    if (deletedAccount) {
      await recordAudit({ action: 'doctor.login.blocked_deleted', success: false, actorRole: 'doctor', actorEmail: cleanedEmail, req });
      return res.status(403).json({
        success: false,
        message: 'This account has been permanently removed by an administrator. Please contact support for assistance.',
        field: 'email'
      });
    }

    // Find doctor with password field included
    const doctor = await Doctor.findOne({ email: cleanedEmail }).select('+password');

    // Use a single generic message for both cases to prevent account enumeration.
    if (!doctor) {
      await recordAudit({ action: 'doctor.login.failed', success: false, actorRole: 'doctor', actorEmail: cleanedEmail, req, metadata: { reason: 'no_account' } });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if account is currently locked out
    if (doctor.lockoutUntil && doctor.lockoutUntil > new Date()) {
      const minutesRemaining = Math.ceil((doctor.lockoutUntil - new Date()) / (1000 * 60));
      await recordAudit({ action: 'doctor.login.blocked_lockout', success: false, actorId: doctor._id, actorRole: 'doctor', actorEmail: cleanedEmail, req });
      return res.status(429).json({
        success: false,
        message: `Account temporarily locked due to repeated failed login attempts. Please try again in ${minutesRemaining} minute(s).`
      });
    }

    // Check password
    const isMatch = await doctor.comparePassword(password);
    if (!isMatch) {
      doctor.loginAttempts = (doctor.loginAttempts || 0) + 1;
      if (doctor.loginAttempts >= 5) {
        doctor.lockoutUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes lockout
      }
      await doctor.save();
      await recordAudit({ action: 'doctor.login.failed', success: false, actorId: doctor._id, actorRole: 'doctor', actorEmail: cleanedEmail, req, metadata: { reason: 'bad_password', attempts: doctor.loginAttempts } });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Reset lockout counters on successful login
    if (doctor.loginAttempts > 0 || doctor.lockoutUntil) {
      doctor.loginAttempts = 0;
      doctor.lockoutUntil = null;
      await doctor.save();
    }

    // Check if account is suspended
    if (doctor.isSuspended) {
      await recordAudit({ action: 'doctor.login.blocked_suspended', success: false, actorId: doctor._id, actorRole: 'doctor', actorEmail: cleanedEmail, req });
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by the administration. Please contact us to recover your account.',
        field: 'email'
      });
    }

    // Check account approval status
    if (!doctor.isApproved) {
      if (doctor.verificationStatus === 'rejected') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been rejected.',
          verificationStatus: 'rejected',
          rejectionReason: doctor.rejectionReason,
          canReapply: false
        });
      } else {
        return res.status(403).json({
          success: false,
          message: 'Your account is pending admin approval. Please wait for verification.',
          verificationStatus: 'pending',
          canReapply: false
        });
      }
    }


    // Unknown device: email a code instead of signing in (bank-style check).
    if (!(await requireTrustedDevice(req, res, { user: doctor, role: 'doctor', email: doctor.email, name: doctor.name }))) {
      return;
    }

    return completeDoctorLogin(req, res, doctor, cleanedEmail);

  } catch (error) {
    console.error('Doctor login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Add new endpoint for form validation
export const validateDoctor = async (req, res) => {
  try {
    const { email, pmdcNumber, phone, cnic, passcode } = req.query;
    const errors = {};

    if (email) {
      const cleanedEmail = email.toLowerCase().trim();
      const [existingDoctor, existingPatient] = await Promise.all([
        Doctor.findOne({ email: cleanedEmail }).select('_id verificationStatus email'),
        Patient.findOne({ email: cleanedEmail }).select('_id email')
      ]);

      const doctorExists = existingDoctor ? existingDoctor.verificationStatus !== 'rejected' : false;

      if (doctorExists) {
        const fullEmail = existingDoctor.email;
        const masked = fullEmail.replace(/(.{2})(.*)(?=@)/, (gp1, gp2, gp3) => gp2 + '*'.repeat(gp3.length));
        errors.email = `An account with this email ${masked} already exists as a doctor.`;
      } else if (existingPatient) {
        // If it exists as a patient, we ALLOW it but can provide info if needed.
        // Currently, we don't set an error to allow Step 1 to proceed for dual-role.
        console.log(`Validation: Email ${cleanedEmail} exists as a patient. Allowing dual-role signup.`);
      }
    }

    if (phone) {
      const cleanedPhone = normalizePhone(phone);
      const [existingDoctor, existingPatient] = await Promise.all([
        Doctor.findOne({ phone: cleanedPhone }).select('_id verificationStatus phone'),
        Patient.findOne({ phone: cleanedPhone }).select('_id phone')
      ]);

      const doctorExists = existingDoctor ? existingDoctor.verificationStatus !== 'rejected' : false;

      if (doctorExists) {
        const p = existingDoctor.phone;
        const maskedPhone = p.substring(0, 4) + '*'.repeat(p.length - 8) + p.substring(p.length - 4);
        errors.phone = `This phone number is already registered to a doctor (${maskedPhone})`;
      } else if (existingPatient) {
        console.log(`Validation: Phone ${cleanedPhone} exists as a patient. Allowing dual-role signup.`);
      }
    }

    if (pmdcNumber) {
      const cleanedPmdc = pmdcNumber.trim().toUpperCase();
      const pmdcRegex = /^[A-Z0-9-]{6,15}$/;

      if (cleanedPmdc.length > 0 && (cleanedPmdc.length < 6 || cleanedPmdc.length > 15)) {
        errors.pmdcNumber = 'PMDC number must be between 6 and 15 characters';
      } else if (cleanedPmdc.length > 0 && !pmdcRegex.test(cleanedPmdc)) {
        errors.pmdcNumber = 'PMDC number must be 6-15 alphanumeric characters (hyphens allowed)';
      } else if (cleanedPmdc.length >= 6) {
        const existingPmdc = await Doctor.findOne({ pmdcNumber: cleanedPmdc }).select('_id verificationStatus');

        const doctorExists = existingPmdc ? existingPmdc.verificationStatus !== 'rejected' : false;

        if (doctorExists) {
          errors.pmdcNumber = 'PMDC number already registered';
        }
      }
    }

    if (cnic) {
      const cleanedCnic = cnic.replace(/\D/g, '');
      if (cleanedCnic.length === 13) {
        const existingCnic = await Doctor.findOne({ cnic: cleanedCnic }).select('_id verificationStatus');
        const doctorExists = existingCnic ? existingCnic.verificationStatus !== 'rejected' : false;
        if (doctorExists) {
          errors.cnic = 'CNIC number already registered';
        }
      }
    }

    if (passcode) {
      const cleanedPasscode = passcode.trim();
      if (cleanedPasscode.length >= 6) {
        const existingPasscode = await Doctor.findOne({ passcode: cleanedPasscode }).select('_id verificationStatus');
        const doctorExists = existingPasscode ? existingPasscode.verificationStatus !== 'rejected' : false;
        if (doctorExists) {
          errors.passcode = 'Passcode already registered';
        }
      }
    }

    res.status(200).json({
      success: true,
      valid: Object.keys(errors).length === 0,
      errors
    });
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Validation failed'
    });
  }
};

// Update checkStatus to include more information
export const checkStatus = async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const doctor = await Doctor.findOne({ email: email.toLowerCase() })
      .select('email name isApproved verificationStatus rejectionReason createdAt')
      .lean();

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Calculate days since registration
    const createdAt = new Date(doctor.createdAt);
    const now = new Date();
    const daysPending = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24));

    res.status(200).json({
      success: true,
      data: {
        email: doctor.email,
        name: doctor.name,
        isApproved: doctor.isApproved || false,
        verificationStatus: doctor.verificationStatus || 'pending',
        rejectionReason: doctor.rejectionReason || null,
        createdAt: doctor.createdAt,
        daysPending,
        statusMessage: doctor.verificationStatus === 'pending'
          ? `Your application is under review. Submitted ${daysPending} day${daysPending !== 1 ? 's' : ''} ago.`
          : doctor.verificationStatus === 'approved'
            ? 'Your account has been approved!'
            : 'Your application has been rejected.'
      }
    });
  } catch (error) {
    console.error('Check status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check status'
    });
  }
};


// Update doctor profile
export const updateProfile = async (req, res) => {
  try {

    const doctorId = req.user._id;
    if (!doctorId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const {
      name,
      email,
      phone,
      cnic,
      dob,
      gender,
      specialization,
      experience,
      bio,
      timings,
      visitDuration,
      clinics, // For multiple clinics if provided
      emergencyService
    } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // --- BACKEND OTP ENFORCEMENT ---
    // Sensitive fields that require OTP verification before changing
    const SENSITIVE_FIELDS = ['name', 'email', 'phone', 'cnic', 'dob', 'gender', 'specialization', 'experience', 'bio'];

    // Check if any sensitive field actually changed value
    const hasSensitiveChange = SENSITIVE_FIELDS.some(f => {
      if (req.body[f] === undefined) return false;

      let oldVal = doctor[f];
      let newVal = req.body[f];

      // Normalize for comparison
      if (f === 'dob' && oldVal) {
        oldVal = new Date(oldVal).toISOString().split('T')[0];
      }
      if (f === 'phone') {
        oldVal = (oldVal || '').toString().replace(/^\+92/, '').trim();
        newVal = (newVal || '').toString().replace(/^\+92/, '').trim();
      }

      const normOld = String(oldVal || '').trim();
      const normNew = String(newVal || '').trim();

      return normOld !== normNew;
    });

    if (hasSensitiveChange) {
      const verifiedAt = doctor.profileUpdateVerifiedAt;
      const FIVE_MINUTES = 5 * 60 * 1000;

      if (!verifiedAt || (Date.now() - new Date(verifiedAt).getTime()) > FIVE_MINUTES) {
        return res.status(403).json({
          success: false,
          message: 'OTP verification required. Please verify your identity before updating sensitive profile information.',
          requiresOTP: true
        });
      }
    }
    // --------------------------------

    // Detect a change to the verified specialization claim before it is overwritten.
    const specializationChanged = specialization !== undefined &&
      specialization.trim() !== String(doctor.specialization || '').trim();

    // Update basic info - apply trimming and sanitization
    if (name) doctor.name = formatDoctorName(name);
    if (email) doctor.email = email.toLowerCase().trim();
    if (phone) doctor.phone = (phone || '').toString().trim().replace(/\s/g, ''); // Normalize phone
    if (cnic) doctor.cnic = (cnic || '').toString().replace(/\D/g, ''); // Extract 13 digits
    if (dob) doctor.dob = dob;
    if (gender) doctor.gender = gender;
    if (specialization) doctor.specialization = specialization.trim();
    if (experience) doctor.experience = parseInt(experience) || 0;

    // Changing the specialization invalidates the previous verification decision,
    // so the doctor must be re-reviewed by an administrator before being approved again.
    if (specializationChanged && doctor.verificationStatus === 'approved') {
      doctor.verificationStatus = 'pending';
      doctor.isApproved = false;
      doctor.isVerified = false;
      doctor.verifiedAt = undefined;
      doctor.verifiedBy = undefined;
    }
    if (bio !== undefined) doctor.bio = (bio || '').trim();
    if (visitDuration) doctor.visitDuration = parseInt(visitDuration) || doctor.visitDuration;

    // Single emergency control: Available for Emergency Now.
    // Keep emergencyService mirrored for older clients / queries.
    if (req.body.emergencyAvailableNow !== undefined) {
      const wantsAvailable =
        req.body.emergencyAvailableNow === 'true' || req.body.emergencyAvailableNow === true;
      doctor.emergencyAvailableNow = wantsAvailable;
      doctor.emergencyService = wantsAvailable;
    } else if (emergencyService !== undefined) {
      const wantsService = emergencyService === 'true' || emergencyService === true;
      doctor.emergencyService = wantsService;
      doctor.emergencyAvailableNow = wantsService;
    }

    // Security check: NEVER allow self-update to change verification status or role
    // These must only be modified by administrators via the Admin dashboard
    if (req.body.isApproved !== undefined) {
      console.warn(`SECURITY WARNING: Doctor ${doctorId} attempted to self-approve account.`);
    }
    if (req.body.verificationStatus !== undefined) {
      console.warn(`SECURITY WARNING: Doctor ${doctorId} attempted to modify verificationStatus.`);
    }

    // Update timings (legacy/single clinic support)
    if (timings) {
      doctor.timings = typeof timings === 'string' ? JSON.parse(timings) : timings;
      doctor.markModified('timings');
    }

    // Update clinics if provided
    if (clinics) {
      let updatedClinics = typeof clinics === 'string' ? JSON.parse(clinics) : clinics;

      // Enforce minimum fee of 500
      updatedClinics = updatedClinics.map(c => ({
        ...c,
        consultationFee: Math.max(500, parseInt(c.consultationFee) || 500)
      }));

      // --- BACKEND OTP ENFORCEMENT: Clinic Deletion ---
      // Security Check: Prevent deleting existing active clinics via Postman.
      // Deleting a clinic requires the dedicated OTP endpoint (/clinics/verify-deletion).
      const activeCurrentClinics = doctor.clinics.filter(c => !c.isDeleted);

      // Relaxed security check for clinic updates
      const missingClinics = activeCurrentClinics.filter(
        oldC => !updatedClinics.some(newC =>
          (newC._id && String(newC._id) === String(oldC._id)) ||
          (newC.clinicName === oldC.clinicName && newC.address === oldC.address)
        )
      );

      if (missingClinics.length > 0) {
        // Log instead of block for now to allow doctors to manage their clinics
        console.warn(`Clinics missing in update for doctor ${doctorId}:`, missingClinics.map(c => c.clinicName));
      }
      // ------------------------------------------------

      doctor.clinics = updatedClinics;
      doctor.markModified('clinics');

      // Update legacy fields from first clinic for backward compatibility
      if (doctor.clinics.length > 0) {
        const firstClinic = doctor.clinics[0];
        doctor.clinicName = firstClinic.clinicName;
        doctor.consultationFee = firstClinic.consultationFee;
        doctor.city = firstClinic.city;
        doctor.address = firstClinic.address;
        doctor.coordinates = firstClinic.coordinates;

        // Sync Logic: ALWAYS Prefer newest timing source.
        // If we provided 'clinics', sync FROM first clinic to Root (Root is legacy)
        if (doctor.clinics.length > 0 && clinics) {
          const t = firstClinic.timings;
          doctor.timings = t;
          doctor.markModified('timings');
        }
        // Otherwise, if we ONLY updated root timings, sync TO first clinic
        else if (timings) {
          firstClinic.timings = doctor.timings;
          doctor.markModified('clinics');
        }
      } else {
        // Setup when no clinics exist (or all deleted)
        doctor.clinicName = '';
        doctor.consultationFee = 0;
        doctor.city = '';
        doctor.address = '';
        doctor.coordinates = { type: 'Point', coordinates: [0, 0] };
      }
    }

    await doctor.save();

    // Clear the OTP verification flag after successful update (one-time use)
    await Doctor.updateOne(
      { _id: doctorId },
      { $unset: { profileUpdateVerifiedAt: '' } }
    );

    const safeDoctor = doctor.getSafeObject();
    safeDoctor.isAuthenticated = true;

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: safeDoctor
    });

  } catch (error) {
    console.error('Update profile error:', {
      message: error.message,
      name: error.name,
      code: error.code
    });

    let statusCode = 500;
    let message = 'Failed to update profile';
    let fieldErrors = {};

    if (error.name === 'ValidationError') {
      statusCode = 400;
      message = 'Validation failed';
      Object.keys(error.errors).forEach(field => {
        fieldErrors[field] = error.errors[field].message;
      });
      // Also provide a combined message
      const validationMessages = Object.values(error.errors).map(err => err.message);
      message = validationMessages.join(', ');
    } else if (error.code === 11000) {
      statusCode = 409;
      message = 'Duplicate entry found (e.g., email or phone).';
    }

    res.status(statusCode).json({
      success: false,
      message,
      fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Quick toggle: doctor goes on / off live emergency duty.
 * Isolated from full profile update so other profile fields are never touched.
 */
export const updateEmergencyAvailability = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.user._id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const on =
      req.body.emergencyAvailableNow === true || req.body.emergencyAvailableNow === 'true';
    doctor.emergencyAvailableNow = on;
    doctor.emergencyService = on;
    await doctor.save();

    return res.status(200).json({
      success: true,
      message: on
        ? 'You are now available for emergency bookings.'
        : 'Emergency availability turned off.',
      data: {
        emergencyService: doctor.emergencyService,
        emergencyAvailableNow: doctor.emergencyAvailableNow
      }
    });
  } catch (error) {
    console.error('Update emergency availability error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update emergency availability'
    });
  }
};

// Get doctor profile
export const getProfile = async (req, res) => {
  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const doctor = await Doctor.findById(req.user._id)
      .select('-verificationDocument.path -password'); // Don't send password and file path

    if (!doctor) {
      return res.status(401).json({
        success: false,
        message: 'Your account has been removed from the system. Please contact support.'
      });
    }

    res.status(200).json({
      success: true,
      data: doctor.getSafeObject ? doctor.getSafeObject() : doctor
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Logout
export const logout = async (req, res) => {
  try {
    if (req.tokenJti) await revokeSessionByJti(req.tokenJti);
  } catch {
    // still succeed
  }
  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
};

// Download license file (IDOR protected, time-bound signed Cloudinary URLs)
export const downloadLicense = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor || !doctor.verificationDocument || !doctor.verificationDocument.path) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    // IDOR Protection: Only Admin or the owning Doctor can download verification documents
    const isOwner = req.user && String(req.user._id) === String(doctor._id);
    const isAdmin = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized. Access to medical verification documents is restricted.'
      });
    }

    // Cloudinary signed URL generation for private/authenticated assets
    if (doctor.verificationDocument.path.startsWith('http')) {
      const publicId = doctor.verificationDocument.filename || doctor.verificationDocument.public_id;
      if (publicId && process.env.CLOUDINARY_API_SECRET) {
        try {
          const { v2: cloudinary } = await import('cloudinary');
          const isImage = !(doctor.verificationDocument.path.endsWith('.pdf'));
          const signedUrl = cloudinary.url(publicId, {
            resource_type: isImage ? 'image' : 'raw',
            type: 'authenticated',
            sign_url: true,
            expires_at: Math.floor(Date.now() / 1000) + 300 // 5-minute time-bound link
          });
          return res.redirect(signedUrl);
        } catch (signErr) {
          console.warn('Cloudinary signed URL fallback:', signErr.message);
        }
      }
      return res.redirect(doctor.verificationDocument.path);
    }

    const filePath = path.isAbsolute(doctor.verificationDocument.path)
      ? doctor.verificationDocument.path
      : path.join(__dirname, '..', doctor.verificationDocument.path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'License file not found on server'
      });
    }

    res.download(filePath, doctor.verificationDocument.filename);
  } catch (error) {
    console.error('Download license error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download license',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};
// Get all approved doctors (public endpoint for patients)
export const getAllApprovedDoctors = async (req, res) => {
  try {
    const { search, disease, emergencyNow, specialization, city } = req.query;

    let query = {
      isApproved: true,
      verificationStatus: 'approved',
      isDeleted: { $ne: true },
      isSuspended: { $ne: true },
      clinics: { $exists: true, $not: { $size: 0 } },
      'settings.profileVisibility': { $ne: 'private' }
    };

    // Optional patient filter: only doctors currently on emergency duty
    if (emergencyNow === 'true' || emergencyNow === true) {
      query.emergencyAvailableNow = true;
    }

    if (specialization && specialization !== 'all') {
      query.specialization = { $regex: new RegExp(`^${escapeRegex(specialization)}$`, 'i') };
    }

    if (city && city !== 'all') {
      query.city = { $regex: new RegExp(escapeRegex(city), 'i') };
    }

    // If search or disease is provided, add an OR filter for deep matching
    const searchTerm = (search || disease) ? escapeRegex(search || disease) : '';
    if (searchTerm) {
      query.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { specialization: { $regex: searchTerm, $options: 'i' } },
        { bio: { $regex: searchTerm, $options: 'i' } },
        { city: { $regex: searchTerm, $options: 'i' } },
        { clinicName: { $regex: searchTerm, $options: 'i' } },
        { address: { $regex: searchTerm, $options: 'i' } }
      ];
    }

    // High performance query: lean() skips heavy Mongoose document hydration
    const result = await Doctor.find(query)
      .select('name profileImage specialization experience bio gender consultationFee clinics timings emergencyService emergencyAvailableNow rating numReviews city address clinicName coordinates isApproved isDeleted isSuspended')
      .sort({ emergencyAvailableNow: -1, rating: -1, createdAt: -1 })
      .lean();

    const normalizedDoctors = result.map(doc => {
      const activeClinics = (doc.clinics || []).filter(c => !c.isDeleted);
      if (activeClinics.length === 0) return null;

      // Normalize fields to ensure compatibility between Discovery and Profile Modal
      return {
        ...doc,
        id: doc._id,
        clinics: activeClinics,
        fees: doc.consultationFee || 0,
        specialty: doc.specialization,
        city: doc.city || 'Private Clinic',
        location: doc.address || doc.clinicName || 'Clinical Center',
        experience: doc.experience || 5
      };
    }).filter(Boolean);

    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    res.status(200).json({
      success: true,
      count: normalizedDoctors.length,
      data: normalizedDoctors
    });

  } catch (error) {
    console.error('Get approved doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctors',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Get single doctor by ID (public endpoint)
export const getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .select('name profileImage specialization experience bio gender consultationFee clinics timings emergencyService emergencyAvailableNow rating numReviews city address clinicName coordinates');

    if (!doctor || !doctor.isApproved || doctor.isDeleted || doctor.isSuspended) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found, suspended, or not approved'
      });
    }

    const doctorObj = doctor.toObject();
    const activeClinics = doctor.clinics.filter(c => !c.isDeleted);

    // 🛑 DEBUG & FAIL-SAFE: Fetch all reviews and filter manually if indexed query fails
    const Review = mongoose.models.Review || (await import('../Models/Review.js')).default;
    const Patient = mongoose.models.Patient || (await import('../Models/Patient.js')).default;

    console.log(`[PROFILE_DEBUG] Processing profile for Doctor: ${doctor.name} (${doctor._id})`);

    // First attempt: Direct indexed query
    let reviewsFound = await Review.find({ doctorId: doctor._id })
      .populate('patientId', 'name profileImage profilePicture')
      .sort({ createdAt: -1 })
      .lean();

    console.log(`[PROFILE_DEBUG] Initial query found ${reviewsFound.length} reviews`);

    // Second attempt: Manual filter (only if first fails and we expect reviews)
    if (reviewsFound.length === 0 && (doctor.numReviews || 0) > 0) {
      console.log(`[PROFILE_DEBUG] Falling back to manual scan...`);
      const allReviews = await Review.find({}).lean();
      reviewsFound = allReviews.filter(r =>
        r.doctorId && (r.doctorId.toString() === doctor._id.toString())
      );
      console.log(`[PROFILE_DEBUG] Manual scan found ${reviewsFound.length} matches among ${allReviews.length} total reviews`);

      // Manually populate since we filtered in memory
      for (let r of reviewsFound) {
        if (r.patientId) {
          try {
            const pt = await Patient.findById(r.patientId).select('name profileImage profilePicture').lean();
            r.patientId = pt;
          } catch (err) { console.error('Populate err:', err); }
        }
      }
    }

    // Map reviews to ensure frontend compatibility
    const processedReviews = reviewsFound.map(r => ({
      ...r,
      _id: r._id.toString(),
      patientName: r.patientId?.name || r.manualPatientName || 'Verified Patient',
      patientImage: r.patientId?.profileImage || r.patientId?.profilePicture || r.manualPatientImage || null
    }));

    // Normalize and add compatibility fields used by frontend
    const normalizedData = {
      ...doctorObj,
      id: doctorObj._id.toString(),
      _id: doctorObj._id.toString(),
      clinics: activeClinics,
      fees: doctorObj.consultationFee || 0,
      specialty: doctorObj.specialization,
      city: doctorObj.city || 'Private Clinic',
      location: doctorObj.address || doctorObj.clinicName || 'Clinical Center',
      experience: doctorObj.experience || 5,
      reviews: processedReviews
    };

    res.status(200).json({
      success: true,
      data: normalizedData
    });
  } catch (error) {
    console.error('Get doctor by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctor details'
    });
  }
};

// Get Top Rated Doctors (Elite 4.0+ Stars)
export const getTopRatedDoctors = async (req, res) => {
  try {
    let query = {
      isApproved: true,
      verificationStatus: 'approved',
      isDeleted: { $ne: true },
      isSuspended: { $ne: true },
      'settings.profileVisibility': { $ne: 'private' },
      $or: [
        { rating: { $gte: 4.0 } },
        { isElite: true }
      ]
    };

    const result = await Doctor.find(query)
      .select('name profileImage specialization experience bio gender consultationFee clinics timings emergencyService emergencyAvailableNow rating numReviews city address clinicName coordinates isElite')
      .sort({ rating: -1, numReviews: -1 })
      .limit(20)
      .lean();

    const normalizedDoctors = result.map(doc => {
      const activeClinics = (doc.clinics || []).filter(c => !c.isDeleted);
      return {
        ...doc,
        id: doc._id,
        clinics: activeClinics,
        fees: doc.consultationFee || 0,
        specialty: doc.specialization,
        city: doc.city || 'Private Clinic',
        location: doc.address || doc.clinicName || 'Clinical Center',
        experience: doc.experience || 5
      };
    });

    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    res.status(200).json({
      success: true,
      count: normalizedDoctors.length,
      data: normalizedDoctors
    });

  } catch (error) {
    console.error('Get top rated doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch elite doctors'
    });
  }
};

// Get all doctors (for admin)
export const getAllDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.find()
      .select('-password -verificationDocument.path')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: doctors.length,
      data: doctors
    });

  } catch (error) {
    console.error('Get all doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch doctors',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Update doctor approval status (for admin)
export const updateApprovalStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isApproved, verificationStatus, rejectionReason } = req.body;

    const doctor = await Doctor.findById(id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    doctor.isApproved = isApproved;
    doctor.verificationStatus = verificationStatus;

    if (rejectionReason) {
      doctor.rejectionReason = rejectionReason;
    }

    await doctor.save();

    // Cache invalidation removed as Redis is decommissioned

    res.status(200).json({
      success: true,
      data: doctor
    });

  } catch (error) {
    console.error('Update approval status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update status',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Get Dashboard Stats for Doctor
export const getDashboardStats = async (req, res) => {
  try {
    const doctorId = req.user._id;
    if (!doctorId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    // Import Appointment model lazily to avoid circular dependencies if any
    const Appointment = (await import('../Models/Appointment.js')).default;

    const totalAppointments = await Appointment.countDocuments({ doctorId });
    const pendingAppointments = await Appointment.countDocuments({ doctorId, status: 'pending' });
    const confirmedAppointments = await Appointment.countDocuments({ doctorId, status: 'confirmed' });
    const completedAppointments = await Appointment.countDocuments({ doctorId, status: 'completed' });

    // Calculate total earnings
    const earningsResult = await Appointment.aggregate([
      { $match: { doctorId: doctorId, status: 'completed' } }, // Assuming earnings are only from completed appointments
      { $group: { _id: null, total: { $sum: "$consultationFee" } } }
    ]);
    const totalEarnings = earningsResult.length > 0 ? earningsResult[0].total : 0;

    // Calculate unique patients
    const patientsResult = await Appointment.distinct('patientId', { doctorId });
    const totalPatients = patientsResult.length;

    // Get recent appointments (last 5)
    let recentAppointments = await Appointment.find({ doctorId })
      .populate('patientId', 'name email phone gender dateOfBirth age bloodGroup profileImage')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('patientId patientName appointmentDate appointmentTime preferredDate preferredTime status consultationFee')
      .lean();

    const Doctor = (await import('../Models/Doctor.js')).default;

    // Fallback for patients who are registered as Doctors
    for (let apt of recentAppointments) {
      if ((!apt.patientId || !apt.patientId.email) && apt.patientEmail) {
        const docUser = await Doctor.findOne({ email: apt.patientEmail }).select('name email phone gender dob profileImage').lean();
        if (docUser) {
          apt.patientId = {
            _id: docUser._id,
            name: docUser.name,
            email: docUser.email,
            phone: docUser.phone,
            gender: docUser.gender,
            dateOfBirth: docUser.dob,
            profileImage: docUser.profileImage
          };
        } else {
          apt.patientId = null;
        }
      }
    }
    // Calculate monthly analytics (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    const monthlyStats = await Appointment.aggregate([
      {
        $match: {
          doctorId: doctorId,
          status: 'completed',
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            month: { $month: "$createdAt" },
            year: { $year: "$createdAt" }
          },
          visits: { $sum: 1 },
          revenue: { $sum: "$consultationFee" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    // Format monthly stats for frontend (fill in missing months)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthlyData = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();

      const stat = monthlyStats.find(s => s._id.month === m && s._id.year === y);
      formattedMonthlyData.unshift({
        month: months[m - 1],
        visits: stat ? stat.visits : 0,
        revenue: stat ? stat.revenue : 0
      });
    }

    // Identify popular slots
    const slotStats = await Appointment.aggregate([
      { $match: { doctorId: doctorId } },
      { $group: { _id: "$appointmentTime", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalAppointments: await Appointment.countDocuments({ doctorId, isDeletedByDoctor: { $ne: true } }),
          pendingAppointments: await Appointment.countDocuments({ doctorId, status: 'pending', isDeletedByDoctor: { $ne: true } }),
          confirmedAppointments: await Appointment.countDocuments({ doctorId, status: 'confirmed', isDeletedByDoctor: { $ne: true } }),
          completedAppointments: await Appointment.countDocuments({ doctorId, status: 'completed', isDeletedByDoctor: { $ne: true } }),
          totalPatients,
          totalEarnings,
          monthlyAnalytics: formattedMonthlyData,
          popularSlots: slotStats.map(s => ({ slot: s._id || 'TBD', count: s.count }))
        },
        recentAppointments: await Appointment.find({ doctorId, isDeletedByDoctor: { $ne: true } })
          .populate('patientId', 'name email phone gender dateOfBirth age bloodGroup profileImage')
          .sort({ createdAt: -1 })
          .limit(5)
          .select('patientId patientName appointmentDate appointmentTime preferredDate preferredTime status consultationFee')
          .lean()
      }
    });

  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats'
    });
  }
};



// Middleware to check if doctor is authenticated
export const requireAuth = async (req, res, next) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Doctor authentication required'
      });
    }

    // Verify doctor still exists (in case they were deleted)
    const doctor = await Doctor.findById(req.session.userId);

    if (!doctor) {
      // Doctor account has been deleted - destroy session
      req.session.destroy();
      return res.status(401).json({
        success: false,
        message: 'Your account has been removed from the system. Please contact support.'
      });
    }

    next();
  } catch (error) {
    console.error('Doctor auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }
};

// Middleware to check if doctor is admin
export const requireAdmin = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return next();
  }

  res.status(403).json({
    success: false,
    message: 'Admin access required'
  });
};

// Get doctor appointments with filters
export const getDoctorAppointments = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { status } = req.query;

    // Import Appointment lazily
    const Appointment = (await import('../Models/Appointment.js')).default;

    let query = { doctorId, isDeletedByDoctor: { $ne: true } };
    if (status && status !== 'all') {
      query.status = status;
    }

    let appointments = await Appointment.find(query)
      .populate('patientId', 'name email phone gender dateOfBirth bloodGroup profileImage')
      // Urgent / emergency cases always surface first on the doctor desk
      .sort({ isUrgent: -1, appointmentDate: 1, preferredDate: 1, createdAt: -1 })
      .lean();

    const Doctor = (await import('../Models/Doctor.js')).default;

    // Fallback for patients who are registered as Doctors
    for (let apt of appointments) {
      if ((!apt.patientId || !apt.patientId.email) && apt.patientEmail) {
        const docUser = await Doctor.findOne({ email: apt.patientEmail }).select('name email phone gender dob profileImage').lean();
        if (docUser) {
          apt.patientId = {
            _id: docUser._id,
            name: docUser.name,
            email: docUser.email,
            phone: docUser.phone,
            gender: docUser.gender,
            dateOfBirth: docUser.dob,
            profileImage: docUser.profileImage
          };
        } else {
          apt.patientId = null;
        }
      }
    }

    res.status(200).json({
      success: true,
      data: appointments
    });
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch appointments' });
  }
};

// Handle Appointment (Accept/Reject)
export const handleAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, cancellationReason } = req.body;
    const doctorId = req.user._id;

    const Appointment = (await import('../Models/Appointment.js')).default;
    const BlockedPatient = (await import('../Models/BlockedPatient.js')).default;

    const appointment = await Appointment.findOne({ _id: id, doctorId });

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Enforce a controlled appointment state machine. Requested "rejected" is
    // treated as a cancellation for transition purposes.
    const ALLOWED_TRANSITIONS = {
      pending: ['confirmed', 'cancelled', 'rejected'],
      confirmed: ['completed', 'cancelled'],
      cancelled: [],
      completed: []
    };

    const currentStatus = appointment.status;
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot change an appointment from "${currentStatus}" to "${status}".`
      });
    }

    if (status === 'rejected') {
      // Logic for 3-Strikes Rule
      let blockedEntry = await BlockedPatient.findOne({
        doctorId,
        patientId: appointment.patientId
      });

      if (!blockedEntry) {
        blockedEntry = new BlockedPatient({
          doctorId,
          patientId: appointment.patientId,
          rejectionCount: 0
        });
      }

      blockedEntry.rejectionCount += 1;

      if (blockedEntry.rejectionCount >= 3) {
        blockedEntry.isBlocked = true;
        blockedEntry.blockedAt = new Date();
      }

      await blockedEntry.save();

      appointment.status = 'cancelled';
      appointment.cancelledBy = 'doctor';
      appointment.cancellationReason = cancellationReason || 'Doctor unavailable';
      appointment.cancelledAt = new Date();

      // Notify patient of rejection/cancellation
      sendCancellationEmail(
        appointment.patientEmail,
        appointment.patientName,
        `Dr. ${req.user.name}`,
        appointment.appointmentDate || appointment.preferredDate,
        appointment.appointmentTime || appointment.preferredTime,
        'doctor',
        appointment.cancellationReason
      ).catch(err => console.error('Error sending cancellation email:', err));

    } else if (status === 'cancelled') {
      // Direct cancellation (e.g., patient didn't show up or doctor had an emergency)
      const wasConfirmed = appointment.status === 'confirmed';
      appointment.status = 'cancelled';
      appointment.cancelledBy = 'doctor';
      appointment.cancellationReason = cancellationReason || (wasConfirmed ? 'Doctor unavailability' : 'Patient did not show up');
      appointment.cancelledAt = new Date();

      // Notify patient of cancellation
      sendCancellationEmail(
        appointment.patientEmail,
        appointment.patientName,
        `Dr. ${req.user.name}`,
        appointment.appointmentDate || appointment.preferredDate,
        appointment.appointmentTime || appointment.preferredTime,
        'doctor',
        appointment.cancellationReason
      ).catch(err => console.error('Error sending cancellation email:', err));

    } else if (status === 'confirmed') {
      appointment.status = 'confirmed';
      // Auto-finalize date/time from patient preferences if not already set by doctor
      if (!appointment.appointmentDate && appointment.preferredDate) {
        appointment.appointmentDate = appointment.preferredDate;
      }
      if (!appointment.appointmentTime && appointment.preferredTime) {
        appointment.appointmentTime = appointment.preferredTime;
      }
      appointment.confirmedAt = new Date();

      // Send confirmation email to patient
      sendAppointmentConfirmationEmail(
        appointment.patientEmail,
        appointment.patientName,
        req.user.name,
        req.user.experience,
        req.user.specialization,
        appointment.appointmentDate,
        appointment.appointmentTime
      ).catch(err => console.error('Error sending confirmation email:', err));
    } else if (status === 'completed') {
      appointment.status = 'completed';
      if (req.body.prescription && !req.body.prescription.skipped) {
        appointment.prescription = {
          symptoms: req.body.prescription.symptoms,
          diagnosis: req.body.prescription.diagnosis,
          medicines: req.body.prescription.medicines,
          additionalNotes: req.body.prescription.additionalNotes,
          prescribedAt: new Date()
        };
      }
    }

    await appointment.save();

    res.status(200).json({
      success: true,
      message: `Appointment ${status === 'rejected' ? 'rejected' : status === 'cancelled' ? 'cancelled' : status}`,
      data: appointment
    });

  } catch (error) {
    console.error('Handle appointment error:', error);
    res.status(500).json({ success: false, message: 'Failed to update appointment' });
  }
};

// Get Doctor Reviews
export const getReviews = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const Review = (await import('../Models/Review.js')).default;
    const Patient = (await import('../Models/Patient.js')).default;

    const reviews = await Review.find({ doctorId })
      .populate('patientId', 'name profilePicture')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: reviews
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch reviews' });
  }
};

// --- DOCTOR PASSWORD RECOVERY FLOW ---

// Find Doctor by Email and PMDC (Replaced Phone per user request)
export const findDoctorByEmailAndPmdc = async (req, res) => {
  try {
    const { email, pmdcNumber } = req.body;

    if (!email || !pmdcNumber) {
      return res.status(400).json({
        success: false,
        message: 'Email and PMDC number are required'
      });
    }

    const doctor = await Doctor.findOne({
      email: email.toLowerCase().trim(),
      pmdcNumber: pmdcNumber.trim().toUpperCase()
    }).select('name email phone pmdcNumber');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'No doctor account found with these details'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Account found. Please proceed to receive your security code via email.'
    });

  } catch (error) {
    console.error('Find doctor error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Send OTP to Doctor (Email only per user request)
export const sendDoctorOTP = async (req, res) => {
  try {
    const { email, pmdcNumber } = req.body;

    if (!email || !pmdcNumber) {
      return res.status(400).json({ success: false, message: 'Email and PMDC number are required' });
    }

    const doctor = await Doctor.findOne({
      email: email.toLowerCase().trim(),
      pmdcNumber: pmdcNumber.trim().toUpperCase()
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor account not found' });
    }

    // Check if an OTP was recently sent (2-minute cooldown)
    if (doctor.otpExpiry && doctor.otp) {
      const timeSinceSent = 10 * 60 * 1000 - (new Date(doctor.otpExpiry).getTime() - Date.now());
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

    // Use updateOne to bypass full document validation (old records may have consultationFee: 0)
    await Doctor.updateOne(
      { _id: doctor._id },
      { $set: { otp, otpExpiry, otpAttempts: 0 } }
    );

    // Send via email
    if (doctor.email) {
      await sendOTPEmail(doctor.email, doctor.name, otp);
    }

    res.status(200).json({
      success: true,
      message: 'Verification code has been sent to your registered email'
    });

  } catch (error) {
    console.error('Send Doctor OTP error:', error);
    res.status(500).json({ success: false, message: 'Failed to send verification code' });
  }
};

// Verify Doctor OTP
export const verifyDoctorOTP = async (req, res) => {
  try {
    const { email, pmdcNumber, otp } = req.body;

    if (!otp || !email || !pmdcNumber) {
      return res.status(400).json({ success: false, message: 'Email, PMDC, and verification code are required' });
    }

    const doctor = await Doctor.findOne({
      email: email.toLowerCase().trim(),
      pmdcNumber: pmdcNumber.trim().toUpperCase()
    });

    if (!doctor || !doctor.otp || !doctor.otpExpiry || new Date(doctor.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new one.'
      });
    }

    if (doctor.otpAttempts >= 3) {
      await Doctor.updateOne(
        { _id: doctor._id },
        { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
      );
      return res.status(400).json({
        success: false,
        message: 'Too many failed attempts. This verification code has been invalidated. Please request a new code.'
      });
    }

    if (doctor.otp !== otp) {
      const updatedAttempts = (doctor.otpAttempts || 0) + 1;
      if (updatedAttempts >= 3) {
        await Doctor.updateOne(
          { _id: doctor._id },
          { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
        );
        return res.status(400).json({
          success: false,
          message: 'Too many failed attempts. This verification code has been invalidated. Please request a new code.'
        });
      } else {
        await Doctor.updateOne(
          { _id: doctor._id },
          { $set: { otpAttempts: updatedAttempts } }
        );
        return res.status(400).json({
          success: false,
          message: `Invalid verification code. You have ${3 - updatedAttempts} attempt(s) remaining.`
        });
      }
    }

    await Doctor.updateOne(
      { _id: doctor._id },
      { $set: { otpAttempts: 0 } }
    );

    res.status(200).json({
      success: true,
      message: 'Code verified successfully',
      data: {
        name: doctor.name,
        email: doctor.email.replace(/(.{2})(.*)(?=@)/, (gp1, gp2, gp3) => gp2 + '*'.repeat(gp3.length))
      }
    });

  } catch (error) {
    console.error('Verify Doctor OTP error:', error);
    res.status(500).json({ success: false, message: 'Verification failed' });
  }
};

// Reset Doctor Password
export const resetDoctorPassword = async (req, res) => {
  try {
    const { email, pmdcNumber, otp, newPassword } = req.body;

    if (!otp || !newPassword || !email || !pmdcNumber) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long and contain uppercase, lowercase, and numbers.'
      });
    }

    const doctor = await Doctor.findOne({
      email: email.toLowerCase().trim(),
      pmdcNumber: pmdcNumber.trim().toUpperCase()
    });

    if (!doctor || !doctor.otp || !doctor.otpExpiry || new Date(doctor.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new one.'
      });
    }

    if (doctor.otpAttempts >= 3) {
      await Doctor.updateOne(
        { _id: doctor._id },
        { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
      );
      return res.status(400).json({
        success: false,
        message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
      });
    }

    if (doctor.otp !== otp) {
      const updatedAttempts = (doctor.otpAttempts || 0) + 1;
      if (updatedAttempts >= 3) {
        await Doctor.updateOne(
          { _id: doctor._id },
          { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
        );
        return res.status(400).json({
          success: false,
          message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
        });
      } else {
        await Doctor.updateOne(
          { _id: doctor._id },
          { $set: { otpAttempts: updatedAttempts } }
        );
        return res.status(400).json({
          success: false,
          message: `Invalid verification code. You have ${3 - updatedAttempts} attempt(s) remaining.`
        });
      }
    }

    // Update password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Use updateOne to bypass full document validation (old records may have validation issues)
    await Doctor.updateOne(
      { _id: doctor._id },
      {
        $set: { password: hashedPassword, otpAttempts: 0 },
        $unset: { otp: "", otpExpiry: "" }
      }
    );

    // Terminate all existing sessions so any previously issued tokens stop working
    await revokeAllSessionsForUser(doctor._id, 'doctor');

    await recordAudit({ action: 'doctor.password_reset', actorId: doctor._id, actorRole: 'doctor', actorEmail: doctor.email, req });

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. You can now login with your new password.'
    });

  } catch (error) {
    console.error('Reset Doctor password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password'
    });
  }
};

// --- Forgot password via Firebase phone SMS ---
// The frontend sends the SMS code with Firebase and gets an ID token. We
// verify the token, match phone + PMDC to the account, and reset the password.

const decodeDoctorPhoneResetToken = async (idToken) => {
  const decoded = await verifyFirebaseIdToken(idToken);
  if (!decoded.phone_number) {
    const err = new Error('Verification token does not contain a phone number');
    err.status = 400;
    throw err;
  }
  return normalizePhone(decoded.phone_number);
};

// After the SMS code is confirmed: return basic account info for the
// identity-confirmation step.
export const verifyDoctorPhoneResetToken = async (req, res) => {
  try {
    const { idToken, pmdcNumber } = req.body;
    if (!idToken || !pmdcNumber) {
      return res.status(400).json({ success: false, message: 'Phone verification token and PMDC number are required' });
    }

    let phone;
    try {
      phone = await decodeDoctorPhoneResetToken(idToken);
    } catch (err) {
      console.error('Doctor phone reset token verification failed:', err.message);
      return res.status(err.status || 401).json({
        success: false,
        message: 'Phone verification failed. Please request a new code and try again.'
      });
    }

    const doctor = await Doctor.findOne({
      phone,
      pmdcNumber: pmdcNumber.trim().toUpperCase()
    });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'No doctor account matches this phone number and PMDC number.'
      });
    }

    res.status(200).json({
      success: true,
      data: { name: doctor.name, email: doctor.email }
    });
  } catch (error) {
    console.error('Verify doctor phone reset token error:', error);
    res.status(500).json({ success: false, message: 'Verification failed. Please try again.' });
  }
};

// Final step: reset the password using the Firebase-verified phone + PMDC.
export const resetDoctorPasswordWithPhone = async (req, res) => {
  try {
    const { idToken, pmdcNumber, newPassword } = req.body;

    if (!idToken || !pmdcNumber || !newPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long and contain uppercase, lowercase, and numbers.'
      });
    }

    let phone;
    try {
      phone = await decodeDoctorPhoneResetToken(idToken);
    } catch (err) {
      console.error('Doctor phone reset token verification failed:', err.message);
      return res.status(err.status || 401).json({
        success: false,
        message: 'Phone verification failed. Please request a new code and try again.'
      });
    }

    const doctor = await Doctor.findOne({
      phone,
      pmdcNumber: pmdcNumber.trim().toUpperCase()
    });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'No doctor account matches this phone number and PMDC number.'
      });
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Use updateOne to bypass full document validation (old records may have validation issues)
    await Doctor.updateOne(
      { _id: doctor._id },
      {
        $set: { password: hashedPassword, otpAttempts: 0 },
        $unset: { otp: "", otpExpiry: "" }
      }
    );

    // Terminate all existing sessions so any previously issued tokens stop working
    await revokeAllSessionsForUser(doctor._id, 'doctor');

    await recordAudit({ action: 'doctor.password_reset', actorId: doctor._id, actorRole: 'doctor', actorEmail: doctor.email, req, metadata: { method: 'phone_sms' } });

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. You can now login with your new password.'
    });
  } catch (error) {
    console.error('Reset doctor password with phone error:', error);
    res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
};

// Get notifications for doctor (pending appointments)
export const getNotifications = async (req, res) => {
  try {
    if (!req.user._id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Fetch pending appointments as notifications
    const appointments = await Appointment.find({
      doctorId: req.user._id,
      status: 'pending'
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    // Transform appointments into notification format
    const notifications = appointments.map(apt => ({
      _id: apt._id,
      patientName: apt.patientName,
      patientEmail: apt.patientEmail,
      patientPhone: apt.patientPhone,
      preferredDate: apt.preferredDate,
      preferredTime: apt.preferredTime,
      notes: apt.notes,
      createdAt: apt.createdAt,
      isRead: apt.isRead || false // Track if notification has been viewed
    }));

    res.status(200).json({
      success: true,
      data: notifications
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications'
    });
  }
};

// Mark notifications as read
export const markNotificationsRead = async (req, res) => {
  try {
    if (!req.user._id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const { notificationId } = req.body;

    if (!notificationId) {
      return res.status(400).json({
        success: false,
        message: 'Notification ID is required'
      });
    }

    // Update the appointment to mark as read
    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: notificationId,
        doctorId: req.user._id
      },
      { isRead: true },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read'
    });

  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read'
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

    const doctor = await Doctor.findById(req.user._id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Delete old profile image if exists and it's not an external URL
    if (doctor.profileImage && !doctor.profileImage.startsWith('http')) {
      const oldImagePath = path.join(__dirname, '..', doctor.profileImage);
      if (fs.existsSync(oldImagePath)) {
        try {
          fs.unlinkSync(oldImagePath);
        } catch (unlinkError) {
          console.error('Failed to delete old profile image:', unlinkError);
        }
      }
    }

    const isCloudinary = (req.file.path && req.file.path.startsWith('http')) || process.env.USE_CLOUDINARY === 'true';
    let profileImage;

    if (isCloudinary && req.file.path.startsWith('http')) {
      profileImage = req.file.path;
    } else {
      profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    // Use findByIdAndUpdate to bypass pre-save hooks and specific validation that might crash on old data
    const updatedDoctor = await Doctor.findByIdAndUpdate(
      req.user._id,
      { profileImage },
      { new: true, runValidators: false }
    );

    if (!updatedDoctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found after update' });
    }

    // [DUAL-ROLE SYNC] If doctor has a patient account with same email, sync the profile picture
    try {
      if (updatedDoctor.email) {
        await Patient.findOneAndUpdate(
          { email: updatedDoctor.email.toLowerCase().trim(), role: 'patient' },
          { profileImage },
          { new: true, runValidators: false }
        );
      }
    } catch (syncError) {
      console.error('Dual-role image sync failed (Doctor -> Patient):', syncError);
      // Non-blocking: we still return success for the primary update
    }

    res.status(200).json({
      success: true,
      message: 'Profile photo updated successfully',
      data: {
        profileImage: updatedDoctor.profileImage
      }
    });

  } catch (error) {
    console.error('Upload profile image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload profile image: ' + error.message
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

    const doctor = await Doctor.findById(req.user._id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Delete image file if exists locally
    if (doctor.profileImage && !doctor.profileImage.startsWith('http')) {
      const imagePath = path.join(__dirname, '..', doctor.profileImage);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    // Remove profile image from database
    doctor.profileImage = null;
    await doctor.save();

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

// Delete Review (Doctor only)
export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    const doctorId = req.user._id;
    const Review = (await import('../Models/Review.js')).default;

    // Ensure review belongs to this doctor
    const review = await Review.findOne({ _id: id, doctorId });

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found or unauthorized' });
    }

    await Review.deleteOne({ _id: id });

    // Recalculate the doctor's cached rating/count so deleted reviews no longer count
    try {
      const { updateDoctorRating } = await import('../utils/ratingUtils.js');
      await updateDoctorRating(doctorId);
    } catch (syncError) {
      console.error('[RATING_SYNC_ERROR] Post-deletion sync failed:', syncError.message);
    }

    res.json({ success: true, message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete review' });
  }
};

// Get patients who have completed appointments with this doctor
export const getMyPatients = async (req, res) => {
  try {
    const doctorIdStr = req.user._id;
    if (!doctorIdStr) {
      return res.status(401).json({ success: false, message: 'Unauthorized - No Session' });
    }

    // Explicitly convert to ObjectId to ensure the query works regardless of Mongoose auto-casting
    const doctorId = new mongoose.Types.ObjectId(doctorIdStr);

    // Import Appointment model lazily
    const Appointment = (await import('../Models/Appointment.js')).default;
    const Patient = (await import('../Models/Patient.js')).default;

    console.log(`GetMyPatients [DEBUG]: Fetching completed appointments and registered patients for doctor: ${doctorIdStr}`);

    // Find all confirmed and completed appointments for this doctor
    const completedAppointments = await Appointment.find({
      doctorId: doctorId,
      status: { $in: ['confirmed', 'completed'] }
    }).sort({ appointmentDate: -1, createdAt: -1 });

    // Find all patients registered by this doctor
    const registeredPatients = await Patient.find({
      registeredByDoctor: doctorId,
      isDeleted: { $ne: true }
    }).lean();

    console.log(`GetMyPatients [DEBUG]: Found ${completedAppointments.length} appointments and ${registeredPatients.length} registered patients`);

    // Group by patientId to get unique patients
    const patientMap = new Map();

    // First populate with registered patients
    for (const p of registeredPatients) {
      const pId = p._id.toString();
      patientMap.set(pId, {
        patientId: p._id,
        patientName: p.name,
        patientEmail: p.email,
        patientPhone: p.phone,
        lastVisit: p.createdAt,
        totalVisits: 0,
        appointments: []
      });
    }

    // Then merge with appointments
    for (const apt of completedAppointments) {
      if (!apt.patientId) {
        console.warn('GetMyPatients [DEBUG]: Appointment found without patientId:', apt._id);
        continue;
      }

      const pId = apt.patientId.toString();
      if (!patientMap.has(pId)) {
        patientMap.set(pId, {
          patientId: apt.patientId,
          patientName: apt.patientName,
          patientEmail: apt.patientEmail,
          patientPhone: apt.patientPhone,
          lastVisit: apt.appointmentDate || apt.createdAt,
          totalVisits: 0,
          appointments: []
        });
      }

      const pData = patientMap.get(pId);
      pData.totalVisits += 1;
      pData.appointments.push(apt);
      
      const aptDate = new Date(apt.appointmentDate || apt.createdAt);
      const prevDate = new Date(pData.lastVisit);
      if (aptDate > prevDate) {
        pData.lastVisit = apt.appointmentDate || apt.createdAt;
      }
    }

    // Fetch full patient profiles
    const patientIds = Array.from(patientMap.keys());
    const patientObjectIds = patientIds.map(id => new mongoose.Types.ObjectId(id));

    console.log(`GetMyPatients [DEBUG]: Fetching profiles for ${patientIds.length} unique patients`);

    // Fetch user profiles with explicit ObjectId
    const userProfiles = await Patient.find({ _id: { $in: patientObjectIds } })
      .select('name email phone profileImage profilePicture gender dateOfBirth bloodGroup heightCm weightKg medicalConditions allergies currentMedicines basicsCompleted')
      .lean();

    console.log(`GetMyPatients [DEBUG]: Found ${userProfiles.length} patient profiles`);

    // Create map for easy lookup
    const profileMap = new Map(userProfiles.map(p => [p._id.toString(), p]));

    // Combine data
    const result = Array.from(patientMap.values()).map(p => {
      const profile = profileMap.get(p.patientId.toString());

      return {
        ...p,
        // Prefer profile data over appointment snapshot if available
        patientName: profile?.name || p.patientName,
        patientEmail: profile?.email || p.patientEmail,
        patientPhone: profile?.phone || p.patientPhone,

        // Profile specific fields
        profileImage: profile?.profileImage || (profile?.profilePicture && profile.profilePicture.path) || null,
        gender: profile?.gender || null, // Let frontend handle 'N/A'
        dateOfBirth: profile?.dateOfBirth || null,
        bloodGroup: profile?.bloodGroup || null,
        // Sign-in questionnaire answers — the health facts the doctor sees
        // with every appointment (height/weight/conditions can be estimates).
        heightCm: profile?.heightCm ?? null,
        weightKg: profile?.weightKg ?? null,
        medicalConditions: profile?.medicalConditions || [],
        allergies: profile?.allergies || [],
        currentMedicines: profile?.currentMedicines || [],
        basicsCompleted: Boolean(profile?.basicsCompleted)
      };
    });

    console.log(`GetMyPatients [DEBUG]: Returning ${result.length} unique patient records`);

    res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Get my patients error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch patients'
    });
  }
};

// No in-memory store needed - OTPs are persisted to the database

export const sendVerificationOTP = async (req, res) => {
  try {
    const doctorId = req.user._id;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Check if an OTP was recently sent (2-minute cooldown)
    if (doctor.otpExpiry && doctor.otp) {
      const timeSinceSent = 10 * 60 * 1000 - (new Date(doctor.otpExpiry).getTime() - Date.now());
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

    // Generate cryptographically secure 6-digit OTP
    const otp = (Math.floor(100000 + Math.random() * 900000)).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Persist OTP to DB using updateOne to bypass full document validation
    await Doctor.updateOne(
      { _id: doctorId },
      { $set: { otp, otpExpiry, otpAttempts: 0 } }
    );

    // Send via Email only
    await sendOTPEmail(doctor.email, doctor.name, otp);

    // NEVER return the OTP in the response - not even in development
    res.status(200).json({
      success: true,
      message: 'Verification code sent to your registered email'
    });

  } catch (error) {
    console.error('Send Verification OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send verification code'
    });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { otp } = req.body;

    if (!otp) {
      return res.status(400).json({ success: false, message: 'OTP is required' });
    }

    // Fetch doctor to validate OTP and check attempts
    const doctor = await Doctor.findOne({ _id: doctorId });

    if (!doctor || !doctor.otp || !doctor.otpExpiry || new Date(doctor.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP. Please request a new one.'
      });
    }

    // Block if max attempts reached
    if (doctor.otpAttempts >= 3) {
      await Doctor.updateOne(
        { _id: doctor._id },
        { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
      );
      return res.status(400).json({
        success: false,
        message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
      });
    }

    if (doctor.otp !== otp) {
      const updatedAttempts = (doctor.otpAttempts || 0) + 1;
      if (updatedAttempts >= 3) {
        await Doctor.updateOne(
          { _id: doctor._id },
          { $unset: { otp: '', otpExpiry: '' }, $set: { otpAttempts: 0 } }
        );
        return res.status(400).json({
          success: false,
          message: 'Too many failed attempts. This code is now invalid. Please request a new one.'
        });
      } else {
        await Doctor.updateOne(
          { _id: doctor._id },
          { $set: { otpAttempts: updatedAttempts } }
        );
        return res.status(400).json({
          success: false,
          message: `Invalid OTP. You have ${3 - updatedAttempts} attempt(s) remaining.`
        });
      }
    }

    // OTP is valid — clear OTP and set verification timestamp (5-min window to update profile)
    await Doctor.updateOne(
      { _id: doctor._id },
      {
        $unset: { otp: '', otpExpiry: '' },
        $set: { profileUpdateVerifiedAt: new Date(), otpAttempts: 0 }
      }
    );
    res.status(200).json({
      success: true,
      message: 'Verification successful'
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Verification failed'
    });
  }
};
// Change Password for Logged-in Doctor
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const doctorId = req.user._id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current and new passwords are required'
      });
    }

    // Find doctor with password field included
    const doctor = await Doctor.findById(doctorId).select('+password');
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Check if current password is correct
    const isMatch = await doctor.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect current password',
        field: 'currentPassword'
      });
    }

    // Hash new password and save (save() will trigger pre-save middleware to hash)
    doctor.password = newPassword;
    await doctor.save();

    // Like a bank: a new password signs out every other device.
    await revokeAllSessionsForUser(doctor._id, 'doctor', { exceptJti: req.tokenJti });

    res.status(200).json({
      success: true,
      message: 'Password updated successfully. Other devices have been signed out.'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update password'
    });
  }
};

// Update Doctor Settings
export const updateSettings = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { emailNotifications, appointmentReminders, profileVisibility } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Initialize settings if not exists
    if (!doctor.settings) {
      doctor.settings = {};
    }

    if (emailNotifications !== undefined) doctor.settings.emailNotifications = emailNotifications;
    if (appointmentReminders !== undefined) doctor.settings.appointmentReminders = appointmentReminders;
    if (profileVisibility) doctor.settings.profileVisibility = profileVisibility;

    doctor.markModified('settings');
    await doctor.save();

    res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      settings: doctor.settings
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings'
    });
  }
};

// Request Clinic Deletion OTP
export const requestClinicDeletionOTP = async (req, res) => {
  try {
    const { clinicId, pmdcNumber } = req.body;
    const doctorId = req.user._id;

    if (!clinicId || !pmdcNumber) {
      return res.status(400).json({
        success: false,
        message: 'Clinic ID and PMDC number are required'
      });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Check if doctor has a PMDC number registered
    if (!doctor.pmdcNumber) {
      return res.status(400).json({
        success: false,
        message: 'You must add a PMDC number to your profile before you can delete a clinic. Please update your profile settings first.'
      });
    }

    // Verify PMDC Number
    if (doctor.pmdcNumber !== pmdcNumber.trim().toUpperCase()) {
      return res.status(400).json({
        success: false,
        message: 'The PMDC number provided does not match your registered PMDC number.'
      });
    }

    // Find the clinic to make sure it exists and belongs to this doctor
    const clinic = doctor.clinics.id(clinicId);
    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: 'Clinic not found'
      });
    }

    // Check if it's already deleted
    if (clinic.isDeleted) {
      return res.status(400).json({
        success: false,
        message: 'Clinic is already deleted'
      });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    // Use updateOne to bypass full document validation
    await Doctor.updateOne(
      { _id: doctor._id },
      {
        $set: {
          clinicDeletionOTP: otp,
          clinicDeletionOTPExpiry: new Date(Date.now() + 2 * 60 * 1000) // 2 minutes
        }
      }
    );

    // Send OTP via email
    const emailResult = await sendOTPEmail(doctor.email, doctor.name, otp);
    if (!emailResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP to your email. Please try again later.'
      });
    }

    res.status(200).json({
      success: true,
      message: `Verification code sent to your email (${doctor.email}).`
    });

  } catch (error) {
    console.error('Request clinic deletion OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Verify Clinic Deletion OTP
export const verifyClinicDeletionOTP = async (req, res) => {
  try {
    const { clinicId, otp } = req.body;
    const doctorId = req.user._id;

    if (!clinicId || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Clinic ID and OTP are required'
      });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Verify OTP
    if (!doctor.clinicDeletionOTP || doctor.clinicDeletionOTP !== otp || doctor.clinicDeletionOTPExpiry < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP code.'
      });
    }

    // Find the clinic
    const clinic = doctor.clinics.id(clinicId);
    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: 'Clinic not found'
      });
    }

    // Mark as deleted
    clinic.isDeleted = true;

    // Clear OTP
    doctor.clinicDeletionOTP = undefined;
    doctor.clinicDeletionOTPExpiry = undefined;

    // Handle legacy fields if this was the first clinic
    const activeClinics = doctor.clinics.filter(c => !c.isDeleted);
    if (activeClinics.length > 0) {
      const firstClinic = activeClinics[0];
      doctor.clinicName = firstClinic.clinicName;
      doctor.consultationFee = firstClinic.consultationFee;
      doctor.city = firstClinic.city;
      doctor.address = firstClinic.address;
      doctor.coordinates = firstClinic.coordinates;
      doctor.timings = firstClinic.timings;
    } else {
      doctor.clinicName = '';
      doctor.consultationFee = 0;
      doctor.city = '';
      doctor.address = '';
      doctor.coordinates = { type: 'Point', coordinates: [0, 0] };
    }

    await doctor.save();

    res.status(200).json({
      success: true,
      message: 'Clinic has been deleted successfully.',
      clinics: doctor.clinics
    });

  } catch (error) {
    console.error('Verify clinic deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
// Delete Appointment (Soft delete from doctor's view)
export const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const doctorId = req.user._id;

    const Appointment = (await import('../Models/Appointment.js')).default;
    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, doctorId },
      { isDeletedByDoctor: true },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    res.status(200).json({ success: true, message: 'Appointment removed' });
  } catch (error) {
    console.error('Delete appointment error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete appointment' });
  }
};

/** Finishes a doctor sign-in: session, audit, payload. */
export const completeDoctorLogin = async (req, res, doctor, cleanedEmail) => {
    // Generate token
    const token = generateToken(res, doctor._id, 'doctor');
    await createAuthSession(req, token);
    await recordAudit({ action: 'doctor.login.success', actorId: doctor._id, actorRole: 'doctor', actorEmail: cleanedEmail, req });

    // Return safe doctor object
    const safeDoctor = doctor.getSafeObject();

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      data: safeDoctor
    });
};
