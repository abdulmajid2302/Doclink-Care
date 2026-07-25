/**
 * Reset admin MFA so you can sign in with password only.
 *
 * Usage:
 *   node scripts/resetAdminMfa.js
 *   node scripts/resetAdminMfa.js admin@yourdomain.com
 */
import '../loadEnv.js';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Admin from '../Models/Admin.js';

const emailArg = process.argv[2]?.toLowerCase().trim();

const resetAdminMfa = async () => {
  await connectDB();

  const filter = emailArg ? { email: emailArg } : {};
  const admins = await Admin.find(filter).select('email name mfaEnabled');

  if (!admins.length) {
    console.error(emailArg ? `No admin found for email: ${emailArg}` : 'No admin accounts found.');
    process.exit(1);
  }

  console.log('Found admin(s):');
  admins.forEach((a) => {
    console.log(`  - ${a.email} (${a.name}) mfaEnabled=${Boolean(a.mfaEnabled)}`);
  });

  const result = await Admin.updateMany(filter, {
    $set: { mfaEnabled: false },
    $unset: {
      mfaSecret: '',
      mfaPendingSecret: '',
      mfaBackupCodes: ''
    }
  });

  console.log(`\n✅ MFA reset for ${result.modifiedCount} admin account(s).`);
  console.log('You can now sign in with email + password only.');
  console.log('Then go to Security to set up 2FA again with a fresh QR code.\n');
};

resetAdminMfa()
  .catch((err) => {
    console.error('Reset failed:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
