import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import createAdmin from "./config/createAdmin.js";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import cookieParser from "cookie-parser";
import session from "express-session";
import MongoStore from "connect-mongodb-session";
const MongoDBStore = MongoStore(session);
import path from "path";

import { fileURLToPath } from "url";
import helmet from "helmet"; // Add security headers
import rateLimit from "express-rate-limit"; // Add rate limiting

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'", "'unsafe-inline'"]
    }
  }
}));

// Rate limiting for signup/login
const signupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: 'Too many registration attempts from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  message: 'Too many login attempts from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false
});

// Enhanced CORS configuration
app.use(cors({
  origin: process.env.VITE_API_URL || "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin"
  ],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  maxAge: 86400 // 24 hours
}));

// Handle preflight requests
app.use(cors({
  origin: process.env.VITE_API_URL || "http://localhost:5173",
  credentials: true,
}));

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Session configuration
const store = new MongoDBStore({
  uri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/doctorSystem",
  collection: 'sessions'
});

store.on('error', function (error) {
  console.error('Session store error:', error);
});

const sessionConfig = {
  secret: process.env.SESSION_SECRET || "your-secret-key-change-in-production",
  resave: false,
  saveUninitialized: false,
  store: store,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 2 * 60 * 60 * 1000 // 2 hours expiry as a production-ready default
  },
  name: 'doclink.sid' // Custom session cookie name
};

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1); // Trust first proxy
}

app.use(session(sessionConfig));

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  maxAge: '1d', // Cache for 1 day
  setHeaders: (res, path) => {
    if (path.endsWith('.pdf')) {
      res.set('Content-Type', 'application/pdf');
    }
  }
}));

// Apply rate limiting to specific routes
app.post('/api/doctor/signup', signupLimiter);
app.post('/api/doctor/login', loginLimiter);
app.post('/api/patient/signup', signupLimiter);
app.post('/api/patient/login', loginLimiter);
app.post('/api/patient/forgot-password', loginLimiter);
app.post('/api/patient/reset-password', loginLimiter);
app.post('/api/patient/find-account', loginLimiter);
app.post('/api/patient/send-otp', loginLimiter);
app.post('/api/patient/verify-otp', loginLimiter);

// Routes
console.log('📋 Registering API routes...');
app.use("/api/admin", adminRoutes);
console.log('  ✅ /api/admin routes registered');
console.log('    - GET /api/admin/patients/all');
console.log('    - DELETE /api/admin/patients/delete/:id');
app.use("/api/doctor", doctorRoutes);
console.log('  ✅ /api/doctor routes registered');
app.use("/api/patient", patientRoutes);
console.log('  ✅ /api/patient routes registered');

// Database connection + create initial admin
connectDB().then(() => {
  createAdmin();
  console.log('✅ Database connected successfully');
}).catch(err => {
  console.error('❌ Database connection failed:', err);
  process.exit(1);
});

// Test routes
app.get("/", (req, res) => res.json({
  success: true,
  message: "Medical Connect API",
  version: "1.0.0",
  timestamp: new Date().toISOString()
}));

app.get("/api/test", (req, res) => res.json({
  success: true,
  message: "Frontend connected successfully",
  timestamp: new Date().toISOString(),
  environment: process.env.NODE_ENV || 'development'
}));

// Health check endpoint
app.get("/api/health", (req, res) => {
  const health = {
    success: true,
    message: "Server is healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  };

  res.status(200).json(health);
});

// Enhanced error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip
  });

  // Handle specific errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: Object.values(err.errors).map(e => ({
        field: e.path,
        message: e.message
      }))
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File size too large. Maximum size is 5MB'
    });
  }

  if (err.message.includes('Only JPG, PNG')) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: 'File upload error: ' + err.message
    });
  }

  // Default error
  const statusCode = err.statusCode || 500;
  if (!res.headersSent) {
    res.status(statusCode).json({
      success: false,
      message: process.env.NODE_ENV === 'production'
        ? 'Something went wrong!'
        : err.message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
  } else {
    console.warn('Headers already sent, skipping global error response');
  }
});

// 404 handler (must be last, after all routes)
app.use((req, res) => {
  console.log(`❌ 404 - Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    suggestion: 'Check the API documentation for available endpoints'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`
🚀 Medical Connect API Server
──────────────────────────────────
📍 Port: ${PORT}
🌍 Environment: ${process.env.NODE_ENV || 'development'}
🔗 Frontend: ${process.env.VITE_API_URL || 'http://localhost:5173'}
📁 Uploads: ${path.join(__dirname, 'uploads')}
⏰ Started: ${new Date().toLocaleString()}
──────────────────────────────────
  `);
});