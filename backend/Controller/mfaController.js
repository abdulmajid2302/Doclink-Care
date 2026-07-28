import Admin from '../Models/Admin.js';
import generateToken from '../utils/generateToken.js';
import { createAuthSession, revokeAllSessionsForUser } from '../utils/sessionService.js';
import { recordAudit } from '../utils/auditLog.js';
import {
  buildOtpAuthUrl,
  generateBackupCodes,
  generateMfaSecret,
  generateQrDataUrl,
  hashBackupCodes,
  normalizeSecret,
  normalizeTotpCode,
  signMfaPendingToken,
  verifyBackupCode,
  verifyMfaPendingToken,
  verifyTotp
} from '../utils/mfaService.js';

const completeAdminLogin = async (req, res, adminUser, actorEmail) => {
  const token = generateToken(res, adminUser._id, 'admin', { mfaVerified: true });
  await createAuthSession(req, token);
  await recordAudit({
    action: 'admin.login.success',
    actorId: adminUser._id,
    actorRole: 'admin',
    actorEmail,
    req
  });

  return res.json({
    success: true,
    message: 'Admin login successful',
    token,
    data: {
      _id: adminUser._id,
      name: adminUser.name,
      role: adminUser.role,
      email: adminUser.email,
      mfaEnabled: Boolean(adminUser.mfaEnabled)
    }
  });
};

/** GET /mfa/status — whether MFA is enabled for the logged-in admin */
export const getMfaStatus = async (req, res) => {
  try {
    const admin = await Admin.findById(req.user._id).select('mfaEnabled email name');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    return res.json({
      success: true,
      data: {
        mfaEnabled: Boolean(admin.mfaEnabled),
        email: admin.email,
        name: admin.name
      }
    });
  } catch (error) {
    console.error('Get MFA status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch MFA status' });
  }
};

/** POST /mfa/setup — start TOTP enrollment (returns QR + manual key) */
export const setupMfa = async (req, res) => {
  try {
    const admin = await Admin.findById(req.user._id).select('mfaEnabled +mfaSecret +mfaPendingSecret');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }
    if (admin.mfaEnabled) {
      return res.status(400).json({ success: false, message: 'Two-factor authentication is already enabled' });
    }

    const secret = generateMfaSecret();
    admin.mfaPendingSecret = normalizeSecret(secret);
    await admin.save();

    const otpauthUrl = buildOtpAuthUrl(admin.email, secret);
    const qrCodeDataUrl = await generateQrDataUrl(otpauthUrl);

    return res.json({
      success: true,
      message: 'Scan the QR code with your authenticator app, then enter the 6-digit code to confirm.',
      data: {
        qrCodeDataUrl,
        manualEntryKey: secret
      }
    });
  } catch (error) {
    console.error('MFA setup error:', error);
    return res.status(500).json({ success: false, message: 'Failed to start MFA setup' });
  }
};

/** POST /mfa/verify-setup — confirm first TOTP code and enable MFA */
export const verifyMfaSetup = async (req, res) => {
  try {
    const code = normalizeTotpCode(req.body?.code);
    const manualSecret = normalizeSecret(req.body?.mfaSecret);
    if (!code) {
      return res.status(400).json({ success: false, message: 'Enter the 6-digit authenticator code' });
    }

    const admin = await Admin.findById(req.user._id).select('mfaEnabled +mfaPendingSecret +mfaSecret +mfaBackupCodes');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }
    if (admin.mfaEnabled) {
      return res.status(400).json({ success: false, message: 'Two-factor authentication is already enabled' });
    }

    const secretToVerify = manualSecret || admin.mfaPendingSecret;
    if (!secretToVerify) {
      return res.status(400).json({
        success: false,
        message: 'MFA setup was not started. Click Enable 2FA first.'
      });
    }

    if (!verifyTotp(secretToVerify, code)) {
      await recordAudit({
        action: 'admin.mfa.setup.failed',
        success: false,
        actorId: admin._id,
        actorRole: 'admin',
        actorEmail: admin.email,
        req,
        metadata: { reason: 'invalid_code' }
      });
      return res.status(400).json({
        success: false,
        message: 'Invalid authenticator code. Use the latest 6-digit code and ensure your phone time is set to automatic.'
      });
    }

    const backupCodes = generateBackupCodes();
    const hashedBackupCodes = await hashBackupCodes(backupCodes);

    admin.mfaSecret = secretToVerify;
    admin.mfaPendingSecret = undefined;
    admin.mfaEnabled = true;
    admin.mfaBackupCodes = hashedBackupCodes;
    await admin.save();
    await revokeAllSessionsForUser(admin._id, 'admin');

    await recordAudit({
      action: 'admin.mfa.enabled',
      actorId: admin._id,
      actorRole: 'admin',
      actorEmail: admin.email,
      req
    });

    return res.json({
      success: true,
      message: 'Two-factor authentication enabled. Save your backup codes — they will not be shown again.',
      data: { backupCodes }
    });
  } catch (error) {
    console.error('MFA verify-setup error:', error);
    return res.status(500).json({ success: false, message: 'Failed to enable MFA' });
  }
};

