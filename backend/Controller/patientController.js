import User from '../Models/user.js';
import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';
import bcrypt from 'bcryptjs';

// Patient Signup
export const patientSignup = async (req, res) => {
  try {
    const { name, email, phone, password, dateOfBirth, gender } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !password || !dateOfBirth || !gender) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields'
      });
    }

    // Check if patient already exists
    const existingPatient = await User.findOne({ 
      email: email.toLowerCase().trim(),
      role: 'patient'
    });

    if (existingPatient) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists'
      });
    }

    // Create patient user
    const patient = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password, // Will be hashed by pre-save middleware
      role: 'patient',
      dateOfBirth: new Date(dateOfBirth),
      gender,
      isVerified: true // Patients don't need admin verification
    });

    // Set session
    req.session.patientId = patient._id;
    req.session.patientEmail = patient.email;
    req.session.userRole = 'patient';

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
      createdAt: patient.createdAt
    };

    res.status(201).json({
      success: true,
      message: 'Patient account created successfully',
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

    // Find patient with password field included
    const patient = await User.findOne({ 
      email: email.toLowerCase(),
      role: 'patient'
    }).select('+password');

    if (!patient) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isMatch = await patient.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Update last login
    patient.lastLogin = new Date();
    await patient.save();

    // Set session
    req.session.patientId = patient._id;
    req.session.patientEmail = patient.email;
    req.session.userRole = 'patient';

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
      lastLogin: patient.lastLogin
    };

    res.status(200).json({
      success: true,
      message: 'Login successful',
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

// Patient Logout
export const patientLogout = (req, res) => {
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

// Get Patient Profile
export const getPatientProfile = async (req, res) => {
  try {
    if (!req.session.patientId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const patient = await User.findById(req.session.patientId)
      .select('-password');

    if (!patient || patient.role !== 'patient') {
      // Patient account has been deleted - destroy session
      req.session.destroy();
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

// Check pending appointments count (to prevent multiple bookings)
export const checkAppointments = async (req, res) => {
  try {
    if (!req.session.patientId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const pendingCount = await Appointment.countDocuments({
      patientId: req.session.patientId,
      status: 'pending'
    });

    res.status(200).json({
      success: true,
      data: {
        pendingCount,
        canBook: pendingCount < 2 // Allow max 2 pending appointments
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
    if (!req.session.patientId) {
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

    // Check if patient already has 2+ pending appointments
    const pendingCount = await Appointment.countDocuments({
      patientId: req.session.patientId,
      status: 'pending'
    });

    if (pendingCount >= 2) {
      return res.status(400).json({
        success: false,
        message: 'You already have 2 or more pending appointments. Please wait for confirmation before booking new ones.'
      });
    }

    // Check if patient already has a pending appointment with this doctor
    const existingAppointment = await Appointment.findOne({
      patientId: req.session.patientId,
      doctorId: doctorId,
      status: 'pending'
    });

    if (existingAppointment) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending appointment request with this doctor. Please wait for confirmation.'
      });
    }

    // Get patient details
    const patient = await User.findById(req.session.patientId);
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

    // Create appointment
    const appointment = await Appointment.create({
      patientId: req.session.patientId,
      doctorId: doctorId,
      patientName: patient.name,
      patientEmail: patient.email,
      patientPhone: patient.phone || '',
      doctorName: doctorName || doctor.name,
      specialization: specialization || doctor.specialization,
      consultationFee: consultationFee || doctor.consultationFee,
      preferredDate: preferredDate ? new Date(preferredDate) : undefined,
      preferredTime: preferredTime || undefined,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Appointment request submitted successfully. The doctor will confirm your appointment.',
      data: appointment
    });

  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to book appointment',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Get patient appointments
export const getPatientAppointments = async (req, res) => {
  try {
    if (!req.session.patientId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const appointments = await Appointment.find({
      patientId: req.session.patientId
    })
      .populate('doctorId', 'name specialization city clinicName consultationFee')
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

// Middleware to check if patient is authenticated
export const requirePatientAuth = async (req, res, next) => {
  try {
    if (!req.session || !req.session.patientId || req.session.userRole !== 'patient') {
      return res.status(401).json({
        success: false,
        message: 'Patient authentication required'
      });
    }

    // Verify patient still exists (in case they were deleted)
    const patient = await User.findById(req.session.patientId);
    
    if (!patient || patient.role !== 'patient') {
      // Patient account has been deleted - destroy session
      req.session.destroy();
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

