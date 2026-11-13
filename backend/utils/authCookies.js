import crypto from 'crypto';

const TOKEN_COOKIE = 'doclink_token';
const CSRF_COOKIE = 'doclink_csrf';

const isProd = () => process.env.NODE_ENV === 'production';

/** Cross-site frontend (doclink.life) → API (onrender) needs SameSite=None; Secure required. */
const cookieBase = () => ({
  httpOnly: true,
  secure: isProd(),
  sameSite: isProd() ? 'none' : 'lax',
  path: '/',
});

export const getTokenFromRequest = (req) => {
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return req.headers.authorization.split(' ')[1];
  }
  return req.cookies?.[TOKEN_COOKIE] || null;
};

/** Replaces only the auth cookie (used when a session token is rotated). */
export const setTokenCookie = (res, token) => {
  res.cookie(TOKEN_COOKIE, token, { ...cookieBase(), maxAge: 7 * 24 * 60 * 60 * 1000 });
};

export const setAuthCookies = (res, token) => {
  const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
  res.cookie(TOKEN_COOKIE, token, { ...cookieBase(), maxAge: maxAgeMs });

  // Readable by JS for double-submit CSRF when cookie auth is used
  const csrf = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE, csrf, {
    httpOnly: false,
    secure: isProd(),
    sameSite: isProd() ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeMs
  });
  return csrf;
};

export const clearAuthCookies = (res) => {
  const clearOpts = { ...cookieBase(), maxAge: 0 };
  res.cookie(TOKEN_COOKIE, '', clearOpts);
  res.cookie(CSRF_COOKIE, '', {
    httpOnly: false,
    secure: isProd(),
    sameSite: isProd() ? 'none' : 'lax',
    path: '/',
    maxAge: 0
  });
};

export { TOKEN_COOKIE, CSRF_COOKIE };
