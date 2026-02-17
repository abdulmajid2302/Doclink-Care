import { createClient } from 'redis';
import dotenv from 'dotenv';
dotenv.config();

const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    socket: {
        reconnectStrategy: (retries) => {
            if (retries > 10) {
                console.error('❌ Redis Connection Failed after 10 attempts');
                return new Error('Redis connection failed');
            }
            return Math.min(retries * 50, 2000);
        }
    }
});

redisClient.on('error', (err) => console.log('❌ Redis Client Error', err));
redisClient.on('connect', () => console.log('🚀 Redis Client Connecting...'));
redisClient.on('ready', () => console.log('✅ Redis Client Ready'));

export const connectRedis = async () => {
    try {
        if (!redisClient.isOpen) {
            await redisClient.connect();
        }
    } catch (error) {
        console.error('❌ Failed to connect to Redis:', error);
    }
};

/**
 * Cache helper to get/set data
 * @param {string} key 
 * @param {Function} fetchFn 
 * @param {number} expiry 
 */
export const cacheWrap = async (key, fetchFn, expiry = 3600) => {
    try {
        if (!redisClient.isOpen) return await fetchFn();

        const cachedData = await redisClient.get(key);
        if (cachedData) {
            console.log(`🎯 Cache Hit: ${key}`);
            return JSON.parse(cachedData);
        }

        console.log(`🔄 Cache Miss: ${key}`);
        const freshData = await fetchFn();

        if (freshData) {
            await redisClient.setEx(key, expiry, JSON.stringify(freshData));
        }

        return freshData;
    } catch (error) {
        console.error(`⚠️ Redis Cache Error for key ${key}:`, error);
        return await fetchFn();
    }
};

export default redisClient;
