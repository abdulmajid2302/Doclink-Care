/**
 * One place that decides how a verification code leaves DocLink and how it is
 * checked again.
 *
 * Delivery rule (product decision): **WhatsApp first, email as fallback.**
 * If the OpenWA-OTP gateway is configured and takes the message, the code goes
 * to the user's WhatsApp. If the gateway is missing, unreachable, or refuses,
 * we log it and drop to email so the user is never stranded.
 *
 * Verification follows the same split, and this is the important part:
 *
 *   • email   → DocLink generated the code, so DocLink compares it.
 *   • whatsapp→ OpenWA-OTP generated the code and only it holds the hash, so we
 *               must ask the gateway. `record.otpChannel` records which of the
 *               two is authoritative for the code that is currently live.
 *
 * Everything downstream (patient, doctor, clinic-assistant controllers) calls
 * these two functions instead of re-implementing the attempt counter, so the
 * rules cannot drift apart between roles.
 */

import crypto from 'node:crypto';
import { sendOTPEmail } from './emailService.js';
import { normalizePhone } from '../utils/phoneNormalization.js';
import {
  isWhatsAppOtpEnabled,
  sendWhatsAppOtp,
  verifyWhatsAppOtp,
} from './whatsappOtpService.js';

export const OTP_CHANNEL_WHATSAPP = 'whatsapp';
export const OTP_CHANNEL_EMAIL = 'email';

/** DocLink's own code lifetime when email is the channel (matches 10 minutes). */
const EMAIL_OTP_TTL_SECONDS = 600;

/** Shared failure copy — kept byte-identical to what the UI already expects. */
const MESSAGES = {
  invalid: 'Invalid or expired verification code. Please request a new one.',
  locked: 'Too many failed attempts. This code is now invalid. Please request a new one.',
};

const MAX_ATTEMPTS = 3;

/** Cryptographically secure 6-digit code, as a string. */
export const generateOtp = () => crypto.randomInt(100000, 999999).toString();

/** Milliseconds left on the resend cooldown, or 0 when a new code may go out. */
export const resendCooldownRemainingMs = (record, cooldownMs = 2 * 60 * 1000) => {
  if (!record?.otpExpiry) return 0;
  // New records carry an exact send time. Records written before this field
  // existed fall back to deriving it from our own 10-minute TTL, which is what
  // every code used to use.
  const sentAt = record.otpSentAt
    ? new Date(record.otpSentAt).getTime()
    : new Date(record.otpExpiry).getTime() - EMAIL_OTP_TTL_SECONDS * 1000;
  return Math.max(0, cooldownMs - (Date.now() - sentAt));
};

/** True when a code was issued recently enough that we should not re-send. */
export const withinResendCooldown = (record, cooldownMs = 2 * 60 * 1000) =>
  resendCooldownRemainingMs(record, cooldownMs) > 0;

/**
 * Builds an error whose `userMessage` is safe to show a client, keeping the
 * real cause for the server log.
 */
const deliveryError = (userMessage, cause) => {
  const error = new Error(cause?.message || userMessage);
  error.userMessage = userMessage;
  if (cause) error.cause = cause;
  return error;
};

/**
 * Delivers `otp` on exactly one channel.
 *
 * @param {{email?: string, name?: string, phone?: string, otp: string,
 *          channel?: 'whatsapp'|'email'|null}} target
 *   `channel` is the choice the user made. When it is null (older clients,
 *   server-to-server calls) the original behaviour stands: try WhatsApp, then
 *   fall back to email.
 * @returns {Promise<{channel: 'whatsapp'|'email', expiresIn: number, phone?: string}>}
 * @throws an error carrying `.userMessage` when the requested channel could not
 *   deliver. An explicit choice is never silently swapped for the other one —
 *   the user would be left staring at WhatsApp for a code that was emailed.
 */
export const sendVerificationCode = async ({ email, name, phone, otp, channel = null }) => {
  const wantsWhatsApp = channel ? channel === OTP_CHANNEL_WHATSAPP : true;

  if (wantsWhatsApp) {
    if (!isWhatsAppOtpEnabled()) {
      if (channel) throw deliveryError('WhatsApp is not available right now. Please choose email instead.');
    } else {
      try {
        const sent = await sendWhatsAppOtp(phone);
        return {
          channel: OTP_CHANNEL_WHATSAPP,
          // Mirror the gateway's TTL so DocLink and OpenWA-OTP agree on expiry.
          expiresIn: sent.expiresIn ?? 300,
          phone: sent.phone,
        };
      } catch (error) {
        if (channel) {
          throw deliveryError(
            'We could not send the code to WhatsApp. Please try again, or choose email instead.',
            error
          );
        }
        console.warn(`[OTP] WhatsApp delivery failed (${error.message}); falling back to email.`);
      }
    }
  }

  if (!email) {
    throw deliveryError('This account has no email address we can send a code to.');
  }

  // sendOTPEmail reports failure in its return value instead of throwing, so a
  // swallowed SMTP error here would otherwise read as "sent".
  const result = await sendOTPEmail(email, name, otp);
  if (result?.success === false) {
    throw deliveryError(
      'We could not send the code to your email. Please try again in a moment.',
      new Error(result.error || 'OTP email failed')
    );
  }

  return { channel: OTP_CHANNEL_EMAIL, expiresIn: EMAIL_OTP_TTL_SECONDS };
};

