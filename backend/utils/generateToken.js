import jwt from 'jsonwebtoken';
import { newJti } from './sessionService.js';

/**
 * Generate JWT token for authenticated user
 * @param {Object} res - Express response object (unused, kept for compatibility)
 * @param {String} userId - User's database ID
 * @param {String} role - User's role (admin, doctor, patient, assistant)
 * @returns {String} JWT token (includes jti for session tracking)
 */
const generateToken = (res, userId, role) => {
  const jti = newJti();
  const token = jwt.sign(
    { userId, role, jti },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '30d'
    }
  );

  return token;
};

export default generateToken;
