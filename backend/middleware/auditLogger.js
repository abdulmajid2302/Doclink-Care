/**
 * Audit Logger Middleware
 * Logs all API requests for security audit trails and compliance.
 * Stores logs in structured format for easy querying and analysis.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Log file paths
const AUDIT_LOG_DIR = path.join(__dirname, '..', 'logs');
const AUDIT_LOG_FILE = path.join(AUDIT_LOG_DIR, 'audit.log');
const SECURITY_LOG_FILE = path.join(AUDIT_LOG_DIR, 'security.log');
const ERROR_LOG_FILE = path.join(AUDIT_LOG_DIR, 'errors.log');

// Ensure log directory exists
if (!fs.existsSync(AUDIT_LOG_DIR)) {
  fs.mkdirSync(AUDIT_LOG_DIR, { recursive: true });
}

// Sensitive fields to mask in logs
const SENSITIVE_FIELDS = ['password', 'token', 'secret', 'authorization', 'cookie', 'csrf'];

/**
 * Mask sensitive data in request/response
 */
const maskSensitiveData = (data, depth = 0) => {
  if (depth > 5 || !data || typeof data !== 'object') return data;

  if (Array.isArray(data)) {
    return data.map(item => maskSensitiveData(item, depth + 1));
  }

  const masked = {};
  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_FIELDS.some(field => lowerKey.includes(field))) {
      masked[key] = typeof value === 'string' ? '***MASKED***' : '***MASKED***';
    } else if (typeof value === 'object' && value !== null) {
      masked[key] = maskSensitiveData(value, depth + 1);
    } else {
      masked[key] = value;
    }
  }
  return masked;
};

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
 * Get user agent from request
 */
const getUserAgent = (req) => {
  return req.headers['user-agent'] || 'unknown';
};

/**
 * Determine if request is suspicious
 */
const isSuspiciousRequest = (req) => {
  const suspiciousPatterns = [
    /\.\.\//,  // Path traversal attempts
    /<script/i,  // XSS attempts
    /union.*select/i,  // SQL injection attempts
    /\$where/i,  // MongoDB injection
    /javascript:/i,  // JavaScript protocol
    /eval\(/i,  // Eval injection
    /exec\(/i,  // Command injection
  ];

  const url = req.originalUrl || req.url;
  const body = JSON.stringify(req.body || {});
  const query = JSON.stringify(req.query || {});

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url) || pattern.test(body) || pattern.test(query)) {
      return true;
    }
  }
  return false;
};

/**
 * Format log entry as JSON
 */
const formatLogEntry = (req, res, extra = {}) => {
  const now = new Date();
  const clientId = req.user?._id || req.user?.userId || 'anonymous';
  const clientRole = req.userRole || req.user?.role || 'unknown';

  return {
    timestamp: now.toISOString(),
    requestId: req.id || `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    method: req.method,
    url: req.originalUrl || req.url,
    path: req.path,
    query: req.query,
    params: req.params,
    statusCode: res.statusCode,
    responseTime: res.responseTime || 0,
    clientIp: getClientIp(req),
    userAgent: getUserAgent(req),
    clientId,
    clientRole,
    contentLength: res.get('content-length') || 0,
    referer: req.headers.referer || 'direct',
    origin: req.headers.origin || 'unknown',
    ...extra
  };
};

/**
 * Write log entry to file
 */
const writeLog = (logEntry, logFile = AUDIT_LOG_FILE) => {
  try {
    const logLine = JSON.stringify(logEntry) + '\n';
    fs.appendFileSync(logFile, logLine, { encoding: 'utf8' });
  } catch (err) {
    console.error('[AuditLogger] Failed to write log:', err.message);
  }
};

/**
 * Main audit logging middleware
 * Logs all API requests with timing and user info
 */
export const auditLogger = (req, res, next) => {
  const startTime = Date.now();
  req.id = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Track response time
  const originalEnd = res.end;
  res.end = function (...args) {
    res.responseTime = Date.now() - startTime;
    originalEnd.apply(res, args);

    // Skip health check and static file logs in production
    if (req.path === '/api/health' || req.path.startsWith('/uploads')) {
      return;
    }

    const logEntry = formatLogEntry(req, res, {
      requestBody: maskSensitiveData(req.body),
      level: res.statusCode >= 400 ? 'error' : 'info'
    });

    writeLog(logEntry);

    // Log security events separately
    if (isSuspiciousRequest(req)) {
      const securityEntry = formatLogEntry(req, res, {
        type: 'SUSPICIOUS_REQUEST',
        requestBody: maskSensitiveData(req.body),
        level: 'warning'
      });
      writeLog(securityEntry, SECURITY_LOG_FILE);
      console.warn(`🔒 [SECURITY] Suspicious request detected: ${req.method} ${req.originalUrl} from ${getClientIp(req)}`);
    }

    // Log authentication failures
    if (res.statusCode === 401 || res.statusCode === 403) {
      const authEntry = formatLogEntry(req, res, {
        type: 'AUTH_FAILURE',
        level: 'warning'
      });
      writeLog(authEntry, SECURITY_LOG_FILE);
    }

    // Log rate limit hits
    if (res.statusCode === 429) {
      const rateLimitEntry = formatLogEntry(req, res, {
        type: 'RATE_LIMIT_EXCEEDED',
        level: 'warning'
      });
      writeLog(rateLimitEntry, SECURITY_LOG_FILE);
    }
  };

  next();
};

/**
 * Error logging middleware
 */
export const errorLogger = (err, req, res, next) => {
  const logEntry = formatLogEntry(req, res, {
    type: 'ERROR',
    error: {
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
      name: err.name
    },
    level: 'error'
  });

  writeLog(logEntry, ERROR_LOG_FILE);
  console.error(`[ERROR] ${err.message}`, process.env.NODE_ENV === 'development' ? err.stack : '');
  next(err);
};

/**
 * Security event logger (for manual use)
 */
export const logSecurityEvent = (req, eventType, details = {}) => {
  const logEntry = formatLogEntry(req, { statusCode: 200 }, {
    type: eventType,
    details,
    level: 'warning'
  });
  writeLog(logEntry, SECURITY_LOG_FILE);
};

export default auditLogger;