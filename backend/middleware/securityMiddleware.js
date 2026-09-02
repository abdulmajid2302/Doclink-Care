/**
 * Custom Express 5-compatible Security Middlewares
 * Protects against NoSQL Injection, XSS Script Injection, HTTP Parameter Pollution, and Prototype Pollution.
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Recursive NoSQL query injection & prototype pollution sanitization
const sanitizeNoSQLObj = (obj, visited = new WeakSet()) => {
  if (!obj || typeof obj !== 'object') return;
  if (visited.has(obj)) return;
  visited.add(obj);

  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key) || key.startsWith('$')) {
      delete obj[key];
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeNoSQLObj(obj[key], visited);
    }
  }
};

export const mongoSanitize = (req, res, next) => {
  if (req.body) sanitizeNoSQLObj(req.body);
  if (req.query) sanitizeNoSQLObj(req.query);
  if (req.params) sanitizeNoSQLObj(req.params);
  next();
};

// HTML escaping to prevent stored and reflected XSS attacks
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

const sanitizeXSSObj = (obj, visited = new WeakSet()) => {
  if (!obj || typeof obj !== 'object') return;
  if (visited.has(obj)) return;
  visited.add(obj);

  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key)) {
      delete obj[key];
      continue;
    }
    if (typeof obj[key] === 'string') {
      obj[key] = escapeHTML(obj[key]);
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      sanitizeXSSObj(obj[key], visited);
    }
  }
};

export const xssClean = (req, res, next) => {
  if (req.body) sanitizeXSSObj(req.body);
  if (req.query) sanitizeXSSObj(req.query);
  if (req.params) sanitizeXSSObj(req.params);
  next();
};

// HTTP Parameter Pollution protection (selects the canonical last value if an array parameter is passed)
export const preventHPP = (req, res, next) => {
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (Array.isArray(req.query[key])) {
        req.query[key] = req.query[key][req.query[key].length - 1];
      }
    }
  }
  next();
};

