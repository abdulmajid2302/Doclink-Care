/**
 * AES-256-GCM Symmetric Field-Level Encryption Utility for DocLink.
 *
 * Used to encrypt sensitive PII fields (CNIC, passcode) at the application
 * layer before they are stored in MongoDB, and decrypt them on retrieval.
 *
 * Key: 32-byte (256-bit) hex string stored in FIELD_ENCRYPTION_KEY env variable.
 * If the key is absent, encryption is skipped with a warning (development mode).
 */

import crypto from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_LEN = 16;   // 128-bit IV
const TAG_LEN = 16;  // 128-bit GCM auth tag
const PREFIX = 'ENC:'; // Prefix to detect already-encrypted values

const getKey = () => {
  const raw = process.env.FIELD_ENCRYPTION_KEY || '';
  if (!raw) return null;
  const buf = Buffer.from(raw, 'hex');
  if (buf.length !== 32) {
    console.error('[Encryption] FIELD_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes).');
    return null;
  }
  return buf;
};

/**
 * Encrypts a plain-text string value using AES-256-GCM.
 * Returns a Base64-encoded string prefixed with "ENC:" for easy detection.
 * Returns original value unchanged if encryption key is unavailable.
 */
export const encryptField = (plaintext) => {
  if (!plaintext) return plaintext;
  if (String(plaintext).startsWith(PREFIX)) return plaintext; // Already encrypted

  const key = getKey();
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('[Encryption] WARNING: FIELD_ENCRYPTION_KEY is not set. Sensitive fields stored in plaintext!');
    }
    return plaintext;
  }

  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  // Format: PREFIX + base64(iv + tag + ciphertext)
  const payload = Buffer.concat([iv, tag, encrypted]);
  return PREFIX + payload.toString('base64');
};

/**
 * Decrypts an AES-256-GCM encrypted field value.
 * Returns original value if not encrypted (allows gradual migration).
 */
export const decryptField = (ciphertext) => {
  if (!ciphertext) return ciphertext;
  if (!String(ciphertext).startsWith(PREFIX)) return ciphertext; // Not encrypted — legacy or plain value

  const key = getKey();
  if (!key) return ciphertext;

  try {
    const payload = Buffer.from(ciphertext.slice(PREFIX.length), 'base64');
    const iv = payload.subarray(0, IV_LEN);
    const tag = payload.subarray(IV_LEN, IV_LEN + TAG_LEN);
    const data = payload.subarray(IV_LEN + TAG_LEN);

    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    return decipher.update(data) + decipher.final('utf8');
  } catch (err) {
    console.error('[Encryption] Decryption failed:', err.message);
    return ciphertext; // Return as-is on failure to avoid data loss
  }
};
