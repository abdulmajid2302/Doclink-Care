import Doctor from '../Models/Doctor.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const signup = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password, // Raw password
      specialization,
      experience,
      pmdcNumber,
      bio,
      clinicName,
      consultationFee,
      city,
      address,
      coordinates,
  timings
    } = req.body;

    console.log('Debug - Starting signup...');

    // Check if doctor already exists
    const existingDoctor = await Doctor.findOne({ 
      $or: [{ email }, { pmdcNumber }] 
    });

    if (existingDoctor) {
      if (req.file?.path) {
        fs.unlink(req.file.path, () => {});
      }
      return res.status(400).json({
        success: false,
        message: 'Doctor already exists'
      });
    }

    // Parse coordinates
    let parsedCoordinates = [0, 0];
    if (coordinates) {
      try {
        if (typeof coordinates === 'string') {
          let cleanStr = coordinates.trim();
          cleanStr = cleanStr.replace(/\\n/g, '').replace(/\s+/g, '');
          cleanStr = cleanStr.replace(/^"|"$/g, '').replace(/^'|'$/g, '');
          
          const parsed = JSON.parse(cleanStr);
          
          if (Array.isArray(parsed)) {
            parsedCoordinates = parsed.map(item => {
              const num = parseFloat(item);
              return isNaN(num) ? 0 : num;
            });
            
            if (parsedCoordinates.length > 2) {
              parsedCoordinates = parsedCoordinates.slice(0, 2);
            } else if (parsedCoordinates.length < 2) {
              parsedCoordinates = [0, 0];
            }
          }
        }
      } catch (error) {
        console.log('Debug - Using default coordinates');
      }
    }

    // Parse timings
    let parsedTimings = {};
    if (timings) {
      try {
        if (typeof timings === 'string') {
          let cleanStr = timings.trim();
          cleanStr = cleanStr.replace(/^"|"$/g, '').replace(/^'|'$/g, '');
          parsedTimings = JSON.parse(cleanStr);
        } else {
          parsedTimings = timings;
        }
      } catch (error) {
        parsedTimings = {
          monday: { start: '09:00', end: '17:00', isAvailable: true },
          tuesday: { start: '09:00', end: '17:00', isAvailable: true },
          wednesday: { start: '09:00', end: '17:00', isAvailable: true },
          thursday: { start: '09:00', end: '17:00', isAvailable: true },
          friday: { start: '09:00', end: '17:00', isAvailable: true },
          saturday: { start: '10:00', end: '14:00', isAvailable: true },
          sunday: { start: '', end: '', isAvailable: false }
        };
      }
    }

    // Validate: Doctor must provide either PMDC number OR license file (at least one)
    if (!pmdcNumber && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either PMDC number or license certificate (at least one is required)'
      });
    }

    // If no file uploaded but PMDC number provided, that's acceptable
    // If file uploaded, use it as verification document
    let verificationDoc = null;
    if (req.file) {
      verificationDoc = {
        type: 'license',
        filename: req.file.filename,
        path: req.file.path,
        mimetype: req.file.mimetype,
        uploadedAt: new Date()
      };
    }

    // Create doctor WITHOUT middleware hassles
    const doctor = new Doctor({
      name,
      email,
      phone: phone || '',
      password, // hashed by model pre-save hook
      specialization,
      experience: parseInt(experience) || 0,
      pmdcNumber: pmdcNumber ? pmdcNumber.toUpperCase() : '',
      bio: bio || '',
      clinicName: clinicName || '',
      consultationFee: parseFloat(consultationFee) || 0,
      city: city || '',
      address: typeof address === 'string' ? address : 'Not provided',
      coordinates: {
        type: 'Point',
        coordinates: parsedCoordinates
      },
      timings: parsedTimings,
      verificationDocument: verificationDoc, // Can be null if only PMDC number provided
      updatedAt: Date.now() // Manually set
    });

    console.log('Debug - Saving doctor...');
    await doctor.save();
    console.log('Debug - Doctor saved successfully!');

    // Remove password from response
    doctor.password = undefined;

    res.status(201).json({
      success: true,
      message: 'Registration successful! Waiting for admin approval.',
      data: {
        id: doctor._id,
        name: doctor.name,
        email: doctor.email,
        specialization: doctor.specialization
      }
    });

  } catch (error) {
    console.error('Doctor signup error:', error);
    
    // Clean up file if error
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }

    res.status(400).json({
      success: false,
      message: error.message || 'Registration failed'
    });
  }
};
// Doctor Login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find doctor by email
    // Explicitly include password field to ensure it's available
    const doctor = await Doctor.findOne({ email }).lean();

    if (!doctor) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if password exists
    if (!doctor || !doctor.password) {
      console.error('Doctor found but password is missing:', doctor?.email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password FIRST (before checking approval status)
    // Since we used .lean(), we need to compare password directly with bcrypt
    try {
      const isMatch = await bcrypt.compare(password, doctor.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }
    } catch (passwordError) {
      console.error('Password comparison error:', passwordError);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // After password is verified, check verification status
    if (!doctor.isApproved) {
      if (doctor.verificationStatus === 'rejected') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been rejected.',
          verificationStatus: 'rejected',
          rejectionReason: doctor.rejectionReason
        });
      } else {
        return res.status(403).json({
          success: false,
          message: 'Your account is pending admin approval. Please wait for verification.',
          verificationStatus: 'pending'
        });
      }
    }

    // Set session or JWT token (using session in this example)
    req.session.doctorId = doctor._id;
    req.session.doctorEmail = doctor.email;

    // Since we used .lean(), doctor is already a plain object
    // Remove password and file path from response
    const doctorObj = { ...doctor };
    delete doctorObj.password;
    if (doctorObj.verificationDocument && doctorObj.verificationDocument.path) {
      delete doctorObj.verificationDocument.path;
    }
    
    // Ensure verificationStatus and isApproved are properly set
    const verificationStatus = doctor.verificationStatus || 'approved';
    const isApproved = doctor.isApproved === true;
    
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        ...doctorObj,
        verificationStatus: verificationStatus,
        isApproved: isApproved
      }
    });

  } catch (error) {
    console.error('Doctor login error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Check doctor status by email (public endpoint for pending page)
export const checkStatus = async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const doctor = await Doctor.findOne({ email })
      .select('email isApproved verificationStatus rejectionReason')
      .lean();

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        email: doctor.email,
        isApproved: doctor.isApproved || false,
        verificationStatus: doctor.verificationStatus || 'pending',
        rejectionReason: doctor.rejectionReason || null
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

// Get doctor profile
export const getProfile = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.session.doctorId)
      .select('-verificationDocument.path -password'); // Don't send password and file path

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    res.status(200).json({
      success: true,
      data: doctor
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
export const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Logout failed'
      });
    }

    res.clearCookie('connect.sid');
    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });
  });
};

// Download license file
export const downloadLicense = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    
    if (!doctor || !doctor.verificationDocument || !doctor.verificationDocument.path) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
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

    doctor.isApproved = isApproved || doctor.isApproved;
    doctor.verificationStatus = verificationStatus || doctor.verificationStatus;
    
    if (rejectionReason) {
      doctor.rejectionReason = rejectionReason;
    }

    if (verificationStatus === 'approved') {
      doctor.isApproved = true;
    }

    await doctor.save();

    // Remove password from response
    doctor.password = undefined;

    res.status(200).json({
      success: true,
      message: 'Doctor status updated successfully',
      data: doctor
    });

  } catch (error) {
    console.error('Update approval status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update doctor status',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Middleware to check if doctor is authenticated
export const requireAuth = (req, res, next) => {
  if (req.session && req.session.doctorId) {
    return next();
  }
  
  res.status(401).json({
    success: false,
    message: 'Authentication required'
  });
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