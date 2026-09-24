/**
 * WebSocket Security Middleware
 * Additional security layer for Socket.IO chat system
 */

import mongoose from 'mongoose';
import ChatThread from '../Models/ChatThread.js';

// Rate limiting per socket
const socketRateLimits = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_EVENTS_PER_WINDOW = 120;

// IP-based connection tracking
const ipConnections = new Map();
const MAX_CONNECTIONS_PER_IP = 5;

/**
 * Check if socket event rate limit is exceeded
 */
export const checkSocketRateLimit = (socketId) => {
  const now = Date.now();
  const record = socketRateLimits.get(socketId);

  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW) {
    socketRateLimits.set(socketId, { windowStart: now, count: 1 });
    return true;
  }

  if (record.count >= MAX_EVENTS_PER_WINDOW) {
    return false;
  }

  record.count++;
  return true;
};

/**
 * Track IP connections
 */
export const trackIpConnection = (ip) => {
  const current = ipConnections.get(ip) || 0;
  if (current >= MAX_CONNECTIONS_PER_IP) {
    return false;
  }
  ipConnections.set(ip, current + 1);
  return true;
};

/**
 * Release IP connection
 */
export const releaseIpConnection = (ip) => {
  const current = ipConnections.get(ip) || 0;
  if (current <= 1) {
    ipConnections.delete(ip);
  } else {
    ipConnections.set(ip, current - 1);
  }
};

/**
 * Validate socket event payload
 */
export const validateSocketPayload = (event, payload) => {
  if (!payload || typeof payload !== 'object') {
    return false;
  }

  switch (event) {
    case 'chat:typing':
      return validateTypingPayload(payload);
    case 'chat:message':
      return validateMessagePayload(payload);
    default:
      return true;
  }
};

/**
 * Validate typing indicator payload
 */
const validateTypingPayload = (payload) => {
  const { threadId, isTyping } = payload;

  // Validate threadId
  if (!threadId || typeof threadId !== 'string') {
    return false;
  }

  if (!mongoose.Types.ObjectId.isValid(threadId)) {
    return false;
  }

  // Validate isTyping is boolean
  if (typeof isTyping !== 'boolean') {
    return false;
  }

  return true;
};

/**
 * Validate message payload
 */
const validateMessagePayload = (payload) => {
  const { threadId, text } = payload;

  // Validate threadId
  if (!threadId || typeof threadId !== 'string') {
    return false;
  }

  if (!mongoose.Types.ObjectId.isValid(threadId)) {
    return false;
  }

  // Validate text if present
  if (text !== undefined) {
    if (typeof text !== 'string') {
      return false;
    }

    if (text.length > 5000) {
      return false;
    }

    // Check for suspicious patterns
    const suspiciousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /data:text\/html/i,
      /\$where/i,
      /\$gt/i,
      /\$lt/i,
      /\$ne/i
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(text)) {
        return false;
      }
    }
  }

  return true;
};

/**
 * Validate user has access to thread
 */
export const validateThreadAccess = async (userId, threadId, userRole) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(threadId)) {
      return false;
    }

    const thread = await ChatThread.findById(threadId)
      .select('patientId doctorId status')
      .lean();

    if (!thread) {
      return false;
    }

    if (thread.status === 'closed') {
      return false;
    }

    const userIdStr = String(userId);

    if (userRole === 'patient' && String(thread.patientId) === userIdStr) {
      return true;
    }

    if (userRole === 'doctor' && String(thread.doctorId) === userIdStr) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('[WebSocket Security] Thread access validation failed:', error.message);
    return false;
  }
};

/**
 * Sanitize socket event data
 */
export const sanitizeSocketData = (data) => {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      // Remove potential XSS
      sanitized[key] = value
        .replace(/<[^>]*>/g, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '')
        .trim();
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeSocketData(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
};

/**
 * Log security event
 */
export const logSocketSecurityEvent = (socketId, eventType, details = {}) => {
  console.warn(`🔒 [WebSocket Security] ${eventType}:`, {
    socketId,
    timestamp: new Date().toISOString(),
    ...details
  });
};

/**
 * Cleanup rate limits for disconnected socket
 */
export const cleanupSocketRateLimit = (socketId) => {
  socketRateLimits.delete(socketId);
};

export default {
  checkSocketRateLimit,
  trackIpConnection,
  releaseIpConnection,
  validateSocketPayload,
  validateTypingPayload,
  validateMessagePayload,
  validateThreadAccess,
  sanitizeSocketData,
  logSocketSecurityEvent,
  cleanupSocketRateLimit
};