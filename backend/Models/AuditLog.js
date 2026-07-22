import mongoose from 'mongoose';

/**
 * Append-only security audit log (#187/#188).
 *
 * Records sensitive events (logins, password resets, role/verification changes,
 * suspensions, admin actions). Records are immutable: model-level guards reject
 * any attempt to update or delete an existing entry, so the trail cannot be
 * tampered with through the ordinary application code paths.
 */
const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      index: true
    },
    // Whether the audited action succeeded (e.g. login success vs failure).
    success: {
      type: Boolean,
      default: true,
      index: true
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true
    },
    actorRole: {
      type: String,
      index: true
    },
    actorEmail: {
      type: String,
      trim: true,
      lowercase: true
    },
    // The entity affected by the action (e.g. 'Doctor', 'Appointment').
    targetType: {
      type: String
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true
    },
    ip: {
      type: String
    },
    userAgent: {
      type: String
    },
    // Non-sensitive contextual details only (never passwords/OTPs/tokens).
    metadata: {
      type: mongoose.Schema.Types.Mixed
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

auditLogSchema.index({ createdAt: -1 });

// --- Immutability guards: block updates and deletes at the model layer ---
// Mongoose 9: pre middleware no longer receives next(); throw instead.
const blockMutation = function blockMutation() {
  throw new Error('Audit log records are immutable and cannot be modified or deleted.');
};

auditLogSchema.pre('findOneAndUpdate', blockMutation);
auditLogSchema.pre('updateOne', blockMutation);
auditLogSchema.pre('updateMany', blockMutation);
auditLogSchema.pre('findOneAndDelete', blockMutation);
auditLogSchema.pre('findOneAndRemove', blockMutation);
auditLogSchema.pre('deleteOne', blockMutation);
auditLogSchema.pre('deleteMany', blockMutation);

// Prevent re-saving (updating) an already-persisted document.
auditLogSchema.pre('save', function preventResave() {
  if (!this.isNew) {
    throw new Error('Audit log records are immutable and cannot be modified.');
  }
});

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
