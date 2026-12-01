import mongoose from 'mongoose';

/**
 * Hands out token numbers for the live clinic queue: one counter per doctor,
 * clinic and day, incremented atomically so two assistants checking patients
 * in at the same moment never get the same token.
 */
const queueCounterSchema = new mongoose.Schema({
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  clinicKey: { type: String, required: true },
  date: { type: String, required: true }, // YYYY-MM-DD, Pakistan time
  seq: { type: Number, default: 0 }
}, { timestamps: true });

queueCounterSchema.index({ doctorId: 1, clinicKey: 1, date: 1 }, { unique: true });

const QueueCounter = mongoose.model('QueueCounter', queueCounterSchema);

export default QueueCounter;
