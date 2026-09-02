/**
 * Environment Security & Secrets Hygiene Scanner for DocLink Backend.
 * Validates secret complexity, detects fallback defaults, and prevents starting
 * production with insecure credentials.
 */

const INSECURE_DEFAULTS = [
  'secret',
  '123456',
  'jwt_secret',
  'admin_secret',
  'default_secret',
  'change_me',
  'doclink_secret',
  'supersecret',
  'password'
];

export const validateEnvironmentSecurity = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const jwtSecret = (process.env.JWT_SECRET || '').trim();
  const adminKey = (process.env.ADMIN_SECRET_KEY || process.env.ADMIN_PORTAL_KEY || '').trim();

  const issues = [];

  if (!jwtSecret) {
    issues.push('JWT_SECRET is missing.');
  } else if (INSECURE_DEFAULTS.includes(jwtSecret.toLowerCase()) || jwtSecret.length < 16) {
    issues.push('JWT_SECRET is too weak or uses a default fallback key (must be at least 16 characters).');
  }

  if (isProduction) {
    if (!adminKey || INSECURE_DEFAULTS.includes(adminKey.toLowerCase())) {
      issues.push('ADMIN_SECRET_KEY is missing or weak in production.');
    }
    if (!process.env.MONGODB_URI) {
      issues.push('MONGODB_URI is missing in production.');
    }
    const fieldKey = (process.env.FIELD_ENCRYPTION_KEY || '').trim();
    if (!fieldKey) {
      issues.push('FIELD_ENCRYPTION_KEY is missing in production.');
    } else if (fieldKey.length !== 64 || !/^[0-9a-fA-F]{64}$/.test(fieldKey)) {
      issues.push('FIELD_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).');
    }
  }

  if (issues.length > 0) {
    console.error('\n============================================================');
    console.error(' 🚨 CRITICAL ENVIRONMENT SECURITY WARNINGS 🚨');
    console.error('============================================================');
    issues.forEach((iss, i) => console.error(`  ${i + 1}. ${iss}`));
    console.error('============================================================\n');

    if (isProduction) {
      console.error('FATAL: Refusing to start production server with insecure environment settings.');
      process.exit(1);
    }
  } else {
    console.log('✅ [SECURITY CHECK] Environment variable hygiene check passed.');
  }
};
