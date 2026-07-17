/**
 * Hides admin login/signup from casual probing.
 * Without the correct portal key, respond with generic 404 (no existence leak).
 */
export const requireAdminPortalKey = (req, res, next) => {
  // CORS preflight must pass without a portal key
  if (req.method === 'OPTIONS') return next();

  const path = (req.path || '').replace(/\/$/, '') || '/';
  const isGatePath = path === '/login' || path === '/signup';
  if (!isGatePath) return next();

  const expected = (process.env.ADMIN_PORTAL_KEY || process.env.ADMIN_SECRET_KEY || '').trim();
  if (!expected) {
    return res.status(503).json({
      success: false,
      message: 'Admin portal is not configured'
    });
  }

  // Prefer body keys so browsers don't need a custom CORS header.
  // Signup form sends "secretKey"; login sends "portalKey".
  const provided = String(
    req.body?.portalKey ||
    req.body?.secretKey ||
    req.headers['x-doclink-admin-key'] ||
    req.query?.portalKey ||
    ''
  ).trim();

  if (!provided || provided !== expected) {
    return res.status(404).json({
      success: false,
      message: 'Not found',
      // Helps legitimate admin setup without advertising the endpoint to scanners
      code: 'ADMIN_PORTAL_KEY_INVALID'
    });
  }

  return next();
};
