/**
 * Client for the self-hosted OpenWA-OTP gateway.
 *
 *   https://github.com/UmangSattawan/OpenWA-OTP   (MIT)
 *
 * Why this exists: DocLink's verification codes have to leave the building on
 * WhatsApp as well as email. OpenWA-OTP turns a dedicated secondary number into
 * an OTP API without paying per SMS.
 *
 * IMPORTANT — how its API differs from a plain message sender:
 *
 *   `POST /api/v1/apps/:slug/send-otp` takes ONLY `{ phone }`. The gateway
 *   generates the code itself, keeps a SHA-256 hash of it, and only reveals it
 *   to the recipient. There is no raw-message endpoint and no way to inject our
 *   own code. So for the WhatsApp channel the gateway — not DocLink — is the
 *   authority on what the correct code is, and `otpDelivery.js` routes the
 *   verification back here. The email channel keeps DocLink's local code.
 *
 * Phone format: DocLink stores Pakistani numbers as `03001234567`. The gateway's
 * own normaliser only prefixes `91` (India) for 10-digit numbers, so we must
 * hand it bare international digits — `923001234567` — or it would try to send
 * to an 11-digit string WhatsApp cannot resolve.
 */

import dotenv from 'dotenv';

dotenv.config();

/** Milliseconds to wait on the gateway before treating the channel as down. */
const REQUEST_TIMEOUT_MS = 15000;

const config = () => ({
  base: String(process.env.OPENWA_OTP_URL || '').trim().replace(/\/+$/, ''),
  slug: String(process.env.OPENWA_OTP_APP_SLUG || '').trim(),
  apiKey: String(process.env.OPENWA_OTP_API_KEY || '').trim(),
});

/**
 * The channel is only live when all three settings are present, so a half
 * configured deployment silently degrades to email instead of erroring.
 */
export const isWhatsAppOtpEnabled = () => {
  const { base, slug, apiKey } = config();
  return Boolean(base && slug && apiKey);
};

/**
 * Converts DocLink's stored phone (`03001234567`, `+92 300 1234567`, …) into
 * bare international digits (`923001234567`). Returns '' when there is nothing
 * usable to send to.
 */
export const toGatewayPhone = (phone) => {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('0')) {
    digits = `92${digits.slice(1)}`;
  } else if (digits.startsWith('920')) {
    // +92 0300… — the leading trunk zero must go.
    digits = `92${digits.slice(3)}`;
  } else if (!digits.startsWith('92') && digits.length === 10) {
    // Bare national number with no trunk zero.
    digits = `92${digits}`;
  }

  // WhatsApp needs 10–15 digits; anything else is not worth a round trip.
  return digits.length >= 10 && digits.length <= 15 ? digits : '';
};

class GatewayError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'GatewayError';
    this.status = status;
  }
}

async function post(path, body) {
  const { base, slug, apiKey } = config();
  if (!base || !slug || !apiKey) {
    throw new GatewayError('OpenWA-OTP is not configured (OPENWA_OTP_URL / _APP_SLUG / _API_KEY).');
  }

  let response;
  try {
    response = await fetch(`${base}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const reason = error?.name === 'TimeoutError'
      ? `no response within ${REQUEST_TIMEOUT_MS / 1000}s`
      : (error?.cause?.code || error.message);
    throw new GatewayError(`WhatsApp gateway unreachable (${reason}).`, 503);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new GatewayError(`WhatsApp gateway returned HTTP ${response.status}.`, response.status);
  }

  if (!response.ok || payload?.ok === false) {
    throw new GatewayError(
      payload?.error || `WhatsApp gateway rejected the request (HTTP ${response.status}).`,
      response.status
    );
  }

  return payload;
}

/**
 * Asks the gateway to generate and deliver an OTP to `phone`.
 * Resolves with `{ expiresIn, messageId }`; `expiresIn` is the gateway's TTL in
 * seconds and must be mirrored onto DocLink's own `otpExpiry` so the two clocks
 * never disagree about whether a code is still live.
 *
 * @throws {GatewayError} when WhatsApp could not take the message — callers are
 * expected to fall back to email.
 */
export const sendWhatsAppOtp = async (phone) => {
  const phoneDigits = toGatewayPhone(phone);
  if (!phoneDigits) throw new GatewayError('No usable WhatsApp number on this account.', 400);

  const data = await post(`/api/v1/apps/${config().slug}/send-otp`, { phone: phoneDigits });
  return {
    phone: phoneDigits,
    expiresIn: Number(data.expiresIn) || 300,
    messageId: data.messageId || null,
  };
};

/**
 * Asks the gateway whether the code the user typed is the one it sent.
 * Returns `{ ok }`; on rejection `ok` is false and `error` explains why.
 */
export const verifyWhatsAppOtp = async (phone, otp) => {
  const phoneDigits = toGatewayPhone(phone);
  if (!phoneDigits) return { ok: false, error: 'No usable WhatsApp number on this account.' };

  try {
    const data = await post(`/api/v1/apps/${config().slug}/verify-otp`, {
      phone: phoneDigits,
      otp: String(otp || '').replace(/\s+/g, ''),
    });
    return { ok: Boolean(data.verified) };
  } catch (error) {
    // A gateway hiccup must not read as "wrong code" — it would burn the user's
    // attempts on a transport failure.
    return { ok: false, error: error.message, unavailable: error.status >= 500 || error.status === 0 };
  }
};
