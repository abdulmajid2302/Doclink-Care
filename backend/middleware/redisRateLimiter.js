/**
 * Redis-based Rate Limiter for Production
 * Falls back to in-memory rate limiting if Redis is unavailable.
 * Supports sliding window algorithm for more accurate rate limiting.
 */

import { createClient } from 'redis';
import rateLimit from 'express-rate-limit';

// Redis client singleton
let redisClient = null;
let redisConnected = false;

/**
 * Initialize Redis connection
 */
const initRedis = async () => {
  if (process.env.NODE_ENV === 'test') return null;
  if (!process.env.REDIS_URL && !process.env.REDIS_HOST) {
    console.log('[Redis RateLimiter] No Redis configuration found. Using in-memory fallback.');
    return null;
  }

  try {
    const redisUrl = process.env.REDIS_URL || `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;

    redisClient = createClient({
      url: redisUrl,
      password: process.env.REDIS_PASSWORD || undefined,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: (retries) => {
          if (retries > 5) {
            console.error('[Redis RateLimiter] Max reconnection attempts reached');
            return false;
          }
          return Math.min(retries * 200, 5000);
        }
      }
    });

    redisClient.on('error', (err) => {
      console.error('[Redis RateLimiter] Redis error:', err.message);
      redisConnected = false;
    });

    redisClient.on('connect', () => {
      console.log('[Redis RateLimiter] Redis connected');
      redisConnected = true;
    });

    redisClient.on('disconnect', () => {
      console.log('[Redis RateLimiter] Redis disconnected');
      redisConnected = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error('[Redis RateLimiter] Failed to connect to Redis:', error.message);
    console.log('[Redis RateLimiter] Falling back to in-memory rate limiting');
    return null;
  }
};

/**
 * Redis-backed store for express-rate-limit
 */
class RedisStore {
  constructor(options = {}) {
    this.prefix = options.prefix || 'rl:';
    this.windowMs = options.windowMs || 60000;
    this.client = null;
  }

  async getClient() {
    if (!this.client) {
      this.client = await initRedis();
    }
    return this.client;
  }

  async increment(key) {
    const client = await this.getClient();
    if (!client || !redisConnected) {
      return this.memoryFallback(key);
    }

    const fullKey = `${this.prefix}${key}`;
    const now = Date.now();
    const windowStart = now - this.windowMs;

    try {
      // Use Redis sorted set for sliding window
      const pipeline = client.multi();
      pipeline.zRemRangeByScore(fullKey, 0, windowStart);
      pipeline.zAdd(fullKey, { score: now, value: `${now}-${Math.random().toString(36).substr(2, 9)}` });
      pipeline.zCard(fullKey);
      pipeline.pExpire(fullKey, this.windowMs);

      const results = await pipeline.exec();
      const count = results[2] || 0;

      return {
        totalHits: count,
        resetTime: new Date(now + this.windowMs)
      };
    } catch (error) {
      console.error('[Redis RateLimiter] Redis error, falling back to memory:', error.message);
      return this.memoryFallback(key);
    }
  }

  async decrement(key) {
    const client = await this.getClient();
    if (!client || !redisConnected) {
      return this.memoryDecrement(key);
    }

    const fullKey = `${this.prefix}${key}`;
    try {
      await client.zPopMin(fullKey);
      return true;
    } catch (error) {
      console.error('[Redis RateLimiter] Redis error:', error.message);
      return this.memoryDecrement(key);
    }
  }

  async resetKey(key) {
    const client = await this.getClient();
    if (!client || !redisConnected) {
      return this.memoryReset(key);
    }

    const fullKey = `${this.prefix}${key}`;
    try {
      await client.del(fullKey);
      return true;
    } catch (error) {
      console.error('[Redis RateLimiter] Redis error:', error.message);
      return this.memoryReset(key);
    }
  }

  // In-memory fallback methods
  memoryFallback(key) {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    if (!this.memoryStore) {
      this.memoryStore = new Map();
    }

    const record = this.memoryStore.get(key) || { hits: [], resetTime: now + this.windowMs };

    // Remove expired hits
    record.hits = record.hits.filter(t => t > windowStart);

    // Add new hit
    record.hits.push(now);

    this.memoryStore.set(key, record);

    return {
      totalHits: record.hits.length,
      resetTime: new Date(record.resetTime)
    };
  }

  memoryDecrement(key) {
    if (!this.memoryStore) return true;
    const record = this.memoryStore.get(key);
    if (record && record.hits.length > 0) {
      record.hits.pop();
    }
    return true;
  }

  memoryReset(key) {
    if (!this.memoryStore) return true;
    this.memoryStore.delete(key);
    return true;
  }
}

/**
 * Create rate limiter with Redis store
 */
export const createRedisRateLimiter = (options = {}) => {
  const {
    windowMs = 60 * 1000, // 1 minute
    max = 100,
    message = { success: false, message: 'Too many requests, please try again later.' },
    keyGenerator = (req) => {
      const forwarded = req.headers['x-forwarded-for'];
      const clientIp = forwarded ? forwarded.split(',')[0].trim() : (req.socket?.remoteAddress || 'unknown');
      const userId = req.user?._id || req.user?.userId || '';
      return userId ? `user:${userId}` : `ip:${clientIp}`;
    },
    skip = () => false,
    skipSuccessfulRequests = false,
    skipFailedRequests = false
  } = options;

  const store = new RedisStore({
    prefix: options.prefix || 'rl:',
    windowMs
  });

  return rateLimit({
    windowMs,
    max,
    message,
    keyGenerator,
    skip,
    skipSuccessfulRequests,
    skipFailedRequests,
    store: {
      increment: async (key) => store.increment(key),
      decrement: async (key) => store.decrement(key),
      resetKey: async (key) => store.resetKey(key)
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next, options) => {
      console.warn(`🔒 [RATE LIMIT] ${req.method} ${req.originalUrl} - Rate limit exceeded from ${req.ip}`);
      res.status(429).json(options.message);
    }
  });
};

/**
 * Pre-configured rate limiters for different use cases
 */

// General API rate limiter (per IP)
export const generalRedisLimiter = createRedisRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1500,
  prefix: 'rl:general:',
  message: { success: false, message: 'Too many requests right now. Please wait a moment and try again.' }
});

// Auth endpoints rate limiter (per IP, stricter)
export const authRedisLimiter = createRedisRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  prefix: 'rl:auth:',
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' }
});

// Signup rate limiter (per IP, very strict)
export const signupRedisLimiter = createRedisRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  prefix: 'rl:signup:',
  message: { success: false, message: 'Too many signup attempts. Please try again after an hour.' }
});

// Chat rate limiter (per user)
export const chatRedisLimiter = createRedisRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  prefix: 'rl:chat:',
  message: { success: false, message: 'Too many chat messages. Please slow down.' }
});

// Question board rate limiter (per user)
export const questionRedisLimiter = createRedisRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 15,
  prefix: 'rl:question:',
  message: { success: false, message: 'Too many questions. Please try again later.' }
});

// File upload rate limiter (per user)
export const uploadRedisLimiter = createRedisRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  prefix: 'rl:upload:',
  message: { success: false, message: 'Too many file uploads. Please wait before uploading again.' }
});

// AI endpoint rate limiter (per user, strict)
export const aiRedisLimiter = createRedisRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  prefix: 'rl:ai:',
  message: { success: false, message: 'Too many AI requests. Please wait before trying again.' }
});

// Socket.io rate limiter (per connection)
export const socketRedisLimiter = createRedisRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 120,
  prefix: 'rl:socket:',
  message: { success: false, message: 'Too many socket events.' }
});

/**
 * Initialize Redis connection on server start
 */
export const initializeRedis = async () => {
  if (process.env.NODE_ENV !== 'test') {
    await initRedis();
  }
};

/**
 * Get Redis connection status
 */
export const getRedisStatus = () => ({
  connected: redisConnected,
  client: redisClient ? 'available' : 'unavailable'
});

export default {
  createRedisRateLimiter,
  generalRedisLimiter,
  authRedisLimiter,
  signupRedisLimiter,
  chatRedisLimiter,
  questionRedisLimiter,
  uploadRedisLimiter,
  aiRedisLimiter,
  socketRedisLimiter,
  initializeRedis,
  getRedisStatus
};