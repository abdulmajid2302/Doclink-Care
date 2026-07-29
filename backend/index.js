import './loadEnv.js'; // FIRST — load backend/.env before anything else
import express from "express";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import createAdmin from "./config/createAdmin.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import adminRoutes from "./routes/adminRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import clinicRoutes from "./routes/clinicRoutes.js";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { mongoSanitize, xssClean, preventHPP } from "./middleware/securityMiddleware.js";
import { csrfProtection } from "./middleware/csrfMiddleware.js";

import http from "http";
import { initSocket } from "./config/socket.js";

/** Obscure admin mount path — never advertise as /api/admin */
const ADMIN_API_PATH = `/${String(process.env.ADMIN_PATH || 'master-panel').replace(/^\/+|\/+$/g, '')}`;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const httpServer = http.createServer(app);

// Allowed browser origins, shared by the HTTP API and Socket.IO.
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "https://doclink.life",
  "https://www.doclink.life",
  "https://doclink-api.vercel.app",
  "https://doclink-git-main-abdulmajidtangris-projects.vercel.app",
  "https://doclink-iwpl.onrender.com"
];

// Initialize Socket.io (authenticated; same CORS allow-list as the API)
initSocket(httpServer, allowedOrigins);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://translate.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:", "https://translate.google.com", "https://www.gstatic.com", "https://www.google.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://translate.google.com", "https://translate.googleapis.com", "https://accounts.google.com"],
      connectSrc: ["'self'", "https://translate.googleapis.com", "https://accounts.google.com", "http://localhost:5000", "https://doclink-api.vercel.app", "https://doclink-iwpl.onrender.com"],
      frameSrc: ["'self'", "https://translate.google.com", "https://accounts.google.com"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
  // Allow Google Sign-In popup to talk back to the opener window
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" }
}));

app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0,
  etag: true,
  lastModified: true,
  setHeaders(res) {
    res.setHeader('Cache-Control', process.env.NODE_ENV === 'production'
      ? 'public, max-age=604800, stale-while-revalidate=86400'
      : 'no-cache');
  },
}));

// Rate limiting configurations (Hardened for Anti-Scraping)
const isLoopback = (ip) => ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
const isDev = process.env.NODE_ENV === 'development';

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200, // Reduced from 500 to better prevent automated scraping
  message: { success: false, message: 'Too many requests detected. Automated scraping is prohibited on DocLink.' },
  skip: (req) => isDev && isLoopback(req.ip)
});

const scraperLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50, // Strict limit for directory listings
  message: { success: false, message: 'Excessive directory access detected. Scraping activity has been blocked.' },
  skip: (req) => isDev && isLoopback(req.ip)
});

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Too many registration attempts, please try again after an hour' },
  skip: (req) => isDev && isLoopback(req.ip)
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many login attempts, please try again later' },
  skip: (req) => isDev && isLoopback(req.ip)
});

// Strict limiter for OTP generation / verification and password recovery
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many verification requests. Please try again later.' }
});

// Limiter for expensive AI endpoints (protects third-party API cost/abuse)
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Too many AI requests. Please slow down and try again shortly.' }
});

const rejectOversizedAiBody = (req, res, next) => {
  const len = Number(req.headers['content-length'] || 0);
  if (len > 1024 * 1024) {
    return res.status(413).json({
      success: false,
      message: 'AI request payload is too large. Please shorten your message.'
    });
  }
  return next();
};

app.use("/api", generalLimiter);
app.use("/api/doctor/approved", scraperLimiter); // Protect doctor list from scraping
app.use("/api/patient/signup", signupLimiter);
app.use("/api/patient/login", loginLimiter);
app.use("/api/doctor/signup", signupLimiter);
app.use("/api/doctor/login", loginLimiter);
app.use("/api/clinic/assistant/login", loginLimiter);
app.use(`/api${ADMIN_API_PATH}/login`, loginLimiter);
app.use(`/api${ADMIN_API_PATH}/signup`, signupLimiter);