/**
 * Is the number the user typed the one already held on the account?
 *
 * A hard security check, not a convenience: accepting any number would let an
 * attacker enter their own phone for a victim's account, receive the code, and
 * reset the password. The code may only go to a number DocLink already has.
 *
 * @returns {'match'|'mismatch'|'none'} `'none'` = the account has no number.
 */
export const checkRegisteredPhone = (recordPhone, submittedPhone) => {
  const registered = normalizePhone(recordPhone);
  if (!registered) return 'none';
  return normalizePhone(submittedPhone) === registered ? 'match' : 'mismatch';
};

/** Length-safe, timing-safe string comparison for the locally held code. */
const matchesLocalOtp = (expected, submitted) => {
  const a = Buffer.from(String(expected ?? ''), 'utf8');
  const b = Buffer.from(String(submitted ?? ''), 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
};

/** The OTP fields as they look once no code is live. */
const clearedOtpState = () => ({
  otp: null,
  otpExpiry: null,
  otpChannel: null,
  otpSentAt: null,
  otpAttempts: 0,
});

const applyOtpState = (record, fields) => Object.assign(record, fields);

/**
 * Writes only the OTP fields.
 *
 * Deliberately `updateOne` instead of `save()`: the doctor controller already
 * does this because some records predate later schema fields and would fail
 * full-document validation — a legacy account must still be able to verify a
 * code. The in-memory copy is updated as well, so a caller that goes on to
 * `save()` cannot write the stale code straight back.
 */
const persistOtpState = async (record, fields) => {
  await record.constructor.updateOne({ _id: record._id }, { $set: fields });
  applyOtpState(record, fields);
};

/**
 * Checks the code the user typed and enforces expiry plus the 3-attempt lockout,
 * mutating and saving `record` exactly as the original inline logic did.
 *
 * @param {import('mongoose').Document} record — Patient / Doctor / ClinicAssistant
 * @param {string} submitted
 * @param {{clearOnSuccess?: boolean, deferSave?: boolean}} [options]
 *   `clearOnSuccess` is true for password reset (single-use) and false for the
 *   signup-verification step, which only needs to know the user passed.
 *   `deferSave` lets a caller that still has to write more fields (a new
 *   password, say) commit everything in a single save instead of two.
 * @returns {Promise<{ok: boolean, message: string}>}
 */
export const checkVerificationCode = async (
  record,
  submitted,
  { clearOnSuccess = false, deferSave = false } = {}
) => {
  const stillLive = record.otpExpiry && new Date(record.otpExpiry).getTime() >= Date.now();
  const channelReady = record.otpChannel === OTP_CHANNEL_WHATSAPP
    ? Boolean(record.phone)
    : Boolean(record.otp);

  if (!stillLive || !channelReady) {
    return { ok: false, message: MESSAGES.invalid };
  }

  if ((record.otpAttempts || 0) >= MAX_ATTEMPTS) {
    await persistOtpState(record, clearedOtpState());
    return { ok: false, message: MESSAGES.locked };
  }

  let matched = false;

  if (record.otpChannel === OTP_CHANNEL_WHATSAPP) {
    const verdict = await verifyWhatsAppOtp(record.phone, submitted);
    if (verdict.unavailable) {
      // Transport trouble is not a wrong guess — never spend the user's attempts
      // on a gateway that is merely down.
      console.error(`[OTP] WhatsApp verification unavailable: ${verdict.error}`);
      return { ok: false, message: 'We could not check your code right now. Please try again in a moment.' };
    }
    matched = verdict.ok;
  } else {
    matched = matchesLocalOtp(record.otp, submitted);
  }

  if (!matched) {
    const attempts = (record.otpAttempts || 0) + 1;
    if (attempts >= MAX_ATTEMPTS) {
      await persistOtpState(record, clearedOtpState());
      return { ok: false, message: MESSAGES.locked };
    }
    await persistOtpState(record, { otpAttempts: attempts });
    return {
      ok: false,
      message: `Invalid verification code. You have ${MAX_ATTEMPTS - attempts} attempt(s) remaining.`,
    };
  }

  const nextState = clearOnSuccess ? clearedOtpState() : { otpAttempts: 0 };
  // `deferSave` hands the mutation back to a caller that is about to write more
  // fields (the new password), so it can commit everything in one operation.
  if (deferSave) {
    applyOtpState(record, nextState);
  } else {
    await persistOtpState(record, nextState);
  }

  return { ok: true, message: 'Code verified successfully' };
};

/**
 * Generates the code and stamps the record with everything the cooldown and
 * lockout logic downstream relies on. Call AFTER `sendVerificationCode` so the
 * gateway's TTL is known.
 *
 * @returns {Promise<string>} the locally generated code (unused on WhatsApp).
 */
export const persistPendingOtp = async (record, { channel, expiresIn, localOtp }) => {
  // On the WhatsApp channel the gateway owns the real code, so DocLink keeps no
  // copy that could ever be compared — `otpChannel` is what routes the check.
  await persistOtpState(record, {
    otp: channel === OTP_CHANNEL_WHATSAPP ? null : localOtp,
    otpChannel: channel,
    otpExpiry: new Date(Date.now() + expiresIn * 1000),
    otpSentAt: new Date(),
    otpAttempts: 0,
  });
  return localOtp;
};
