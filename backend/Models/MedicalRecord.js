import mongoose from 'mongoose';

/**
 * MedicalRecord — one entry in a patient's Personal Medical Data Passport.
 *
 * The original uploaded file is always preserved (file.url) so its authenticity
 * can be checked; AI-extracted structured data lives in `extracted` and never
 * silently replaces the original document.
 */
const extractedFieldSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 200 },
    value: { type: String, trim: true, maxlength: 200 },
    unit: { type: String, trim: true, maxlength: 50 },
    referenceRange: { type: String, trim: true, maxlength: 100 },
    flag: {
      type: String,
      enum: ['normal', 'low', 'high', 'critical', 'unknown'],
      default: 'unknown'
    }
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['lab', 'prescription', 'radiology', 'consultation', 'referral', 'vaccination', 'document'],
      default: 'document',
      index: true
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    recordDate: { type: Date, default: Date.now, index: true },
    source: { type: String, trim: true, maxlength: 200 },
    file: {
      url: { type: String, trim: true },
      filename: { type: String, trim: true },
      originalName: { type: String, trim: true, maxlength: 300 },
      mimeType: { type: String, trim: true },
      size: { type: Number, default: 0 }
    },
    extracted: {
      summary: { type: String, trim: true, maxlength: 4000 },
      fields: { type: [extractedFieldSchema], default: [] },
      status: {
        type: String,
        enum: ['none', 'pending', 'partial', 'complete', 'failed'],
        default: 'none'
      },
      extractedAt: { type: Date },
      model: { type: String, trim: true }
    },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

medicalRecordSchema.index({ patientId: 1, recordDate: -1 });

export default mongoose.model('MedicalRecord', medicalRecordSchema);
