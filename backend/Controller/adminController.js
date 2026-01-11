import bcrypt from "bcryptjs";
import User from "../Models/user.js";
import Doctor from "../Models/Doctor.js";
import path from "path";
import fs from "fs";
import { sendApprovalEmail, sendRejectionEmail } from "../config/emailService.js";

// ✅ Admin Signup - FIXED VERSION
export const adminSignup = async (req, res) => {
  const { name, email, password, secretKey } = req.body;

  try {
    // Only allow admin creation with a secret key (for security)
    if (secretKey !== process.env.ADMIN_SECRET_KEY) {
      return res.status(403).json({ message: "Unauthorized admin creation" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    // Create admin user - DO NOT HASH HERE, let middleware handle it
    const admin = await User.create({
      name,
      email,
      password, // Pass plain password, middleware will hash it
      role: "admin", // Explicitly set to admin
      isVerified: true,
    });

    res.status(201).json({ 
      message: "Admin account created successfully", 
      adminId: admin._id,
      role: admin.role 
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ✅ Admin Login
export const adminLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Find user by email
    const user = await User.findOne({ email });
    
    // 2. Check if user exists
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 3. VERIFY USER IS ADMIN
    if (user.role !== "admin") {
      return res.status(403).json({ 
        message: "Access denied. Admin privileges required." 
      });
    }

    // 4. Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 5. Create session
    req.session.userId = user._id;
    req.session.userRole = user.role;

    res.json({ 
      message: "Admin login successful", 
      adminId: user._id,
      name: user.name,
      role: user.role,
      email: user.email
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Admin Logout
export const adminLogout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Logout failed" });
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Logout successful" });
  });
};

// ✅ Get Current Admin Profile
export const getAdminProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Get Pending Doctor Requests (Doctor collection)
export const getPendingDoctors = async (req, res) => {
  try {
    const requests = await Doctor.find({ 
      verificationStatus: { $in: ['pending'] }
    }).select("name email phone _id specialization experience pmdcNumber bio clinicName consultationFee city address coordinates timings createdAt verificationStatus verificationDocument");
    
    res.json({
      success: true,
      count: requests.length,
      data: requests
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
    
    const doctor = await Doctor.findById(id)
      .select("-password -verificationDocument.path");
    
    if (!doctor) {
      return res.status(404).json({ 
        success: false,
        message: "Doctor not found" 
      });
    }
    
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
    
    const query = {};
    
    // Filter by verification status
    if (status === 'pending') {
      query.verificationStatus = 'pending';
    } else if (status === 'approved') {
      query.verificationStatus = 'approved';
    }
    
    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { pmdcNumber: { $regex: search, $options: 'i' } }
      ];
    }
    
    const skip = (page - 1) * limit;
    
    const doctors = await Doctor.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Doctor.countDocuments(query);
    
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

    const filePath = path.isAbsolute(doctor.verificationDocument.path)
      ? doctor.verificationDocument.path
      : path.join(process.cwd(), doctor.verificationDocument.path);

    if (!fs.existsSync(filePath)) {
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

    // Delete verification document file if it exists
    if (doctor.verificationDocument && doctor.verificationDocument.path) {
      const filePath = path.join(process.cwd(), doctor.verificationDocument.path);
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, (err) => {
          if (err) console.error('Error deleting doctor file:', err);
        });
      }
    }

    // Delete doctor from database
    await Doctor.findByIdAndDelete(id);

    // Also delete any related appointments
    const Appointment = (await import('../Models/Appointment.js')).default;
    await Appointment.deleteMany({ doctorId: id });

    console.log(`Doctor deleted: ${doctor.email} (ID: ${id})`);
    
    res.json({ 
      success: true,
      message: "Doctor deleted successfully. They have been logged out from all sessions." 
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
    
    const query = { role: 'patient' };
    
    // Search functionality - only add if search term is provided and not empty
    if (search && search.trim() !== '') {
      query.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } },
        { phone: { $regex: search.trim(), $options: 'i' } }
      ];
    }
    
    const skip = (page - 1) * limit;
    
    const patients = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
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

// ✅ Delete Patient
export const deletePatient = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find patient first to get their email for logging
    const patient = await User.findOne({ 
      _id: id,
      role: 'patient'
    });
    
    if (!patient) {
      return res.status(404).json({ 
        success: false,
        message: "Patient not found" 
      });
    }

    // Delete patient from database
    await User.findOneAndDelete({ 
      _id: id,
      role: 'patient'
    });

    // Also delete any related appointments
    const Appointment = (await import('../Models/Appointment.js')).default;
    await Appointment.deleteMany({ patientId: id });

    console.log(`Patient deleted: ${patient.email} (ID: ${id})`);
    
    res.json({ 
      success: true,
      message: "Patient deleted successfully. They have been logged out from all sessions." 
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
    const totalPatients = await User.countDocuments({ role: "patient" });
    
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