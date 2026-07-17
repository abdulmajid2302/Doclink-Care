import { CSRF_COOKIE, TOKEN_COOKIE } from '../utils/authCookies.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Double-submit CSRF when the request authenticates via HttpOnly cookie
 * (no Authorization Bearer). Bearer-only clients (mobile / scripts) skip this.
 */
export const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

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
