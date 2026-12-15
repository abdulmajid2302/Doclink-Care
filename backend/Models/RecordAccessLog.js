import mongoose from 'mongoose';

/**
 * RecordAccessLog — medical access audit trail shown to the patient:
 * which doctor accessed which records, what they did and when.
 */
const recordAccessLogSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true
    },
    recordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalRecord',
      default: null
    },
    action: {
      type: String,
      enum: ['list', 'view', 'download'],
      required: true
    },
    consentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DataConsent',
      default: null
    },
    ip: { type: String, trim: true },
    userAgent: { type: String, trim: true, maxlength: 300 }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

recordAccessLogSchema.index({ patientId: 1, createdAt: -1 });

export default mongoose.model('RecordAccessLog', recordAccessLogSchema);
