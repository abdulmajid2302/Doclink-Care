import { CSRF_COOKIE, TOKEN_COOKIE } from '../utils/authCookies.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const adminApiPath = `/${String(process.env.ADMIN_PATH || 'master-panel').replace(/^\/+|\/+$/g, '')}`;

/** Login / signup / MFA must work even when a stale auth cookie is still in the browser. */
const PUBLIC_AUTH_PATHS = [
  '/api/patient/login',
  '/api/patient/signup',
  '/api/patient/google-login',
  '/api/patient/phone-login',
  '/api/doctor/login',
  '/api/doctor/signup',
  '/api/clinic/assistant/login',
  '/api/clinic/assistant/google-login',
  '/api/auth/device/verify',
  '/api/auth/device/resend',
  `/api${adminApiPath}/login`,
  `/api${adminApiPath}/signup`,
  `/api${adminApiPath}/clear-session`,
  `/api${adminApiPath}/mfa/verify-login`
];

/**
 * Public AI endpoints (no login required). Skip CSRF when cookie auth is present:
 * production frontend (doclink.life) cannot read doclink_csrf set on the API host
 * (onrender.com), so logged-in users would always get CSRF_FAILED without this.
 */
const PUBLIC_AI_PATHS = [
  '/api/patient/ai-recommend',
  '/api/patient/ai/help',
  '/api/patient/ai/transcribe',
  '/api/patient/ai/speech',
  '/api/patient/ai'
];

const getRequestPath = (req) => {
  const url = req.originalUrl || req.url || '';
  const q = url.indexOf('?');
  return q >= 0 ? url.slice(0, q) : url;
};

/**
 * Double-submit CSRF when the request authenticates via HttpOnly cookie
 * (no Authorization Bearer). Bearer-only clients (mobile / scripts) skip this.
 */
export const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const path = getRequestPath(req);
  if (PUBLIC_AUTH_PATHS.some((p) => path.startsWith(p))) return next();
  if (PUBLIC_AI_PATHS.some((p) => path.startsWith(p))) return next();

  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (hasBearer) return next();

  const cookieToken = req.cookies?.[TOKEN_COOKIE];
  if (!cookieToken) return next();

  const csrfCookie = req.cookies?.[CSRF_COOKIE];
  const csrfHeader = req.headers['x-csrf-token'];

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return res.status(403).json({
      success: false,
      message: 'CSRF validation failed. Please refresh and try again.',
      code: 'CSRF_FAILED'
    });
  }

  return next();
};
