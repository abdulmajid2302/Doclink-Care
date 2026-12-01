import mongoose from 'mongoose';

const authSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'admin', 'assistant'],
      required: true,
      index: true
    },
    jti: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    deviceLabel: {
      type: String,
      default: 'Web browser'
    },
    userAgent: {
      type: String,
      default: ''
    },
    ip: {
      type: String,
      default: ''
    },
    lastActiveAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true
    },
    revokedAt: {
      type: Date,
      default: null,
      index: true
    },
    // Set when this token was swapped for a newer one (rolling session).
    rotatedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

authSessionSchema.index({ userId: 1, role: 1, revokedAt: 1 });

const AuthSession = mongoose.model('AuthSession', authSessionSchema);
export default AuthSession;
