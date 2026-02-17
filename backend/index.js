import express from "express";
import 'dotenv/config';
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import { connectRedis } from "./utils/redis.js";
import createAdmin from "./config/createAdmin.js";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import RedisStore from "rate-limit-redis";
import redisClient from "./utils/redis.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 1. Initialize Redis in background (Non-blocking)
connectRedis().catch(err => console.error("Redis background connection failed:", err.message));

// 2. Define a helper to get the best available store
const getRateLimitStore = (prefix) => {
  if (redisClient.isOpen && redisClient.isReady) {
    return new RedisStore({
      sendCommand: (...args) => redisClient.sendCommand(args),
      prefix: prefix,
    });
  }
  console.warn(`[LIMITER] Using MemoryStore for ${prefix} (Redis not available)`);
  return undefined; // express-rate-limit defaults to MemoryStore
};

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      scriptSrc: ["'self'", "'unsafe-inline'"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rate limiting configurations
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success: false, message: 'Too many requests, please try again after 15 minutes' },
  store: getRateLimitStore("rl:general:"),
});

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Too many registration attempts, please try again after an hour' },
  store: getRateLimitStore("rl:signup:"),
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many login attempts, please try again later' },
  store: getRateLimitStore("rl:login:"),
});

// Apply limiters
app.use("/api", generalLimiter);
app.use("/api/patient/signup", signupLimiter);
app.use("/api/patient/login", loginLimiter);
app.use("/api/doctor/signup", signupLimiter);
app.use("/api/doctor/login", loginLimiter);
app.use("/api/admin/login", loginLimiter);

// CORS Configuration
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:5173",
  "https://doc-link-gamma.vercel.app",
  "https://doclinkk.vercel.app"
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // During development, we allow all origins to ensure connectivity
    // You can tighten this in production by setting the FRONTEND_URL environment variable
    callback(null, true);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin", "Cookie"]
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Trust proxy for hosted environments
app.set("trust proxy", 1);

// Route Registration
app.use("/api/admin", adminRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/patient", patientRoutes);

app.get("/api/health", (req, res) => res.json({ success: true, status: "healthy" }));

app.get("/", (req, res) => res.send("<h1>DocLink API is Live 🚀</h1>"));

// Error Handling
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.originalUrl} not found` });
});

app.use((err, req, res, next) => {
  console.error('💥 Server Error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// Database and Server Start
connectDB().then(() => {
  createAdmin();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}).catch(err => {
  console.error('❌ Connection failure:', err);
  process.exit(1);
});