import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { normalizePhone } from "../utils/phoneNormalization.js";


const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Please enter a valid email"]
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters"]
  },
  phone: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
  },
  role: {
    type: String,
    enum: ["admin", "doctor", "patient", "deleted_patient"],
    default: "patient"
  },

  // Doctor-specific fields
  specialization: {
    type: String,
    trim: true
  },
  experience: {
    type: Number,
    min: 0
  },
  pmdcNumber: {
    type: String,
    trim: true,
    uppercase: true
  },
  bio: {
    type: String,
    trim: true
  },
  clinicName: {
    type: String,
    trim: true
  },
  consultationFee: {
    type: Number,
    min: 0
  },
  city: {
    type: String,
    trim: true
  },
  address: {
    type: String,
    trim: true
  },
  coordinates: {
    latitude: Number,
    longitude: Number
  },
  licenseFile: {
    filename: String,
    path: String,
    mimetype: String
  },

  // Timings for doctors
  timings: {
    type: Map,
    of: {
      start: String,
      end: String,
      isAvailable: Boolean
    }
  },

  // Verification & Status
  isVerified: {
    type: Boolean,
    default: false
  },
  isRejected: {
    type: Boolean,
    default: false
  },
  verificationStatus: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending"
  },
  verificationNotes: String,
  rejectionReason: String,
  verifiedAt: Date,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  rejectedAt: Date,
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  // Patient-specific fields
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ["male", "female", "other"]
  },
  bloodGroup: {
    type: String,
    enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
  },

  // Common fields
  profilePicture: {
    filename: String,
    path: String,
    mimetype: String
  },
  profileImage: {
    type: String
  },
  lastLogin: Date,

  // OTP for Password Recovery
  otp: String,
  otpExpiry: Date,
  googleId: String,

  // Suspension
  isSuspended: {
    type: Boolean,
    default: false
  },
  suspendedReason: {
    type: String,
    trim: true,
    default: ''
  },

  // Soft delete (admin-deleted accounts — blocked from re-login/signup)
  isDeleted: {
    type: Boolean,
    default: false,
    index: true
  },
  deletedAt: {
    type: Date,
    default: null
  },

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  discriminatorKey: "role"
});
// Pre-save middleware - combined password hashing and timestamp update
userSchema.pre("save", async function () {
  // Normalize phone number
  if (this.phone) {
    this.phone = normalizePhone(this.phone);
  }

  // Always update updatedAt

  this.updatedAt = Date.now();

  // Only hash password if it's modified
  if (this.isModified("password")) {
    try {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
      throw error;
    }
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Virtual for full name
userSchema.virtual("fullName").get(function () {
  return this.name;
});

// Method to get user type
userSchema.methods.getUserType = function () {
  return this.role;
};

// Method to check if user is admin
userSchema.methods.isAdmin = function () {
  return this.role === "admin";
};

// Method to check if user is doctor
userSchema.methods.isDoctor = function () {
  return this.role === "doctor";
};

// Method to check if user is patient
userSchema.methods.isPatient = function () {
  return this.role === "patient";
};

const User = mongoose.model("User", userSchema);

export default User;