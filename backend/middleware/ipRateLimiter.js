/**
 * IP-based Rate Limiter for Public/Anonymous Endpoints
 * Provides stricter rate limiting for endpoints that don't require authentication.
 * Helps prevent abuse from bots, scrapers, and malicious actors.
 */

const ipStore = new Map();
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 minutes

// Automatic cleanup of expired entries
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of ipStore) {
    if (now - data.windowStart > data.windowMs * 2) {
      ipStore.delete(key);
    }
  }
}, CLEANUP_INTERVAL);

/**
 * Get client IP address from request
 */
const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.connection?.remoteAddress || 'unknown';
};

/**
 * Generate composite key for rate limiting
 * Combines IP with additional factors for more accurate limiting
 */
const generateKey = (req, options = {}) => {
  const ip = getClientIp(req);

  if (options.keyPrefix) {
    return `${options.keyPrefix}:${ip}`;
  }

  // For login/signup attempts, include the endpoint to separate limits
  if (options.includeEndpoint) {
    return `${ip}:${req.path}`;
  }

  return ip;
};

/**
 * Sliding window rate limiter
 */
const slidingWindowCheck = (key, options) => {
  const now = Date.now();
  const { windowMs, max } = options;

  const record = ipStore.get(key);

  if (!record || now - record.windowStart > windowMs) {
    // New window
    ipStore.set(key, {
      windowStart: now,
      windowMs,
      hits: [{ timestamp: now }],
      blocked: false,
      blockedUntil: null
    });
    return { allowed: true, remaining: max - 1, resetTime: new Date(now + windowMs) };
  }

  // Remove expired hits within current window
  const validHits = record.hits.filter(hit => now - hit.timestamp < windowMs);
  record.hits = validHits;

  // Check if currently blocked
  if (record.blocked && record.blockedUntil > now) {
    const retryAfter = Math.ceil((record.blockedUntil - now) / 1000);
    return {
      allowed: false,
      remaining: 0,
      resetTime: new Date(record.blockedUntil),
      retryAfter
    };
  }

  // Check rate limit
  if (validHits.length >= max) {
    // Block for increasing duration based on violations
    const blockDuration = options.blockDurationMs || windowMs;
    record.blocked = true;
    record.blockedUntil = now + blockDuration;

    console.warn(`🔒 [IP RATE LIMIT] IP ${key} blocked for ${blockDuration / 1000}s after ${validHits.length} requests`);

    return {
      allowed: false,
      remaining: 0,
      resetTime: new Date(record.blockedUntil),
      retryAfter: Math.ceil(blockDuration / 1000)
    };
  }

  // Add new hit
  record.hits.push({ timestamp: now });

  return {
    allowed: true,
    remaining: max - validHits.length - 1,
    resetTime: new Date(record.windowStart + windowMs)
  };
};

/**
 * Create IP-based rate limiter middleware
 */
export const createIpRateLimiter = (options = {}) => {
  const {
    windowMs = 60 * 1000, // 1 minute
    max = 60,
    message = { success: false, message: 'Too many requests from this IP. Please try again later.' },
    keyPrefix = '',
    includeEndpoint = false,
    blockDurationMs = windowMs, // Block for same duration as window
    skip = () => false,
    onRateLimitExceeded = null
  } = options;

  return (req, res, next) => {
    if (skip(req)) {
      return next();
    }

    const key = generateKey(req, { keyPrefix, includeEndpoint });
    const result = slidingWindowCheck(key, { windowMs, max, blockDurationMs });

    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, result.remaining));
    res.setHeader('X-RateLimit-Reset', result.resetTime.toISOString());

    if (!result.allowed) {
      res.setHeader('Retry-After', result.retryAfter);

      if (onRateLimitExceeded) {
        onRateLimitExceeded(req, key, result);
      }

      console.warn(`🔒 [IP RATE LIMIT] ${req.method} ${req.originalUrl} - Blocked IP: ${getClientIp(req)}`);

      return res.status(429).json(message);
    }

    next();
  };
};

/**
 * Pre-configured IP rate limiters for different scenarios
 */

