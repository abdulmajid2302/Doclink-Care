import express from "express";
import 'dotenv/config';
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import createAdmin from "./config/createAdmin.js";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import clinicRoutes from "./routes/clinicRoutes.js";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { mongoSanitize, xssClean, preventHPP } from "./middleware/securityMiddleware.js";

import http from "http";
import { initSocket } from "./config/socket.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 🧪 EMERGENCY GLOBAL DIAGNOSTIC ROUTE
app.get("/api/v2/diagnostic-reviews", (req, res) => {
  res.json({
    success: true,
    message: "ULTIMATE SUCCESS: Backend is running your latest code!",
    data: [{
      _id: "global_fix_" + Date.now(),
      rating: 5,
      comment: "✅ GLOBAL BYPASS ACTIVE: Your server is finally synchronized with my edits. Real reviews should now be visible.",
      patientName: "Global Auditor",
      createdAt: new Date().toISOString()
    }]
  });
});
const httpServer = http.createServer(app);

// Initialize Socket.io
initSocket(httpServer);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://translate.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:", "https://translate.google.com", "https://www.gstatic.com", "https://www.google.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://translate.google.com", "https://translate.googleapis.com", "https://accounts.google.com"],
      connectSrc: ["'self'", "https://translate.googleapis.com", "https://accounts.google.com", "http://localhost:5000", "https://doclink-api.vercel.app"],
      frameSrc: ["'self'", "https://translate.google.com", "https://accounts.google.com"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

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

// Apply limiters
app.use((req, res, next) => {
  if (req.url.includes('/reviews')) {
    console.log(`[REVIEWS_DEBUG] Request: ${req.method} ${req.url}`);
  }
  next();
});

app.use("/api", generalLimiter);
app.use("/api/doctor/approved", scraperLimiter); // Protect doctor list from scraping
app.use("/api/patient/signup", signupLimiter);
app.use("/api/patient/login", loginLimiter);
app.use("/api/doctor/signup", signupLimiter);
app.use("/api/doctor/login", loginLimiter);
const adminPath = process.env.ADMIN_PATH || "/admin";
app.use("/api/clinic/assistant/login", loginLimiter);
app.use(`/api${adminPath}/login`, loginLimiter);

// CORS Configuration - Hardened for Security
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://doclink.life",
  "https://www.doclink.life",
  "https://doclink-api.vercel.app",
  "https://doclink-git-main-abdulmajidtangris-projects.vercel.app"
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      console.log('🌐 [CORS] Internal/Mobile Request Allowed (No Origin)');
      return callback(null, true);
    }

    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      console.log(`✅ [CORS] Authorized Access for: ${origin}`);
      callback(null, true);
    } else {
      console.error(`🔒 [CORS] SECURITY ALERT: Blocked Access from unauthorized origin: ${origin}`);
      callback(new Error('Access blocked by CORS policy: Non-authorized origin.'));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin", "Cookie"]
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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
app.use("/api/clinic", clinicRoutes);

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
if (process.env.NODE_ENV !== "test") {
  connectDB().then(() => {
    createAdmin();

    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  }).catch(err => {
    console.error('❌ Connection failure:', err);
    process.exit(1);
  });
}

export default httpServer;