/** POST /mfa/verify-login — second step after password (public, uses mfaToken) */
export const verifyMfaLogin = async (req, res) => {
  try {
    const { mfaToken } = req.body || {};
    const totpCode = normalizeTotpCode(req.body?.code);
    const backupCode = String(req.body?.backupCode || '').trim().toUpperCase();
    const manualSecret = normalizeSecret(req.body?.mfaSecret);

    if (!mfaToken) {
      return res.status(400).json({
        success: false,
        message: 'Missing MFA session. Go back, enter your password again, then enter your code right away.'
      });
    }
    if (!totpCode && !backupCode) {
      return res.status(400).json({ success: false, message: 'Enter your authenticator code or a backup code' });
    }

    let decoded;
    try {
      decoded = verifyMfaPendingToken(mfaToken);
    } catch (err) {
      const expired = err?.name === 'TokenExpiredError';
      return res.status(401).json({
        success: false,
        message: expired
          ? 'MFA session timed out. Go back and sign in with your password again.'
          : 'Invalid MFA session. Go back and sign in with your password again.'
      });
    }

    const admin =
      (await Admin.findById(decoded.userId).select('name email role mfaEnabled +mfaSecret +mfaBackupCodes')) ||
      (decoded.email
        ? await Admin.findOne({ email: decoded.email.toLowerCase() }).select('name email role mfaEnabled +mfaSecret +mfaBackupCodes')
        : null);
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Admin account not found. Please sign in again.' });
    }

    const hasMfaSecret = Boolean(admin.mfaSecret || manualSecret);
    if (!admin.mfaEnabled && hasMfaSecret) {
      admin.mfaEnabled = true;
      await admin.save();
    }
    if (!admin.mfaEnabled && !hasMfaSecret) {
      return res.status(401).json({
        success: false,
        message: 'MFA is not set up on your account. Sign in with password only, or enable 2FA in Security.'
      });
    }
    if (!admin.mfaSecret && !manualSecret) {
      return res.status(403).json({
        success: false,
        message: 'MFA secret missing. Go back, sign in again, and use Enter MFA secret manually with your Atlas mfaSecret.'
      });
    }

    let verified = false;
    let usedBackup = false;

    const secretsToTry = manualSecret
      ? [manualSecret, normalizeSecret(admin.mfaSecret)].filter(Boolean)
      : [normalizeSecret(admin.mfaSecret)].filter(Boolean);

    if (totpCode) {
      for (const secret of secretsToTry) {
        if (verifyTotp(secret, totpCode)) {
          verified = true;
          if (manualSecret && secret === manualSecret) {
            admin.mfaSecret = manualSecret;
            admin.mfaEnabled = true;
            await admin.save();
          }
          break;
        }
      }
    }

    if (!verified && backupCode) {
      const backupIndex = await verifyBackupCode(backupCode, admin.mfaBackupCodes);
      if (backupIndex >= 0) {
        admin.mfaBackupCodes[backupIndex] = null;
        await admin.save();
        verified = true;
        usedBackup = true;
      }
    }

    if (!verified) {
      await recordAudit({
        action: 'admin.mfa.verify.failed',
        success: false,
        actorId: admin._id,
        actorRole: 'admin',
        actorEmail: admin.email,
        req,
        metadata: { reason: backupCode ? 'invalid_backup_code' : 'invalid_totp' }
      });
      return res.status(401).json({
        success: false,
        message: 'Wrong authenticator code. Delete ALL "DocLink Admin" entries in your app, then Security → Enable 2FA again with the new QR.'
      });
    }

    await recordAudit({
      action: usedBackup ? 'admin.mfa.login.backup_code' : 'admin.mfa.verify.success',
      actorId: admin._id,
      actorRole: 'admin',
      actorEmail: admin.email,
      req
    });

    return completeAdminLogin(req, res, admin, admin.email);
  } catch (error) {
    console.error('MFA verify-login error:', error);
    return res.status(500).json({ success: false, message: 'Failed to verify MFA code' });
  }
};

