import { generateSecret, generateSync, verifySync } from 'otplib';
import {
  buildOtpAuthUrl,
  generateBackupCodes,
  hashBackupCodes,
  verifyBackupCode,
  verifyTotp
} from '../utils/mfaService.js';

describe('mfaService', () => {
  test('verifyTotp accepts a valid code', () => {
    const secret = generateSecret();
    const token = generateSync({ secret });
    expect(verifyTotp(secret, token)).toBe(true);
  });

  test('verifyTotp rejects invalid codes', () => {
    const secret = generateSecret();
    expect(verifyTotp(secret, '000000')).toBe(false);
    expect(verifyTotp(secret, 'abc')).toBe(false);
  });

  test('buildOtpAuthUrl includes issuer and email', () => {
    const secret = generateSecret();
    const url = buildOtpAuthUrl('admin@doclink.life', secret);
    expect(url).toContain('otpauth://totp/');
    expect(url).toContain('DocLink');
    expect(url).toContain(secret);
  });

  test('backup codes hash and verify once', async () => {
    const codes = generateBackupCodes(2);
    const hashed = await hashBackupCodes(codes);
    expect(await verifyBackupCode(codes[0], hashed)).toBe(0);
    expect(await verifyBackupCode('WRONGCODE', hashed)).toBe(-1);
  });
});
