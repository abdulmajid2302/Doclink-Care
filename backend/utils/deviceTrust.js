import crypto from 'crypto';
import TrustedDevice from '../Models/TrustedDevice.js';
import DeviceChallenge from '../Models/DeviceChallenge.js';
import { sendDeviceCodeEmail, sendNewDeviceAlertEmail } from '../config/emailService.js';
import { getClientIp, parseDeviceLabel } from './sessionService.js';
import { recordAudit } from './auditLog.js';

/**
 * New-device verification ("bank style"): a correct password on a device the
 * account has never confirmed does not create a session. Instead a 6-digit
 * code goes to the account's email; the session starts only after the code
 * is entered, and the owner gets an alert naming the new device.
 */

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const TRUST_DAYS = 90;

export const isDeviceVerificationEnabled = () => {
  const flag = String(process.env.DEVICE_VERIFICATION || '').toLowerCase();
  if (flag === 'off') return false;
  if (flag === 'force') return true;
  return process.env.NODE_ENV !== 'test';
};

// Swappable in tests so no real email is sent.
let mailer = { code: sendDeviceCodeEmail, alert: sendNewDeviceAlertEmail };
export const setDeviceMailer = (overrides) => {
  mailer = { ...mailer, ...overrides };
};

const pepper = () => process.env.DEVICE_TRUST_SECRET || process.env.JWT_SECRET || '';

const hmac = (value) => crypto.createHmac('sha256', pepper()).update(String(value)).digest('hex');

/** Keyed hash binding a client device ID to one account. */
export const hashDevice = (deviceId, userId, role) => hmac(`device:${role}:${userId}:${deviceId}`);

const hashCode = (challengeId, code) => hmac(`code:${challengeId}:${code}`);

/** A client-generated random device ID (16–128 safe characters), or ''. */
export const readDeviceId = (req) => {
  const raw = String(req.body?.deviceId || req.headers['x-device-id'] || '').trim();
  return /^[A-Za-z0-9_-]{16,128}$/.test(raw) ? raw : '';
};

export const maskEmail = (email = '') =>
  String(email).replace(/^(.{2})(.*)(@.*)$/, (_, a, b, c) => a + '*'.repeat(Math.max(b.length, 1)) + c);