/** POST /mfa/disable — turn off MFA (requires password + current TOTP) */
export const disableMfa = async (req, res) => {
  try {
    const password = String(req.body?.password || '');
    const code = normalizeTotpCode(req.body?.code);

    if (!password || !code) {
      return res.status(400).json({
        success: false,
        message: 'Password and authenticator code are required to disable MFA'
      });
    }

    const admin = await Admin.findById(req.user._id).select('password mfaEnabled +mfaSecret +mfaBackupCodes +mfaPendingSecret');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }
    if (!admin.mfaEnabled) {
      return res.status(400).json({ success: false, message: 'Two-factor authentication is not enabled' });
    }

    const passwordOk = await admin.comparePassword(password);
    if (!passwordOk) {
      return res.status(401).json({ success: false, message: 'Incorrect password' });
    }

    if (!verifyTotp(admin.mfaSecret, code)) {
      await recordAudit({
        action: 'admin.mfa.disable.failed',
        success: false,
        actorId: admin._id,
        actorRole: 'admin',
        actorEmail: admin.email,
        req,
        metadata: { reason: 'invalid_code' }
      });
      return res.status(400).json({ success: false, message: 'Invalid authenticator code' });
    }

    admin.mfaEnabled = false;
    admin.mfaSecret = undefined;
    admin.mfaPendingSecret = undefined;
    admin.mfaBackupCodes = [];
    await admin.save();

    await recordAudit({
      action: 'admin.mfa.disabled',
      actorId: admin._id,
      actorRole: 'admin',
      actorEmail: admin.email,
      req
    });

    return res.json({
      success: true,
      message: 'Two-factor authentication has been disabled'
    });
  } catch (error) {
    console.error('MFA disable error:', error);
    return res.status(500).json({ success: false, message: 'Failed to disable MFA' });
  }
};

/** POST /mfa/regenerate-backup-codes — new backup codes (requires TOTP) */
export const regenerateBackupCodes = async (req, res) => {
  try {
    const code = normalizeTotpCode(req.body?.code);
    if (!code) {
      return res.status(400).json({ success: false, message: 'Enter your authenticator code' });
    }

    const admin = await Admin.findById(req.user._id).select('mfaEnabled +mfaSecret +mfaBackupCodes');
    if (!admin?.mfaEnabled) {
      return res.status(400).json({ success: false, message: 'Enable MFA before regenerating backup codes' });
    }

    if (!verifyTotp(admin.mfaSecret, code)) {
      return res.status(400).json({ success: false, message: 'Invalid authenticator code' });
    }

    const backupCodes = generateBackupCodes();
    admin.mfaBackupCodes = await hashBackupCodes(backupCodes);
    await admin.save();

    await recordAudit({
      action: 'admin.mfa.backup_codes.regenerated',
      actorId: admin._id,
      actorRole: 'admin',
      actorEmail: admin.email,
      req
    });

    return res.json({
      success: true,
      message: 'New backup codes generated. Save them now — they will not be shown again.',
      data: { backupCodes }
    });
  } catch (error) {
    console.error('Regenerate backup codes error:', error);
    return res.status(500).json({ success: false, message: 'Failed to regenerate backup codes' });
  }
};
