import mongoose from 'mongoose';

/**
 * A device that has passed the emailed new-device check for one account.
 * Only a keyed hash of the device ID is stored, never the ID itself.
 */
const trustedDeviceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    role: { type: String, enum: ['patient', 'doctor', 'assistant'], required: true },
    deviceHash: { type: String, required: true },
    deviceLabel: { type: String, default: 'Unknown device' },
    lastIp: { type: String, default: '' },
    lastUsedAt: { type: Date, default: Date.now },
    // Trust lapses after a long time unused; the device must verify again.
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

trustedDeviceSchema.index({ userId: 1, role: 1, deviceHash: 1 }, { unique: true });
trustedDeviceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('TrustedDevice', trustedDeviceSchema);
