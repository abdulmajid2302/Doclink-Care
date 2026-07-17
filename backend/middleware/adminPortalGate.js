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

  // Prefer body portalKey so browsers don't need a custom CORS header
  const provided = String(
    req.body?.portalKey ||
    req.headers['x-doclink-admin-key'] ||
    req.query?.portalKey ||
    ''
  ).trim();

  if (!provided || provided !== expected) {
    return res.status(404).json({ success: false, message: 'Not found' });
  }

  return next();
};