// OTP / password-recovery endpoints (patient, doctor, assistant)
app.use("/api/patient/send-otp", otpLimiter);
app.use("/api/patient/verify-otp", otpLimiter);
app.use("/api/patient/find-account", otpLimiter);
app.use("/api/patient/reset-password", otpLimiter);
app.use("/api/doctor/send-otp", otpLimiter);
app.use("/api/doctor/verify-otp", otpLimiter);
app.use("/api/doctor/find-account", otpLimiter);
app.use("/api/doctor/reset-password", otpLimiter);
app.use("/api/clinic/assistant/send-otp", otpLimiter);
app.use("/api/clinic/assistant/verify-otp", otpLimiter);
app.use("/api/clinic/assistant/find-account", otpLimiter);
app.use("/api/clinic/assistant/reset-password", otpLimiter);

// AI endpoints — stricter rate + body size
app.use("/api/patient/ai-recommend", aiLimiter, rejectOversizedAiBody);
app.use("/api/patient/ai", aiLimiter, rejectOversizedAiBody);
app.use("/api/doctor/ai", aiLimiter, rejectOversizedAiBody);

// CORS Configuration - Hardened for Security (uses the shared allowedOrigins)
app.use(cors({
  origin: (origin, callback) => {
    // Non-browser clients (mobile apps, curl, Jest/supertest) send no Origin.
    // Same policy as Socket.IO — browsers always send Origin and are checked below.
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else if (process.env.NODE_ENV === 'development' && (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1'))) {
      // Allow localhost in development
      console.log(`✅ [CORS] Development Access for: ${origin}`);
      callback(null, true);
    } else {
      console.error(`🔒 [CORS] Blocked access from unauthorized origin: ${origin}`);
      callback(new Error('Access blocked by CORS policy: Non-authorized origin.'));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
    "Cookie",
    "X-CSRF-Token",
    "X-DocLink-Admin-Key"
  ]
}));

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Sanitize data to protect against NoSQL injection
app.use(mongoSanitize);

// Protect against XSS attacks
app.use(xssClean);

// Prevent HTTP Parameter Pollution
app.use(preventHPP);

app.use(csrfProtection);

// Trust proxy for hosted environments
app.set("trust proxy", 1);

// HTTPS Enforcement — use trusted host only (never raw Host header)
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production' && !process.env.VERCEL && !req.secure) {
    const trustedHost = (process.env.API_PUBLIC_HOST || 'doclink-iwpl.onrender.com').replace(/^https?:\/\//, '');
    return res.redirect(301, `https://${trustedHost}${req.originalUrl || req.url}`);
  }
  next();
});

// Decoy: public /api/admin always 404 (hides real admin surface)
app.use("/api/admin", (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

// Real admin API on obscure path (login/signup protected by ADMIN_SECRET_KEY in controller;
// all other routes require admin JWT via requireAuth/requireAdmin)
app.use(`/api${ADMIN_API_PATH}`, adminRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/clinic", clinicRoutes);

app.get("/api/health", (req, res) => res.json({ success: true, status: "healthy" }));

app.get("/", (req, res) => res.send("<h1>DocLink API is Live 🚀</h1>"));

// Error Handling
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.originalUrl} not found` });
});

app.use((err, req, res, next) => {
  console.error('💥 Server Error:', err.message);
  const status = err.status || 500;
  // Never leak internal error details/stack traces to clients in production.
  const isClientError = status >= 400 && status < 500;
  const safeMessage = (isClientError && err.message)
    ? err.message
    : 'Internal Server Error';
  res.status(status).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? safeMessage : (err.message || 'Internal Server Error')
  });
});
if (process.env.NODE_ENV !== "test") {
  connectDB()
    .then(() => {
      createAdmin();

      // Vercel runs this file as a serverless function — do not bind a port there.
      if (!process.env.VERCEL) {
        const PORT = process.env.PORT || 5000;
        httpServer.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
      }
    })
    .catch((err) => {
      console.error('❌ Connection failure:', err);
      if (!process.env.VERCEL) process.exit(1);
    });
}

// Vercel / serverless expects the Express app. Locally we still listen via httpServer above.
export default app;