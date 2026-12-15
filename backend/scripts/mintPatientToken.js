/* One-off smoke helper: mint a patient JWT for local endpoint testing. */
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

dotenv.config();

const userId = process.argv[2];
if (!userId) {
  console.error('Usage: node scripts/mintPatientToken.js <userId>');
  process.exit(1);
}

const token = jwt.sign(
  { userId, role: 'patient', jti: randomUUID() },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
);

console.log(token);
