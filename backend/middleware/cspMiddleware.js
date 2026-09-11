/**
 * Enhanced Content Security Policy (CSP) Middleware
 * Provides granular CSP control and reporting for security monitoring.
 * Works alongside Helmet for additional CSP features.
 */

import crypto from 'crypto';

// Generate nonce for inline scripts
const generateNonce = () => {
  return crypto.randomBytes(16).toString('base64');
};

/**
 * CSP violation report collector
 */
const violationReports = [];
const MAX_VIOLATION_REPORTS = 1000;

/**
 * Default CSP configuration
 */
const defaultCSPConfig = {
  // Directives
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: ["'self'", "data:", "https:"],
  fontSrc: ["'self'", "https://fonts.gstatic.com"],
  connectSrc: ["'self'"],
  mediaSrc: ["'self'"],
  objectSrc: ["'none'"],
  childSrc: ["'none'"],
  frameSrc: ["'none'"],
  workerSrc: ["'none'"],
  frameAncestors: ["'none'"],
  formAction: ["'self'"],
  baseUri: ["'self'"],
  manifestSrc: ["'self'"],
  prefetchSrc: ["'self'"],

  // Reporting
  reportUri: '/api/csp-report',
  reportTo: 'csp-endpoint',

  // Options
  sandbox: false,
  upgradeInsecureRequests: true
};

/**
 * Build CSP header string from config
 */
const buildCSPHeader = (config, nonce = null) => {
  const directives = [];

  for (const [key, value] of Object.entries(config)) {
    if (key === 'reportUri' || key === 'reportTo' || key === 'sandbox' || key === 'upgradeInsecureRequests') {
      continue;
    }

    if (Array.isArray(value)) {
      let directiveValue = value.join(' ');

      // Add nonce to script-src if provided
      if (key === 'scriptSrc' && nonce) {
        directiveValue += ` 'nonce-${nonce}'`;
      }

      directives.push(`${key} ${directiveValue}`);
    } else if (typeof value === 'string') {
      directives.push(`${key} ${value}`);
    }
  }

  // Add sandbox directive
  if (config.sandbox) {
    directives.push(`sandbox ${config.sandbox === true ? '' : config.sandbox}`);
  }

  // Add upgrade insecure requests
  if (config.upgradeInsecureRequests) {
    directives.push('upgrade-insecure-requests');
  }

  // Add report URI
  if (config.reportUri) {
    directives.push(`report-uri ${config.reportUri}`);
  }

  // Add report-to (newer API)
  if (config.reportTo) {
    directives.push(`report-to ${config.reportTo}`);
  }

  return directives.join('; ');
};

/**
 * Main CSP middleware
 */
export const cspMiddleware = (options = {}) => {
  const config = {
    ...defaultCSPConfig,
    ...options
  };

  return (req, res, next) => {
    // Generate nonce for this request
    const nonce = generateNonce();
    req.cspNonce = nonce;

    // Store config on request for use in templates
    req.cspConfig = config;

    // Build CSP header
    const cspHeader = buildCSPHeader(config, nonce);

    // Set CSP header
    res.setHeader('Content-Security-Policy', cspHeader);

    // Set Report-To header for newer browsers
    if (config.reportTo) {
      res.setHeader('Report-To', JSON.stringify({
        group: config.reportTo,
        max_age: 86400,
        endpoints: [{
          url: config.reportUri || '/api/csp-report'
        }]
      }));
    }

    next();
  };
};

/**
 * CSP violation report endpoint handler
 */
