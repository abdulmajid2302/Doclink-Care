import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { normalizePhone } from '../utils/phoneNormalization.js';
import { encryptField, decryptField } from '../utils/encryption.js';


const normalizeTimings = (t) => {
  if (!t) return {};
  if (Array.isArray(t)) {
    // Pick the LAST valid timing entry
    const latestValid = [...t].reverse().find(item =>
      item && (typeof item === 'object' || (typeof item === 'string' && item.length > 10))
    );
    t = latestValid || {};
  }

  let parsed = {};
  if (typeof t === 'string' && t.trim().startsWith('{')) {
    try {
      parsed = JSON.parse(t);
    } catch (e) {
      parsed = {};
    }
  } else {
    parsed = (t && typeof t === 'object' && !Array.isArray(t)) ? t : {};
  }

  // Ensure all days are present with at least defaults
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const blockKeys = ['morning', 'evening', 'night'];
  const emptyBlocks = () => ({
    morning: { enabled: false, start: '', end: '', slotLimit: '' },
    evening: { enabled: false, start: '', end: '', slotLimit: '' },
    night: { enabled: false, start: '', end: '', slotLimit: '' }
  });
  const defaults = {
    monday: { start: '', end: '', isAvailable: false, slotLimit: 1, blocks: emptyBlocks() },
    tuesday: { start: '', end: '', isAvailable: false, slotLimit: 1, blocks: emptyBlocks() },
    wednesday: { start: '', end: '', isAvailable: false, slotLimit: 1, blocks: emptyBlocks() },
    thursday: { start: '', end: '', isAvailable: false, slotLimit: 1, blocks: emptyBlocks() },
    friday: { start: '', end: '', isAvailable: false, slotLimit: 1, blocks: emptyBlocks() },
    saturday: { start: '', end: '', isAvailable: false, slotLimit: 1, blocks: emptyBlocks() },
    sunday: { start: '', end: '', isAvailable: false, slotLimit: 1, blocks: emptyBlocks() }
  };

  days.forEach(day => {
    // Check both lowercase and first-letter uppercase keys
    const capitalizedDay = day.charAt(0).toUpperCase() + day.slice(1);
    const dayKey = parsed[day] ? day : (parsed[capitalizedDay] ? capitalizedDay : null);

    if (!dayKey || !parsed[dayKey] || typeof parsed[dayKey] !== 'object') {
      parsed[day] = { ...defaults[day], blocks: emptyBlocks() };
    } else {
      // Ensure all required fields exist in existing day object
      const timing = parsed[dayKey];
      if (!timing.hasOwnProperty('start')) timing.start = '';
      if (!timing.hasOwnProperty('end')) timing.end = '';
      if (!timing.hasOwnProperty('isAvailable')) timing.isAvailable = false;
      if (!timing.hasOwnProperty('slotLimit') || timing.slotLimit === '' || timing.slotLimit === null) {
        timing.slotLimit = 1;
      }

      if (!timing.blocks || typeof timing.blocks !== 'object') {
        timing.blocks = {
          morning: {
            enabled: Boolean(timing.isAvailable && timing.start && timing.end),
            start: timing.start || '',
            end: timing.end || '',
            slotLimit: timing.slotLimit ?? ''
          },
          evening: { enabled: false, start: '', end: '', slotLimit: '' },
          night: { enabled: false, start: '', end: '', slotLimit: '' }
        };
      } else {
        blockKeys.forEach((key) => {
          const b = timing.blocks[key] || {};
          timing.blocks[key] = {
            enabled: b.enabled === true || b.enabled === 'true',
            start: b.start || '',
            end: b.end || '',
            slotLimit: b.slotLimit !== undefined && b.slotLimit !== null ? b.slotLimit : ''
          };
        });
      }

      // If we used a capitalized key, maybe normalize it to lowercase
      if (dayKey === capitalizedDay) {
        parsed[day] = timing;
        delete parsed[capitalizedDay];
      }
    }
  });

  return parsed;
};

