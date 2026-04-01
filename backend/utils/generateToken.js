import jwt from 'jsonwebtoken';

/**
 * Generate JWT token for authenticated user
 * @param {Object} res - Express response object (unused, kept for compatibility)
 * @param {String} userId - User's database ID
 * @param {String} role - User's role (admin, doctor, patient)
 * @returns {String} JWT token
 */
const generateToken = (res, userId, role) => {
    const token = jwt.sign(
        { userId, role },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '30d',
        }
    );

    return token;
};

export default generateToken;
