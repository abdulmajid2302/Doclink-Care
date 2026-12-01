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
  },
  // Patient marked this booking as urgent (doctor must be on emergency duty).
  // Used only for priority display/sorting — does not bypass slot capacity.
  isUrgent: {
    type: Boolean,
    default: false,
    index: true
  },
  // Deterministic identifier of the reserved slot. Set only while the
  // appointment actively holds the slot (pending/confirmed); null otherwise.
  // A partial unique index on this field is the atomic guard against two
  // patients booking the same doctor/date/time (slot capacity is 1).
  slotKey: {
    type: String,
    default: null
  },
  // Live clinic queue (walk-ins and online bookings in one line). Set when
  // the patient is checked in at the clinic; null until then.
  queue: {
    // Calendar day of the queue in Pakistan time, YYYY-MM-DD.
    date: { type: String, default: null },
    // Token number shown to the patient, unique per doctor + clinic + day.
    token: { type: Number, default: null },
    status: {
      type: String,
      enum: ['waiting', 'called', 'in_consultation', 'done', 'no_show', 'skipped', null],
      default: null
    },
    // 1 = urgent (served before normal entries); 0 = normal.
    priority: { type: Number, default: 0 },
    checkedInAt: { type: Date, default: null },
    calledAt: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null }
  }
}, {
  timestamps: true
});

// Statuses that actively occupy a slot.
const SLOT_HOLDING_STATUSES = ['pending', 'confirmed'];

// Build the deterministic slot key for an appointment, or null when it does
// not hold a slot (inactive status, or missing date/time).
export const buildSlotKey = ({ doctorId, status, preferredDate, preferredTime, clinicName }) => {
  if (!SLOT_HOLDING_STATUSES.includes(status)) return null;
  if (!doctorId || !preferredDate || !preferredTime) return null;

  const date = preferredDate instanceof Date ? preferredDate : new Date(preferredDate);
  if (Number.isNaN(date.getTime())) return null;

  const dateKey = date.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
  const timeKey = String(preferredTime).trim().replace(/\s+/g, ' ').toLowerCase();
  const clinicKey = String(clinicName || 'Main Clinic').trim().toLowerCase();

  return `${doctorId}|${dateKey}|${timeKey}|${clinicKey}`;
};

// Indexes for better query performance
appointmentSchema.index({ patientId: 1, status: 1 });
appointmentSchema.index({ doctorId: 1, status: 1 });
appointmentSchema.index({ createdAt: -1 });

// Atomic double-booking guard: only enforced while slotKey is a string
// (i.e. the appointment is actively holding a slot).
appointmentSchema.index(
  { slotKey: 1 },
  { unique: true, partialFilterExpression: { slotKey: { $type: 'string' } } }
);

// Fast lookups for a doctor's queue on a given day.
appointmentSchema.index({ doctorId: 1, 'queue.date': 1, 'queue.status': 1 });

const ACTIVE_QUEUE_STATUSES = ['waiting', 'called', 'in_consultation'];

// Keep updatedAt fresh and recompute the slot reservation from current state.
appointmentSchema.pre('save', function () {
  this.updatedAt = Date.now();

  // A completed or cancelled appointment leaves the live queue on its own, so
  // the existing doctor/assistant status actions keep the queue correct.
  if (this.isModified('status') && this.queue && ACTIVE_QUEUE_STATUSES.includes(this.queue.status)) {
    if (this.status === 'completed') {
      this.queue.status = 'done';
      this.queue.endedAt = new Date();
      if (!this.queue.startedAt) this.queue.startedAt = this.queue.calledAt || this.queue.endedAt;
    } else if (this.status === 'cancelled') {
      this.queue.status = 'skipped';
      this.queue.endedAt = new Date();
    }
  }

  this.slotKey = buildSlotKey({
    doctorId: this.doctorId,
    status: this.status,
    preferredDate: this.preferredDate,
    preferredTime: this.preferredTime,
    clinicName: this.clinicName
  });
});

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;

