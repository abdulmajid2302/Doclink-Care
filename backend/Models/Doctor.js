import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const doctorSchema = new mongoose.Schema({
  // Personal Information
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters']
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
    min: 0
  },
  pmdcNumber: {
    type: String,
    required: false, // Optional - doctor can provide PMDC number OR license file
    unique: true,
    sparse: true, // Allow multiple null values
    trim: true,
    uppercase: true
  },
  bio: {
    type: String,
    trim: true
  },
  verificationDocument: {
    type: {
      type: String,
      enum: ['license', 'pmdc'],
      default: 'license'
    },
    filename: {
      type: String,
      required: false // Optional - doctor can provide PMDC number instead
    },
    path: {
      type: String,
      required: false // Optional - doctor can provide PMDC number instead
    },
    mimetype: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },
  
  // Clinic Information
  clinicName: String,
  consultationFee: {
    type: Number,
    required: [true, 'Consultation fee is required'],
    min: 0
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true
  },
  coordinates: {
    type: {
      type: String,
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  },
  
  // Timings (simple object)
  timings: {
    type: Object,
    default: {
      monday: { start: '09:00', end: '17:00', isAvailable: true },
      tuesday: { start: '09:00', end: '17:00', isAvailable: true },
      wednesday: { start: '09:00', end: '17:00', isAvailable: true },
      thursday: { start: '09:00', end: '17:00', isAvailable: true },
      friday: { start: '09:00', end: '17:00', isAvailable: true },
      saturday: { start: '10:00', end: '14:00', isAvailable: true },
      sunday: { start: '', end: '', isAvailable: false }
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
  rejectionReason: String,
  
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
  timestamps: true
});

// 🔥 FIXED: Proper password hashing middleware (async style without next)
doctorSchema.pre('save', async function() {
  // Only hash password if it's modified (or new)
  if (!this.isModified('password')) {
    return;
  }
  
  // Hash the password
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// 🔥 FIXED: Update timestamp middleware
doctorSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

// Compare password method
doctorSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const Doctor = mongoose.model('Doctor', doctorSchema);

export default Doctor;