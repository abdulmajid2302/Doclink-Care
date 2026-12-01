/**
 * Middleware to verify Cloudflare Turnstile CAPTCHA tokens on public registration and password reset routes.
 */
export const verifyCaptcha = async (req, res, next) => {
  try {
    const secretKey = process.env.TURNSTILE_SECRET_KEY || process.env.CF_TURNSTILE_SECRET_KEY;

    // If no secret key configured in environment or running automated tests, skip verification in dev
    if (!secretKey || process.env.NODE_ENV === 'test') {
      if (process.env.NODE_ENV === 'development') {
        console.log('[CAPTCHA] TURNSTILE_SECRET_KEY not configured — bypassing CAPTCHA check for local development.');
      }
      return next();
    }

    const token = req.body?.turnstileToken || req.body?.captchaToken || req.headers['x-turnstile-token'];

    // The native DocLink app cannot show the web CAPTCHA widget. Its requests
    // (no browser Origin, app header) are protected instead by rate limits,
    // account lockout and the emailed new-device code.
    const isNativeApp = !req.headers.origin && String(req.headers['x-doclink-client'] || '').toLowerCase() === 'app';
    if (!token && isNativeApp) {
      return next();
    }

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Security verification (CAPTCHA) required. Please complete the security check and try again.'
      });
    }

    // Development bypass token — never accepted on the live server.
    if (token === 'development-bypass-token') {
      if (process.env.NODE_ENV === 'production') {
        return res.status(400).json({
          success: false,
          message: 'Security verification (CAPTCHA) required. Please complete the security check and try again.'
        });
      }
      return next();
    }

    // Verify token with Cloudflare API
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);

    const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress;
    if (clientIp) {
      formData.append('remoteip', clientIp);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const data = await response.json();

    if (!data.success) {
      console.warn(`[CAPTCHA FAILED] IP=${clientIp} error-codes=${JSON.stringify(data['error-codes'])}`);
      return res.status(400).json({
        success: false,
        message: 'CAPTCHA security check failed. Please refresh the page and try again.'
      });
    }

    // CAPTCHA verification succeeded
    next();
  } catch (error) {
    console.error('Turnstile CAPTCHA verification error:', error);
    // Fail safe to prevent crashing, but log the error
    return res.status(500).json({
      success: false,
      message: 'Security verification failed due to a server error. Please try again.'
    });
  }
};