const doctorSchema = new mongoose.Schema({
  // Personal Information
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true,
    trim: true,
    match: [/^[+]?[\d\s-]{10,20}$/, 'Please enter a valid phone number']
  },
  idType: {
    type: String,
    enum: ['cnic', 'passcode'],
    default: 'cnic'
  },
  cnic: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    trim: true,
    validate: {
      validator: function (v) {
        if (!v && this.idType === 'cnic') return false;
        if (!v) return true;
        return /^\d{13}$/.test(v);
      },
      message: 'CNIC must be exactly 13 digits without dashes'
    }
  },
  passcode: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    trim: true,
    validate: {
      validator: function (v) {
        if (!v && this.idType === 'passcode') return false;
        if (!v) return true;
        return v.length >= 6;
      },
      message: 'Passcode must be at least 6 characters'
    }
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    validate: {
      validator: function (v) {
        // Require at least one uppercase, one lowercase, and one number
        return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(v);
      },
      message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    }
  },
  gender: {
    type: String,
    required: function () {
      return this.isNew; // Only required during signup
    },
    enum: ['male', 'female']
  },
  dob: {
    type: Date,
    required: function () {
      return this.isNew; // Only required during signup
    },
    validate: {
      validator: function (v) {
        if (!v) return true; // Allow empty during updates
        const age = new Date().getFullYear() - v.getFullYear();
        return age >= 23 && age <= 80;
      },
      message: 'Doctor must be between 23 and 80 years old'
    }
  },

  // Professional Details
  specialization: {
    type: String,
    required: [true, 'Specialization is required'],
    trim: true
  },
  experience: {
    type: Number,
    required: [true, 'Experience is required'],
    min: [0, 'Experience cannot be negative'],
    max: [50, 'Experience cannot exceed 50 years']
  },
  visitDuration: {
    type: Number,
    default: 30, // Default 30 minutes per patient
    min: [10, 'Visit duration must be at least 10 minutes'],
    max: [120, 'Visit duration cannot exceed 120 minutes']
  },
  pmdcNumber: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    trim: true,
    uppercase: true,
    validate: {
      validator: function (v) {
        if (!v) return true; // Optional
        return /^[A-Z0-9-]{6,15}$/.test(v);
      },
      message: 'PMDC number must be 6-15 alphanumeric characters (hyphens allowed)'
    }
  },
  bio: {
    type: String,
    trim: true,
    maxlength: [500, 'Bio cannot exceed 500 characters'],
    validate: {
      validator: function (v) {
        if (this.isNew && (!v || v.trim().length < 150)) {
          return false;
        }
        return true;
      },
      message: 'Doctor bio must be at least 150 characters'
    }
  },
  emergencyService: {
    type: Boolean,
    default: false
  },
  // Live duty flag: doctor is currently accepting urgent/emergency bookings.
  // Only meaningful when emergencyService is true; cleared automatically otherwise.
  emergencyAvailableNow: {
    type: Boolean,
    default: false,
    index: true
  },
  profileImage: {
    type: String,
    trim: true,
    default: null
  },
  verificationDocument: {
    type: {
      type: String,
      enum: ['license', 'pmdc'],
      default: 'license'
    },
    filename: {
      type: String,
      required: false
    },
    path: {
      type: String,
      required: false
    },
    mimetype: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },

  // Clinic Information - Support for multiple clinics
  clinics: [{
    clinicName: {
      type: String,
      trim: true,
      maxlength: [100, 'Clinic name cannot exceed 100 characters']
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [500, 'Consultation fee must be at least 500 PKR'],
      max: [100000, 'Consultation fee cannot exceed 100,000']
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      minlength: [2, 'City must be at least 2 characters']
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true
    },
    coordinates: {
      type: {
        type: String,
        default: 'Point',
        enum: ['Point']
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
        validate: {
          validator: function (v) {
            return v.length === 2 &&
              v[0] >= -180 && v[0] <= 180 &&
              v[1] >= -90 && v[1] <= 90;
          },
          message: 'Invalid coordinates'
        }
      }
    },
    timings: {
      type: Object,
      default: {
        monday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        tuesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        wednesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        thursday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        friday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 1 },
        saturday: { start: '10:00', end: '14:00', isAvailable: true, slotLimit: 1 },
        sunday: { start: '', end: '', isAvailable: false, slotLimit: 1 }
      }
    },
    visitDuration: {
      type: Number,
      default: 20,
      min: [5, 'Visit duration must be at least 5 minutes'],
      max: [60, 'Visit duration cannot exceed 60 minutes']
    },
    isDeleted: {
      type: Boolean,
      default: false
    }
  }],
  // Legacy fields for backward compatibility (deprecated)
  clinicName: {
    type: String,
    trim: true,
    maxlength: [100, 'Clinic name cannot exceed 100 characters']
  },
  consultationFee: {
    type: Number,
    min: [500, 'Consultation fee must be at least 500 PKR'],
    max: [100000, 'Consultation fee cannot exceed 100,000']
  },
  city: {
    type: String,
    trim: true,
    required: false, // Optional - city comes from clinics array for multiple clinics
    validate: {
      validator: function (v) {
        // Only validate minlength if city is provided (not empty)
        if (!v || v.trim().length === 0) return true; // Empty is allowed
        return v.trim().length >= 2;
      },
      message: 'City must be at least 2 characters if provided'
    }
  },
  address: {
    type: String,
    trim: true
  },
  coordinates: {
    type: {
      type: String,
      default: 'Point',
      enum: ['Point']
    },
    coordinates: {
      type: [Number],
      default: [0, 0],
      validate: {
        validator: function (v) {
          return v.length === 2 &&
            v[0] >= -180 && v[0] <= 180 &&
            v[1] >= -90 && v[1] <= 90;
        },
        message: 'Invalid coordinates'
      }
    }
  },

  // Timings (legacy - for backward compatibility)
  timings: {
    type: Object,
    default: {
      monday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 30 },
      tuesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 30 },
      wednesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 30 },
      thursday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 30 },
      friday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: 30 },
      saturday: { start: '10:00', end: '14:00', isAvailable: true, slotLimit: 30 },
      sunday: { start: '', end: '', isAvailable: false, slotLimit: 30 }
    }
  },

  // Account Status
  isVerified: {
    type: Boolean,
    default: false
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  rejectionReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Rejection reason cannot exceed 500 characters']
  },
  // Verification audit trail (who reviewed, when, and any notes)
  verificationNotes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Verification notes cannot exceed 1000 characters']
  },
  verifiedAt: {
    type: Date
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  rejectedAt: {
    type: Date
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  isSuspended: {
    type: Boolean,
    default: false
  },
  suspendedReason: {
    type: String,
    trim: true,
    default: ''
  },

  // Soft Delete Fields
  isDeleted: {
    type: Boolean,
    default: false,
    index: true
  },
  deletedAt: {
    type: Date,
    default: null
  },
  role: {
    type: String,
    default: 'doctor'
  },

  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },

  // Additional fields for tracking
  registrationIP: String,
  userAgent: String,
  termsAccepted: {
    type: Boolean,
    default: false
  },
  // Settings
  settings: {
    emailNotifications: { type: Boolean, default: true },
    appointmentReminders: { type: Boolean, default: true },
    profileVisibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public'
    }
  },
  // OPTIMIZATION: Cached ratings for high-speed discovery
  rating: {
    type: Number,
    default: 0,
    index: true
  },
  numReviews: {
    type: Number,
    default: 0
  },
  // OTP for Password Recovery
  otp: String,
  otpExpiry: Date,
  otpAttempts: { type: Number, default: 0 },
  // Exact send timestamp — the resend cooldown measures from this, not from
  // otpExpiry, because the WhatsApp channel uses the gateway's TTL.
  otpSentAt: Date,
  // 'whatsapp' → OpenWA-OTP owns this code and verifies it; 'email' → we do.
  otpChannel: { type: String, enum: ['email', 'whatsapp', null], default: null },
  // OTP for Clinic Deletion
  clinicDeletionOTP: String,
  clinicDeletionOTPExpiry: Date,
  // Tracks when profile-edit OTP was last verified (backend enforcement)
  profileUpdateVerifiedAt: Date,
  // ADMIN CONTROL: Manually promote doctor to Elite status (Highly Recommended)
  isElite: {
    type: Boolean,
    default: false,
    index: true
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockoutUntil: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function (doc, ret) {
      if (ret.timings) {
        try { ret.timings = normalizeTimings(ret.timings); } catch (e) { console.error('Error normalizing root timings:', e); }
      }
      if (ret.clinics && Array.isArray(ret.clinics)) {
        ret.clinics.forEach(clinic => {
          if (clinic && clinic.timings) {
            try { clinic.timings = normalizeTimings(clinic.timings); } catch (e) { console.error('Error normalizing clinic timings:', e); }
          }
        });
      }
      return ret;
    }
  },
  toObject: {
    virtuals: true,
    transform: function (doc, ret) {
      if (ret.timings) {
        try { ret.timings = normalizeTimings(ret.timings); } catch (e) { console.error('Error normalizing root timings:', e); }
      }
      if (ret.clinics && Array.isArray(ret.clinics)) {
        ret.clinics.forEach(clinic => {
          if (clinic && clinic.timings) {
            try { clinic.timings = normalizeTimings(clinic.timings); } catch (e) { console.error('Error normalizing clinic timings:', e); }
          }
        });
      }
      return ret;
    }
  }
});

