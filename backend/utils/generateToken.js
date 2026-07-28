import jwt from 'jsonwebtoken';
import { newJti } from './sessionService.js';
import { setAuthCookies } from './authCookies.js';

/**
 * Generate JWT token for authenticated user and set HttpOnly auth cookie.
 * @param {Object} res - Express response object
 * @param {String} userId - User's database ID
 * @param {String} role - User's role (admin, doctor, patient, assistant)
 * @returns {String} JWT token (includes jti for session tracking)
 */
const generateToken = (res, userId, role, extraClaims = {}) => {
  const jti = newJti();
  const token = jwt.sign(
    { userId: String(userId), role, jti, ...extraClaims },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      algorithm: 'HS256'
    }
  );

  if (res && typeof res.cookie === 'function') {
    setAuthCookies(res, token);
  }

  return token;
};

export default generateToken;
