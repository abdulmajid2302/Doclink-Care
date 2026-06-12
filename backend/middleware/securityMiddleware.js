/**
 * Custom Express 5-compatible Security Middlewares
 * Replaces express-mongo-sanitize, xss-clean, and hpp to avoid Express 5's read-only query property errors.
 */

// Recursive NoSQL query injection sanitization (removes keys starting with $)
const sanitizeNoSQLObj = (obj) => {
  if (obj && typeof obj === 'object') {
    for (const key in obj) {
      if (key.startsWith('$')) {
        delete obj[key];
      } else {
        sanitizeNoSQLObj(obj[key]);
      }
    }
  }
};

export const mongoSanitize = (req, res, next) => {
  if (req.body) sanitizeNoSQLObj(req.body);
  if (req.query) sanitizeNoSQLObj(req.query);
  if (req.params) sanitizeNoSQLObj(req.params);
  next();
};

// Basic HTML escaping to prevent XSS attacks
const escapeHTML = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

const sanitizeXSSObj = (obj) => {
  if (obj && typeof obj === 'object') {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = escapeHTML(obj[key]);
      } else {
        sanitizeXSSObj(obj[key]);
      }
    }
  }
};

export const xssClean = (req, res, next) => {
  if (req.body) sanitizeXSSObj(req.body);
  if (req.query) sanitizeXSSObj(req.query);
  if (req.params) sanitizeXSSObj(req.params);
  next();
};

// HTTP Parameter Pollution protection (keeps only the last value if an array is received)
export const preventHPP = (req, res, next) => {
  if (req.query) {
    for (const key in req.query) {
      if (Array.isArray(req.query[key])) {
        req.query[key] = req.query[key][req.query[key].length - 1];
      }
    }
  }
  next();
};