// General public endpoint limiter
export const publicLimiter = createIpRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  keyPrefix: 'public',
  message: { success: false, message: 'Too many requests. Please try again later.' }
});

// Doctor directory/listing limiter (prevent scraping)
export const directoryLimiter = createIpRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  keyPrefix: 'directory',
  message: { success: false, message: 'Too many directory requests. Please wait before trying again.' }
});

// Search endpoint limiter
export const searchLimiter = createIpRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  keyPrefix: 'search',
  message: { success: false, message: 'Too many search requests. Please wait before searching again.' }
});

// Login limiter (very strict - prevent brute force)
export const loginLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  keyPrefix: 'login',
  includeEndpoint: true,
  blockDurationMs: 30 * 60 * 1000, // Block for 30 minutes after exceeding
  message: { success: false, message: 'Too many login attempts. Please try again after 30 minutes.' },
  onRateLimitExceeded: (req, key, result) => {
    console.error(`🚨 [SECURITY] Multiple failed login attempts from IP: ${getClientIp(req)}`);
  }
});

// Signup limiter
export const signupLimiter = createIpRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  keyPrefix: 'signup',
  includeEndpoint: true,
  blockDurationMs: 2 * 60 * 60 * 1000, // Block for 2 hours
  message: { success: false, message: 'Too many signup attempts. Please try again later.' },
  onRateLimitExceeded: (req, key, result) => {
    console.error(`🚨 [SECURITY] Multiple signup attempts from IP: ${getClientIp(req)}`);
  }
});

// Password reset limiter
export const passwordResetLimiter = createIpRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  keyPrefix: 'password-reset',
  includeEndpoint: true,
  blockDurationMs: 60 * 60 * 1000, // Block for 1 hour
  message: { success: false, message: 'Too many password reset attempts. Please try again later.' }
});

// OTP verification limiter
export const otpLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  keyPrefix: 'otp',
  includeEndpoint: true,
  blockDurationMs: 30 * 60 * 1000, // Block for 30 minutes
  message: { success: false, message: 'Too many OTP attempts. Please try again later.' }
});

// AI endpoint limiter (public)
export const aiPublicLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  keyPrefix: 'ai-public',
  message: { success: false, message: 'Too many AI requests. Please wait before trying again.' }
});

// Static file/asset limiter (prevent DDoS)
export const staticLimiter = createIpRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  keyPrefix: 'static',
  message: { success: false, message: 'Too many requests.' }
});

/**
 * Get rate limit status for an IP (for debugging/admin)
 */
export const getIpRateLimitStatus = (ip) => {
  const results = {};
  for (const [key, data] of ipStore.entries()) {
    if (key.startsWith(ip) || key.endsWith(ip)) {
      results[key] = {
        hits: data.hits.length,
        windowStart: new Date(data.windowStart),
        blocked: data.blocked,
        blockedUntil: data.blockedUntil ? new Date(data.blockedUntil) : null
      };
    }
  }
  return results;
};

/**
 * Reset rate limit for an IP (for admin unblocking)
 */
export const resetIpRateLimit = (ip) => {
  const keysToDelete = [];
  for (const key of ipStore.keys()) {
    if (key.includes(ip)) {
      keysToDelete.push(key);
    }
  }
  keysToDelete.forEach(key => ipStore.delete(key));
  return keysToDelete.length;
};

/**
 * Get all blocked IPs (for monitoring)
 */
export const getBlockedIps = () => {
  const blocked = [];
  const now = Date.now();

  for (const [key, data] of ipStore.entries()) {
    if (data.blocked && data.blockedUntil > now) {
      blocked.push({
        key,
        blockedUntil: new Date(data.blockedUntil),
        remainingTime: Math.ceil((data.blockedUntil - now) / 1000)
      });
    }
  }

  return blocked;
};

export default {
  createIpRateLimiter,
  publicLimiter,
  directoryLimiter,
  searchLimiter,
  loginLimiter,
  signupLimiter,
  passwordResetLimiter,
  otpLimiter,
  aiPublicLimiter,
  staticLimiter,
  getIpRateLimitStatus,
  resetIpRateLimit,
  getBlockedIps
};