const timingSafeEqualHex = (a, b) => {
  const x = Buffer.from(String(a), 'hex');
  const y = Buffer.from(String(b), 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/**
 * Returns true when this device is trusted for the account (sign-in may
 * finish). Otherwise sends the emailed code, answers the request with the
 * challenge, and returns false.
 */
export const requireTrustedDevice = async (req, res, { user, role, email, name }) => {
  if (!isDeviceVerificationEnabled()) return true;

  const deviceId = readDeviceId(req);
  const deviceLabel = parseDeviceLabel(req.headers['user-agent'] || '', req.body?.deviceLabel);

  if (deviceId) {
    const deviceHash = hashDevice(deviceId, user._id, role);
    const trusted = await TrustedDevice.findOne({ userId: user._id, role, deviceHash, expiresAt: { $gt: new Date() } });
    if (trusted) {
      trusted.lastUsedAt = new Date();
      trusted.lastIp = getClientIp(req);
      trusted.expiresAt = new Date(Date.now() + TRUST_DAYS * 86400000);
      await trusted.save();
      return true;
    }
  }

  const challengeId = crypto.randomBytes(24).toString('hex');
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  // Without a device ID the device can never be remembered, but the code is
  // still required (an old client cannot skip the check).
  const deviceHash = hashDevice(deviceId || `none:${challengeId}`, user._id, role);

  await DeviceChallenge.create({
    challengeId,
    userId: user._id,
    role,
    deviceHash,
    deviceLabel,
    rememberDevice: Boolean(deviceId),
    email,
    codeHash: hashCode(challengeId, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS)
  });

  const sent = await mailer.code(email, name || 'there', code, deviceLabel);
  if (!sent?.success) {
    await DeviceChallenge.deleteOne({ challengeId });
    res.status(503).json({
      success: false,
      message: 'We could not send your sign-in code by email. Please try again in a few minutes.'
    });
    return false;
  }

  await recordAudit({ action: `${role}.login.device_challenge`, actorId: user._id, actorRole: role, actorEmail: email, req, metadata: { deviceLabel } });

  res.status(200).json({
    success: true,
    requiresDeviceVerification: true,
    challengeId,
    maskedEmail: maskEmail(email),
    expiresInSeconds: CODE_TTL_MS / 1000,
    message: `New device. We sent a 6-digit code to ${maskEmail(email)}.`
  });
  return false;
};

/**
 * Checks a code. Returns `{ challenge }` when accepted (the device becomes
 * trusted and the owner is alerted), or `{ status, message }` to send back.
 */
export const confirmDeviceChallenge = async (req, challengeId, code) => {
  const id = String(challengeId || '').trim();
  const digits = String(code || '').trim();
  if (!/^[a-f0-9]{48}$/.test(id) || !/^\d{6}$/.test(digits)) {
    return { status: 400, message: 'Enter the 6-digit code from your email.' };
  }

  const challenge = await DeviceChallenge.findOne({ challengeId: id });
  if (!challenge || challenge.consumedAt || challenge.expiresAt <= new Date()) {
    return { status: 410, message: 'This code has expired. Please sign in again.' };
  }
  if (challenge.attempts >= MAX_ATTEMPTS) {
    return { status: 429, message: 'Too many wrong codes. Please sign in again.' };
  }

  if (!timingSafeEqualHex(challenge.codeHash, hashCode(id, digits))) {
    challenge.attempts += 1;
    await challenge.save();
    const left = MAX_ATTEMPTS - challenge.attempts;
    return {
      status: 401,
      message: left > 0 ? `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong codes. Please sign in again.'
    };
  }

  // Single use, even under concurrent requests.
  const claimed = await DeviceChallenge.findOneAndUpdate(
    { _id: challenge._id, consumedAt: null },
    { $set: { consumedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!claimed) return { status: 410, message: 'This code was already used. Please sign in again.' };

  if (challenge.rememberDevice) {
    await TrustedDevice.findOneAndUpdate(
      { userId: challenge.userId, role: challenge.role, deviceHash: challenge.deviceHash },
      {
        $set: {
          deviceLabel: challenge.deviceLabel,
          lastIp: getClientIp(req),
          lastUsedAt: new Date(),
          expiresAt: new Date(Date.now() + TRUST_DAYS * 86400000)
        }
      },
      { upsert: true }
    );
  }

  Promise.resolve(mailer.alert(challenge.email, challenge.deviceLabel, getClientIp(req), new Date())).catch(() => {});
  return { challenge };
};

/** Sends a fresh code for a pending challenge (cooldown + cap). */
export const resendDeviceChallenge = async (challengeId, nameLookup) => {
  const challenge = await DeviceChallenge.findOne({ challengeId: String(challengeId || '') });
  if (!challenge || challenge.consumedAt || challenge.expiresAt <= new Date()) {
    return { status: 410, message: 'This sign-in has expired. Please sign in again.' };
  }
  if (challenge.sentCount >= MAX_SENDS) {
    return { status: 429, message: 'Too many codes sent. Please sign in again later.' };
  }
  const wait = RESEND_COOLDOWN_MS - (Date.now() - challenge.lastSentAt.getTime());
  if (wait > 0) {
    return { status: 429, message: `Please wait ${Math.ceil(wait / 1000)} seconds before asking for a new code.` };
  }
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  challenge.codeHash = hashCode(challenge.challengeId, code);
  challenge.attempts = 0;
  challenge.sentCount += 1;
  challenge.lastSentAt = new Date();
  challenge.expiresAt = new Date(Date.now() + CODE_TTL_MS);
  await challenge.save();
  const name = (await nameLookup?.(challenge)) || 'there';
  const sent = await mailer.code(challenge.email, name, code, challenge.deviceLabel);
  if (!sent?.success) return { status: 503, message: 'We could not send the code. Please try again shortly.' };
  return { status: 200, message: `A new code was sent to ${maskEmail(challenge.email)}.` };
};