// Indexes for better query performance
doctorSchema.index({ coordinates: '2dsphere' });
doctorSchema.index({ verificationStatus: 1 });
doctorSchema.index({ isApproved: 1 });
doctorSchema.index({ city: 1 });
doctorSchema.index({ specialization: 1 });

// Virtual for full name
doctorSchema.virtual('fullName').get(function () {
  return `Dr. ${this.name}`;
});

// Pre-save middleware - combined password hashing and data cleaning
doctorSchema.pre('save', async function () {
  // Normalize phone number
  if (this.phone) {
    this.phone = normalizePhone(this.phone);
  }

  // Clean and format data

  if (this.pmdcNumber) {
    this.pmdcNumber = this.pmdcNumber.trim().toUpperCase();
  }

  // Capitalize name
  if (this.name) {
    this.name = this.name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  // Capitalize city
  if (this.city) {
    this.city = this.city.charAt(0).toUpperCase() + this.city.slice(1).toLowerCase();
  }

  // Update timestamp
  this.updatedAt = Date.now();

  // Sync consultationFee between top-level and first clinic for UI consistency
  const activeClinics = this.clinics ? this.clinics.filter(c => !c.isDeleted) : [];
  if (activeClinics.length > 0) {
    if (this.isModified('consultationFee') && this.consultationFee >= 500) {
      // If top-level fee was updated, sync to first clinic
      this.clinics[0].consultationFee = this.consultationFee;
    } else if (activeClinics[0].consultationFee >= 500) {
      // Otherwise ensure top-level matches first clinic
      this.consultationFee = activeClinics[0].consultationFee;
    }
  }

  // Encrypt PII fields (CNIC, passcode) before saving to database
  if (this.isModified('cnic') && this.cnic) {
    this.cnic = encryptField(this.cnic);
  }
  if (this.isModified('passcode') && this.passcode) {
    this.passcode = encryptField(this.passcode);
  }

  // Hash password if it's modified (only for new documents or when password changes)
  if (this.isModified('password')) {
    try {
      const salt = await bcrypt.genSalt(12);
      this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
      throw error;
    }
  }
});

// Post-init hook: Decrypt CNIC and passcode when loading from database
doctorSchema.post('init', function () {
  if (this.cnic) this.cnic = decryptField(this.cnic);
  if (this.passcode) this.passcode = decryptField(this.passcode);
});

// Method to compare password
doctorSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Password comparison failed');
  }
};

// Method to get safe user object (without sensitive data)
doctorSchema.methods.getSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  if (obj.verificationDocument && obj.verificationDocument.path) {
    delete obj.verificationDocument.path;
  }
  return obj;
};

// Compound indexes for high-throughput queries
doctorSchema.index({ verificationStatus: 1, isApproved: 1, isDeleted: 1, isSuspended: 1, rating: -1 });
doctorSchema.index({ verificationStatus: 1, isApproved: 1, specialization: 1, city: 1 });
doctorSchema.index({ verificationStatus: 1, isApproved: 1, emergencyAvailableNow: -1 });

const Doctor = mongoose.model('Doctor', doctorSchema);

export default Doctor;
