import express from "express";
import 'dotenv/config';
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import createAdmin from "./config/createAdmin.js";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import clinicRoutes from "./routes/clinicRoutes.js";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { mongoSanitize, xssClean, preventHPP } from "./middleware/securityMiddleware.js";
import { validateEnvironmentSecurity } from "./config/envCheck.js";
import { auditLogger, errorLogger } from "./middleware/auditLogger.js";
import { initializeRedis, generalRedisLimiter, authRedisLimiter } from "./middleware/redisRateLimiter.js";
import { publicLimiter, loginLimiter as ipLoginLimiter, signupLimiter as ipSignupLimiter, directoryLimiter } from "./middleware/ipRateLimiter.js";
import { cspMiddleware, cspReportHandler, frontendCSP } from "./middleware/cspMiddleware.js";
import { uploadAccess } from "./middleware/uploadAccess.js";
import { csrfProtection } from "./middleware/csrfMiddleware.js";
import { searchMedicalData } from "./utils/medicalRag.js";

import http from "http";
import { initSocket } from "./config/socket.js";

// Run environment secret hygiene check on startup
validateEnvironmentSecurity();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Development diagnostic route (guarded against production exposure)
if (process.env.NODE_ENV === 'development') {
  app.get("/api/v2/diagnostic-reviews", (req, res) => {
    res.json({
      success: true,
      message: "Diagnostic reviews endpoint (development mode only)",
      data: []
    });
  });
}
// CORS Configuration - Hardened for Security
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "https://doclink.life",
  "https://www.doclink.life",
  "https://doclink-api.vercel.app",
  "https://doclink-git-main-abdulmajidtangris-projects.vercel.app"
];

const httpServer = http.createServer(app);

// Initialize Socket.io with allowed origins
initSocket(httpServer, allowedOrigins);

// Security middleware - Hardened Content Security Policy (ASVS v5.0 V3.4 compliance)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://translate.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:", "https://translate.google.com", "https://www.gstatic.com", "https://www.google.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://translate.google.com", "https://translate.googleapis.com"],
      connectSrc: ["'self'", "https://translate.googleapis.com", "http://localhost:5000", "https://doclink-api.vercel.app"],
      frameSrc: ["'self'", "https://translate.google.com"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Enhanced CSP middleware (works alongside Helmet for additional control)
app.use(frontendCSP);

// Audit logging middleware - logs all API requests
app.use(auditLogger);

// CSRF protection for state-changing operations
app.use(csrfProtection);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile app / curl) with audit logging
    if (!origin) {
      if (process.env.NODE_ENV === 'development') {
        console.log('🌐 [CORS] Non-browser request accepted (No Origin)');
      }
      return callback(null, true);
    }

    if (allowedOrigins.indexOf(origin) !== -1 || (process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
      callback(null, true);
    } else {
      console.error(`🔒 [CORS] SECURITY ALERT: Blocked Access from unauthorized origin: ${origin}`);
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
    "x-csrf-token",
    "X-Doclink-Admin-Key",
    "x-doclink-admin-key",
    "X-Device-Id",
    "X-Doclink-Client"
  ],
  // Rolling session: a refreshed token comes back in this header.
  exposedHeaders: ["X-Auth-Token"]
}));

// API responses must never be cached: a stored X-Auth-Token from an old
// response would be swapped in later and sign the user out (SESSION_REVOKED),
// and cached bodies would show stale data. Affects /api only, not /uploads.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// /uploads used to be served by bare express.static — no token, no ownership
// check — so any leaked URL gave permanent unauthenticated access to lab
// reports, prescriptions, PMDC licences and chat media, bypassing the
// DataConsent gating the API enforces. Every read now authenticates via the
// HttpOnly doclink_token cookie and proves ownership first.
app.use('/uploads', uploadAccess, express.static(path.join(__dirname, 'uploads')));

// Rate limiting configurations (Hardened for Anti-Scraping & AI API Protection)
// Using both in-memory (express-rate-limit) and Redis-backed limiters for defense in depth

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1500,
  message: { success: false, message: 'Too many requests right now. Please wait a moment and try again.' }
});

const scraperLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
  message: { success: false, message: 'Excessive directory access detected. Scraping activity has been blocked.' }
});

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Too many registration attempts, please try again after an hour' }
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many login attempts, please try again later' }
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  // The Voice Guide's read-aloud has its own allowance below, so listening to
  // a page does not use up the patient's AI health questions.
  skip: (req) => req.originalUrl.startsWith('/api/patient/ai/speech'),
  message: { success: false, message: 'Too many AI requests detected. Please wait a few minutes before submitting more queries.' }
});

const speechLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  message: { success: false, message: 'The reading voice is busy. Please wait a minute and try again.' }
});

// Apply in-memory rate limiters (fallback)
app.use("/api", generalLimiter);
app.use("/api/doctor/approved", scraperLimiter);
app.use("/api/patient/signup", signupLimiter);
app.use("/api/patient/login", loginLimiter);
app.use("/api/doctor/signup", signupLimiter);
app.use("/api/doctor/login", loginLimiter);
app.use("/api/clinic/assistant/login", loginLimiter);
app.use("/api/auth/device", loginLimiter);

// Protect high-cost AI endpoints from automated abuse
app.use("/api/patient/ai/speech", speechLimiter);
app.use("/api/patient/ai", aiLimiter);
app.use("/api/patient/ai-recommend", aiLimiter);
app.use("/api/doctor/ai", aiLimiter);

const adminPath = process.env.ADMIN_PATH || "/admin";
app.use(`/api${adminPath}/login`, loginLimiter);

// Apply IP-based rate limiters for public endpoints
app.use("/api/doctor/approved", directoryLimiter);
// Skip the tight 60/min public scraping cap for signed-in dashboard sessions
// (they are still protected by generalLimiter and aiLimiter).
app.use("/api/doctor", (req, res, next) => {
  const hasCookie = typeof req.headers.cookie === 'string' && req.headers.cookie.includes('doclink_token=');
  if (req.headers.authorization || hasCookie) return next();
  return publicLimiter(req, res, next);
});
app.use("/api/patient/login", ipLoginLimiter);
app.use("/api/clinic/assistant/login", ipLoginLimiter);
app.use("/api/auth/device", ipLoginLimiter);
app.use("/api/patient/signup", ipSignupLimiter);

// CSP violation report endpoint
app.post("/api/csp-report", cspReportHandler);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Sanitize data to protect against NoSQL injection
app.use(mongoSanitize);

// Protect against XSS attacks
app.use(xssClean);

// Prevent HTTP Parameter Pollution
app.use(preventHPP);

// Trust proxy for hosted environments
app.set("trust proxy", 1);

// Route Registration
app.use(`/api${adminPath}`, adminRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/patient", patientRoutes);
// Clinic desk: assistant accounts, walk-ins, slot desk and the live queue.
// (Defined earlier but never mounted, so /api/clinic/* answered 404.)
app.use("/api/clinic", clinicRoutes);
// New-device verification for sign-in.
app.use("/api/auth", authRoutes);

app.get("/api/health", (req, res) => res.json({ success: true, status: "healthy" }));

app.get("/", (req, res) => res.send("<h1>DocLink API is Live 🚀</h1>"));

// Error Handling
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Endpoint ${req.originalUrl} not found` });
});

// Error logging middleware
app.use(errorLogger);

app.use((err, req, res, next) => {
  console.error('💥 Server Error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});
if (process.env.NODE_ENV !== "test") {
  connectDB().then(async () => {
    // Initialize Redis connection for rate limiting (if configured)
    await initializeRedis();

    createAdmin();
    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log('🔒 Security middleware enabled:');
      console.log('   - Helmet (CSP, security headers)');
      console.log('   - Enhanced CSP middleware');
      console.log('   - CSRF protection');
      console.log('   - Audit logging');
      console.log('   - Rate limiting (in-memory + IP-based)');
      console.log('   - XSS protection');
      console.log('   - NoSQL injection protection');
      // Load the medical vector cache in the background. Doing it lazily on
      // the first patient question makes THAT request wait ~20s while 1980
      // disease embeddings stream in from the database.
      searchMedicalData('warm up the medical knowledge cache')
        .then((hits) => console.log(`[RAG] Warm — ${hits.length} matches ready`))
        .catch(() => {});
    });
  }).catch(err => {
    console.error('❌ Connection failure:', err);
    process.exit(1);
  });
}
export default httpServer;