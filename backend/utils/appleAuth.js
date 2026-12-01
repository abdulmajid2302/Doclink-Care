import crypto from 'crypto';
import jwt from 'jsonwebtoken';

/**
 * Sign in with Apple, checked on the server.
 *
 * The iPhone app gets an "identity token" (a JWT signed by Apple). We check:
 *   - Apple's signature (public keys from appleid.apple.com),
 *   - that it was issued by Apple, for our app (audience = bundle ID),
 *   - that it has not expired,
 *   - the nonce: the app sends the raw nonce, Apple put its SHA-256 in the
 *     token, so a stolen token cannot be replayed from somewhere else.
 *
 * Settings (backend .env):
 *   APPLE_CLIENT_IDS   bundle ID(s) the token may be issued for, comma separated
 *                      e.g. "life.doclink.app"
 *   APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY   (optional) the Sign in with
 *                      Apple key from the Apple Developer account. Needed only to
 *                      revoke Apple access when a patient deletes their account.
 */

export const APPLE_ISSUER = 'https://appleid.apple.com';
const KEYS_URL = `${APPLE_ISSUER}/auth/keys`;
const KEYS_TTL_MS = 60 * 60 * 1000;

let cachedKeys = null;
let cachedAt = 0;

export const appleAudiences = () =>
    String(process.env.APPLE_CLIENT_IDS || process.env.APPLE_BUNDLE_ID || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

export const isAppleConfigured = () => appleAudiences().length > 0;

/** Tests inject Apple's keys instead of downloading them. */
export const __setAppleKeysForTests = (keys) => {
    cachedKeys = keys;
    cachedAt = keys ? Date.now() : 0;
};

const fetchAppleKeys = async (force = false) => {
    if (!force && cachedKeys && Date.now() - cachedAt < KEYS_TTL_MS) return cachedKeys;
    const res = await fetch(KEYS_URL, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Apple keys request failed (${res.status})`);
    const body = await res.json();
    cachedKeys = Array.isArray(body?.keys) ? body.keys : [];
    cachedAt = Date.now();
    return cachedKeys;
};

export const sha256Hex = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

/** Returns the verified token payload, or throws. */
export const verifyAppleIdentityToken = async (identityToken, rawNonce) => {
    const audience = appleAudiences();
    if (!audience.length) throw new Error('Sign in with Apple is not configured');
    if (typeof identityToken !== 'string' || identityToken.split('.').length !== 3) {
        throw new Error('Malformed identity token');
    }
    if (typeof rawNonce !== 'string' || rawNonce.length < 16) throw new Error('Nonce is required');

    const decoded = jwt.decode(identityToken, { complete: true });
    const kid = decoded?.header?.kid;
    if (!kid || decoded.header.alg !== 'RS256') throw new Error('Unexpected token header');

    let jwk = (await fetchAppleKeys()).find((k) => k.kid === kid);
    if (!jwk) jwk = (await fetchAppleKeys(true)).find((k) => k.kid === kid); // Apple rotated its keys
    if (!jwk) throw new Error('Unknown Apple signing key');

    const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    const payload = jwt.verify(identityToken, key, { algorithms: ['RS256'], issuer: APPLE_ISSUER, audience });

    const expected = sha256Hex(rawNonce);
    const got = String(payload.nonce || '');
    if (got.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected))) {
        throw new Error('Nonce mismatch');
    }
    if (!payload.sub) throw new Error('Token has no subject');
    return payload;
};

const appleClientSecret = () => {
    const { APPLE_TEAM_ID, APPLE_KEY_ID } = process.env;
    const privateKey = String(process.env.APPLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
    const clientId = appleAudiences()[0];
    if (!APPLE_TEAM_ID || !APPLE_KEY_ID || !privateKey || !clientId) return null;
    const secret = jwt.sign({}, privateKey, {
        algorithm: 'ES256',
        keyid: APPLE_KEY_ID,
        issuer: APPLE_TEAM_ID,
        subject: clientId,
        audience: APPLE_ISSUER,
        expiresIn: '5m',
    });
    return { clientId, secret };
};

/**
 * Apple asks apps to revoke their access when an account is deleted. The app
 * sends a fresh authorization code; we exchange it and revoke the token.
 * Returns true when Apple confirmed. Never throws.
 */
export const revokeAppleAuthorization = async (authorizationCode) => {
    try {
        if (!authorizationCode) return false;
        const creds = appleClientSecret();
        if (!creds) return false;
        const form = (fields) => new URLSearchParams({ client_id: creds.clientId, client_secret: creds.secret, ...fields });

        const tokenRes = await fetch(`${APPLE_ISSUER}/auth/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form({ grant_type: 'authorization_code', code: authorizationCode }),
            signal: AbortSignal.timeout(8000),
        });
        if (!tokenRes.ok) return false;
        const tokens = await tokenRes.json();
        const token = tokens.refresh_token || tokens.access_token;
        if (!token) return false;

        const revokeRes = await fetch(`${APPLE_ISSUER}/auth/revoke`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form({ token, token_type_hint: tokens.refresh_token ? 'refresh_token' : 'access_token' }),
            signal: AbortSignal.timeout(8000),
        });
        return revokeRes.ok;
    } catch {
        return false;
    }
};
