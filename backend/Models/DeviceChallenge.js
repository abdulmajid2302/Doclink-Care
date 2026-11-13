import mongoose from 'mongoose';

/**
 * A pending sign-in from an unknown device: the password was right, and a
 * 6-digit code was emailed. No session exists until the code is confirmed.
 */
const deviceChallengeSchema = new mongoose.Schema(
  {
    challengeId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    role: { type: String, enum: ['patient', 'doctor', 'assistant'], required: true },
    deviceHash: { type: String, required: true },
    deviceLabel: { type: String, default: 'Unknown device' },
    // False when the client sent no device ID: the code is still required,
    // but there is nothing to remember.
    rememberDevice: { type: Boolean, default: true },
    email: { type: String, required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    sentCount: { type: Number, default: 1 },
    lastSentAt: { type: Date, default: Date.now },
    consumedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

// Purge an hour after expiry.
deviceChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

export default mongoose.model('DeviceChallenge', deviceChallengeSchema);
