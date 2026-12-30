import mongoose from 'mongoose';

/**
 * DataConsent — patient-controlled access to Medical Data Passport records.
 *
 * A doctor requests access with a set of scopes; the patient approves or
 * declines. Approval creates an active grant that the patient can revoke at
 * any time. Only one live (pending/approved) consent per patient–doctor pair
 * is allowed — enforced in the controller.
 */
const dataConsentSchema = new mongoose.Schema(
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
    scopes: [
      {
        type: String,
        enum: ['lab', 'prescription', 'radiology', 'consultation', 'referral', 'vaccination', 'document', 'all']
      }
    ],
    // Optional exact record IDs when the patient shares specific file(s) only.
    // Empty = scope-based access across the selected record types.
    recordIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MedicalRecord'
      }
    ],
    reason: { type: String, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'denied', 'revoked'],
      default: 'pending',
      index: true
    },
    requestedBy: { type: String, enum: ['doctor', 'patient'], default: 'doctor' },
    decidedAt: { type: Date },
    revokedAt: { type: Date }
  },
  { timestamps: true }
);

export default mongoose.model('DataConsent', dataConsentSchema);
