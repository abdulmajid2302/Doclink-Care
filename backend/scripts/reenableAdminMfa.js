/** Re-enable MFA login prompt when mfaSecret exists but mfaEnabled was turned off. */
import '../loadEnv.js';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Admin from '../Models/Admin.js';

const emailArg = process.argv[2]?.toLowerCase().trim();

await connectDB();
const filter = emailArg ? { email: emailArg } : { mfaSecret: { $exists: true, $nin: [null, ''] } };
const admins = await Admin.find(filter).select('+mfaSecret email mfaEnabled');

if (!admins.length) {
  console.error('No admin with mfaSecret found. Enable MFA from Security page first.');
  process.exit(1);
}

for (const admin of admins) {
  if (!admin.mfaSecret) continue;
  admin.mfaEnabled = true;
  await admin.save();
  console.log(`✅ MFA re-enabled for ${admin.email}`);
}

await mongoose.connection.close();
process.exit(0);
