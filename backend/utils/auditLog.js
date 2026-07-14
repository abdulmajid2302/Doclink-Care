import AuditLog from '../Models/AuditLog.js';

/**
 * Extract non-sensitive request context (IP + user agent) for an audit entry.
 * Never include headers that may carry credentials.
 */
export const getRequestContext = (req = {}) => ({
  ip:
    (req.headers?.['x-forwarded-for']?.split(',')[0]?.trim()) ||
    req.ip ||
    req.socket?.remoteAddress ||
    undefined,
  userAgent: req.headers?.['user-agent'] || undefined
});

/**
 * Record a security audit event. This is best-effort: failures are logged but
 * never thrown, so audit logging can never break the primary request flow.
 *
 * Do NOT pass passwords, OTPs, tokens, or full medical records in `metadata`.
 */
export const recordAudit = async ({
  action,
  success = true,
  actorId,
  actorRole,
  actorEmail,
  targetType,
  targetId,
  req,
  metadata
} = {}) => {
  try {
    if (!action) return;
    const ctx = req ? getRequestContext(req) : {};
    await AuditLog.create({
      action,
      success,
      actorId,
      actorRole,
      actorEmail: actorEmail ? String(actorEmail).toLowerCase().trim() : undefined,
      targetType,
      targetId,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
      metadata
    });
  } catch (err) {
    console.error('[AUDIT] Failed to record audit event:', err.message);
  }
};

export default recordAudit;
