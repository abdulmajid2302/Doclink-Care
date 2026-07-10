import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import AuthSession from '../Models/AuthSession.js';

const parseExpiresInToMs = (expiresIn = '30d') => {
  if (typeof expiresIn === 'number') return expiresIn * 1000;
  const match = String(expiresIn).trim().match(/^(\d+)([smhd])$/i);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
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

    const expiresIn = process.env.JWT_EXPIRES_IN || '30d';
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
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
  await AuthSession.updateOne(
    { jti, revokedAt: null, lastActiveAt: { $lt: fiveMinAgo } },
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
