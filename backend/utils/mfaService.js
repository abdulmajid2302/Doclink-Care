import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';

authenticator.options = { window: 1 };

const MFA_ISSUER = 'DocLink Admin';

export const generateMfaSecret = () => authenticator.generateSecret();

export const buildOtpAuthUrl = (email, secret) =>
  authenticator.keyuri(String(email).toLowerCase(), MFA_ISSUER, secret);

export const generateQrDataUrl = async (otpauthUrl) =>
  QRCode.toDataURL(otpauthUrl, { margin: 2, width: 220 });

export const verifyTotp = (secret, token) => {
  if (!secret || !token) return false;
  const normalized = String(token).replace(/\s/g, '');
  if (!/^\d{6}$/.test(normalized)) return false;
  return authenticator.verify({ token: normalized, secret });
};

export const generateBackupCodes = (count = 8) =>
  Array.from({ length: count }, () =>
    crypto.randomBytes(4).toString('hex').toUpperCase()
  );

export const hashBackupCodes = async (codes) =>
  Promise.all(codes.map((code) => bcrypt.hash(code, 10)));

export const verifyBackupCode = async (code, hashedCodes = []) => {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return -1;

  for (let i = 0; i < hashedCodes.length; i += 1) {
    const hashed = hashedCodes[i];
    if (!hashed) continue;
    if (await bcrypt.compare(normalized, hashed)) {
      return i;
    }
  }
  return -1;
};

export const signMfaPendingToken = (adminId, email) =>
  jwt.sign(
    {
      userId: String(adminId),
      role: 'admin',
      purpose: 'mfa_pending',
      email: String(email).toLowerCase()
    },
    process.env.JWT_SECRET,
    { expiresIn: '5m', algorithm: 'HS256' }
  );

export const verifyMfaPendingToken = (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  if (decoded.purpose !== 'mfa_pending' || decoded.role !== 'admin' || !decoded.userId) {
    throw new Error('Invalid MFA session');
  }
  return decoded;
};

export const normalizeTotpCode = (code) => String(code || '').replace(/\s/g, '');