export const cspReportHandler = (req, res) => {
  try {
    const report = req.body;

    if (report && report['csp-report']) {
      const violation = report['csp-report'];

      const reportData = {
        timestamp: new Date().toISOString(),
        documentUri: violation['document-uri'] || 'unknown',
        violatedDirective: violation['violated-directive'] || 'unknown',
        effectiveDirective: violation['effective-directive'] || 'unknown',
        originalPolicy: violation['original-policy'] || 'unknown',
        blockedUri: violation['blocked-uri'] || 'none',
        sourceFile: violation['source-file'] || 'unknown',
        lineNumber: violation['line-number'] || 0,
        columnNumber: violation['column-number'] || 0,
        statusCode: violation['status-code'] || 0,
        ip: req.ip || req.connection?.remoteAddress || 'unknown',
        userAgent: req.headers['user-agent'] || 'unknown'
      };

      // Store report
      violationReports.push(reportData);

      // Keep only last N reports
      if (violationReports.length > MAX_VIOLATION_REPORTS) {
        violationReports.shift();
      }

      // Log violation
      console.warn(`🔒 [CSP VIOLATION] ${reportData.violatedDirective} - Blocked: ${reportData.blockedUri} on ${reportData.documentUri}`);

      // Check for suspicious patterns
      if (reportData.blockedUri.includes('javascript:') ||
          reportData.blockedUri.includes('data:') ||
          reportData.violatedDirective.includes('script-src')) {
        console.error(`🚨 [CSP SECURITY ALERT] Potential XSS attempt detected from ${reportData.ip}`);
      }
    }

    // CSP reports are typically sent as POST with no response expected
    res.status(204).end();
  } catch (error) {
    console.error('[CSP] Error processing violation report:', error.message);
    res.status(204).end();
  }
};

/**
 * Get CSP violation reports (for admin dashboard)
 */
export const getViolationReports = (limit = 50) => {
  return violationReports.slice(-limit);
};

/**
 * Get CSP violation statistics
 */
export const getViolationStats = () => {
  const stats = {
    total: violationReports.length,
    byDirective: {},
    byIp: {},
    recent24h: 0,
    suspicious: 0
  };

  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

  for (const report of violationReports) {
    // Count by directive
    stats.byDirective[report.violatedDirective] = (stats.byDirective[report.violatedDirective] || 0) + 1;

    // Count by IP
    stats.byIp[report.ip] = (stats.byIp[report.ip] || 0) + 1;

    // Count recent
    if (new Date(report.timestamp).getTime() > oneDayAgo) {
      stats.recent24h++;
    }

    // Count suspicious
    if (report.blockedUri.includes('javascript:') ||
        report.blockedUri.includes('data:') ||
        report.violatedDirective.includes('script-src')) {
      stats.suspicious++;
    }
  }

  return stats;
};

/**
 * Middleware to add CSP nonce to response locals for templates
 */
export const cspNonceMiddleware = (req, res, next) => {
  res.locals.cspNonce = req.cspNonce || generateNonce();
  next();
};

/**
 * Strict CSP for admin panel
 */
export const adminCSP = cspMiddleware({
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'"],
  imgSrc: ["'self'", "data:"],
  fontSrc: ["'self'"],
  connectSrc: ["'self'"],
  objectSrc: ["'none'"],
  frameSrc: ["'none'"],
  frameAncestors: ["'none'"],
  formAction: ["'self'"],
  baseUri: ["'self'"],
  upgradeInsecureRequests: true
});

/**
 * Relaxed CSP for frontend (allows necessary third-party resources)
 */
export const frontendCSP = cspMiddleware({
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", "'unsafe-inline'", "https://translate.google.com", "https://translate.googleapis.com"],
  styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://translate.googleapis.com"],
  imgSrc: ["'self'", "data:", "https:", "http:", "https://translate.google.com", "https://www.gstatic.com", "https://www.google.com"],
  fontSrc: ["'self'", "https://fonts.gstatic.com"],
  connectSrc: ["'self'", "https://translate.googleapis.com", "http://localhost:5000"],
  frameSrc: ["'self'", "https://translate.google.com"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  upgradeInsecureRequests: true
});

export default {
  cspMiddleware,
  cspReportHandler,
  getViolationReports,
  getViolationStats,
  cspNonceMiddleware,
  adminCSP,
  frontendCSP
};