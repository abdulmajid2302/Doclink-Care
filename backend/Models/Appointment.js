import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient ID is required'],
    index: true
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: [true, 'Doctor ID is required'],
    index: true
  },
  patientName: {
    type: String,
    required: true,
    trim: true
  },
  patientEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  patientPhone: {
    type: String,
    required: false,
    trim: true,
    default: ''
  },
  doctorName: {
    type: String,
    required: true,
    trim: true
  },
  specialization: {
    type: String,
    required: true,
    trim: true
  },
  consultationFee: {
    type: Number,
    required: true,
    min: 0
  },
  appointmentDate: {
    type: Date,
    required: false // Can be set later by doctor
  },
  appointmentTime: {
    type: String,
    required: false // Can be set later by doctor
  },
  preferredDate: {
    type: Date,
    required: false
  },
  preferredTime: {
    type: String,
    required: false
  },
  duration: {
    type: Number,
    default: 30
  },
  clinicName: {
    type: String,
    trim: true,
    default: 'Main Clinic'
  },
  city: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending',
    index: true
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  cancellationReason: {
    type: String,
    trim: true
  },
  cancelledBy: {
    type: String,
    enum: ['patient', 'doctor', 'admin']
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  isDeletedByDoctor: {
    type: Boolean,
    default: false,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  confirmedAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  prescription: {
    symptoms: String,
    diagnosis: String,
    medicines: [{
      name: String,
      dosage: String,
      duration: String,
      timing: String
    }],
    additionalNotes: String,
    prescribedAt: Date
  },
  isReviewed: {
    type: Boolean,
    default: false
  },
  bookedVia: {
    type: String,
    enum: ['patient', 'clinic_assistant', 'doctor'],
    default: 'patient'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
appointmentSchema.index({ patientId: 1, status: 1 });
appointmentSchema.index({ doctorId: 1, status: 1 });
appointmentSchema.index({ createdAt: -1 });

// Pre-save middleware to update updatedAt
appointmentSchema.pre('save', function () {
  this.updatedAt = Date.now();
});

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;

