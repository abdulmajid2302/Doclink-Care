import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import AuthSession from '../Models/AuthSession.js';

const parseExpiresInToMs = (expiresIn = '7d') => {
  if (typeof expiresIn === 'number') return expiresIn * 1000;
  const match = String(expiresIn).trim().match(/^(\d+)([smhd])$/i);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(match[1]);
  const unit = match[2].toLowerCase();
  const mult = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return n * (mult[unit] || mult.d);
};

export const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '';
};

export const parseDeviceLabel = (userAgent = '', clientLabel = '') => {
  if (clientLabel && String(clientLabel).trim()) {
    return String(clientLabel).trim().slice(0, 80);
  }
  const ua = String(userAgent || '');
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return 'Android device';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  if (/Linux/i.test(ua)) return 'Linux PC';
  if (/Edg\//i.test(ua)) return 'Edge browser';
  if (/Chrome\//i.test(ua)) return 'Chrome browser';
  if (/Firefox\//i.test(ua)) return 'Firefox browser';
  if (/Safari\//i.test(ua)) return 'Safari browser';
  return 'Web browser';
};

/**
 * Create a tracked session for a newly issued JWT (must include jti).
 */
export const createAuthSession = async (req, token, extras = {}) => {
  try {
    const decoded = jwt.decode(token);
    if (!decoded?.jti || !decoded?.userId || !decoded?.role) return null;

    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
    const expiresAt = decoded.exp
      ? new Date(decoded.exp * 1000)
      : new Date(Date.now() + parseExpiresInToMs(expiresIn));

    const userAgent = req.headers['user-agent'] || '';
    const deviceLabel = parseDeviceLabel(userAgent, extras.deviceLabel || req.body?.deviceLabel);

    const session = await AuthSession.create({
      userId: decoded.userId,
      role: decoded.role,
      jti: decoded.jti,
      deviceLabel,
      userAgent: userAgent.slice(0, 400),
      ip: getClientIp(req),
      lastActiveAt: new Date(),
      expiresAt,
      revokedAt: null
    });

    return session;
  } catch (error) {
    console.error('createAuthSession error:', error.message);
    return null;
  }
};

export const findActiveSessionByJti = async (jti) => {
  if (!jti) return null;
  return AuthSession.findOne({
    jti,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  });
};

export const touchSession = async (jti) => {
  if (!jti) return;
  // Minute precision is enough for the idle timeout and keeps writes cheap.
  const oneMinAgo = new Date(Date.now() - 60 * 1000);
  await AuthSession.updateOne(
    { jti, revokedAt: null, lastActiveAt: { $lt: oneMinAgo } },
    { $set: { lastActiveAt: new Date() } }
  ).catch(() => {});
};

export const revokeSessionByJti = async (jti) => {
  if (!jti) return { modifiedCount: 0 };
  return AuthSession.updateOne(
    { jti, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

export const revokeAllSessionsForUser = async (userId, role, { exceptJti } = {}) => {
  const filter = {
    userId,
    role,
    revokedAt: null
  };
  if (exceptJti) filter.jti = { $ne: exceptJti };
  return AuthSession.updateMany(filter, { $set: { revokedAt: new Date() } });
};

export const listSessionsForUser = async (userId, role, currentJti) => {
  const sessions = await AuthSession.find({
    userId,
    role,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  })
    .sort({ lastActiveAt: -1 })
    .select('deviceLabel ip lastActiveAt createdAt expiresAt jti')
    .lean();

  return sessions.map((s) => ({
    id: s._id.toString(),
    deviceLabel: s.deviceLabel,
    ip: s.ip,
    lastActiveAt: s.lastActiveAt,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    isCurrent: Boolean(currentJti && s.jti === currentJti)
  }));
};

export const revokeSessionByIdForUser = async (sessionId, userId, role) => {
  return AuthSession.updateOne(
    { _id: sessionId, userId, role, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

export const newJti = () => crypto.randomUUID();

/** Sign-out after this long without any request (default 60 minutes). */
export const SESSION_IDLE_MS = Math.max(5, Number(process.env.SESSION_IDLE_MINUTES) || 60) * 60 * 1000;

/** A token older than this is swapped for a fresh one on the next request. */
export const TOKEN_ROTATE_AFTER_MS = Math.max(1, Number(process.env.TOKEN_ROTATE_MINUTES) || 15) * 60 * 1000;

/** Grace period during which the replaced token still works (in-flight requests). */
export const ROTATION_GRACE_MS = 2 * 60 * 1000;

export const isSessionIdle = (session) => {
  const last = session?.lastActiveAt ? new Date(session.lastActiveAt).getTime() : 0;
  return Date.now() - last > SESSION_IDLE_MS;
};

/**
 * Rolling session: replaces an older token with a new one that keeps the
 * same absolute expiry (so the 7-day maximum still holds). Only one request
 * wins the swap; the old token keeps working for a short grace period and
 * then stops, so a copied old token soon becomes useless.
 * Returns the new token, or null when no swap happened.
 */
export const rotateSessionToken = async (req, decoded, session) => {
  if (!decoded?.jti || !decoded.iat || !decoded.exp) return null;
  if (Date.now() - decoded.iat * 1000 < TOKEN_ROTATE_AFTER_MS) return null;
  if (decoded.exp * 1000 - Date.now() < 5 * 60 * 1000) return null; // about to expire anyway

  const claimed = await AuthSession.findOneAndUpdate(
    { _id: session._id, revokedAt: null, rotatedAt: null },
    { $set: { rotatedAt: new Date(), expiresAt: new Date(Date.now() + ROTATION_GRACE_MS) } },
    { returnDocument: 'after' }
  );
  if (!claimed) return null;

  const { iat, exp, jti, nbf, ...claims } = decoded;
  const nextJti = newJti();
  const token = jwt.sign({ ...claims, jti: nextJti, exp }, process.env.JWT_SECRET, { algorithm: 'HS256' });
  await AuthSession.create({
    userId: session.userId,
    role: session.role,
    jti: nextJti,
    deviceLabel: session.deviceLabel,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 400),
    ip: getClientIp(req),
    lastActiveAt: new Date(),
    expiresAt: new Date(exp * 1000),
    revokedAt: null
  });
  return token;
};
