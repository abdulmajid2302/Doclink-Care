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
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


dotenv.config();

const store = new MongoDBStore({
  uri: process.env.MONGO_URI || "mongodb://localhost:27017/doclink",
  collection: "sessions",
});

// Catch errors
store.on("error", function (error) {
  console.error("[SESSION-STORE-ERROR]", error);
});


const app = express();

// Security middleware
// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"], // Added http: for localhost
      scriptSrc: ["'self'", "'unsafe-inline'"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" } // Allow images to be loaded by other origins
}));

// Rate limiting
const signupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many registration attempts, please try again later'
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many login attempts, please try again later'
});

// CORS
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.VITE_API_URL,
  "http://localhost:5173",
  "http://localhost:3000",
  "https://doc-link-gamma.vercel.app",
  "https://doc-link-git-main-abdulmajidtangris-projects.vercel.app",
  "https://doclinkk.vercel.app"
].filter(Boolean);

console.log('🌐 Allowed Origins:', allowedOrigins);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);

    const cleanOrigin = origin.replace(/\/$/, "");
    const isExplicitlyAllowed = allowedOrigins.some(ao => ao && ao.replace(/\/$/, "") === cleanOrigin);
    const isVercelDeployment = cleanOrigin.endsWith(".vercel.app") &&
      (cleanOrigin.includes("doc-link") || cleanOrigin.includes("abdulmajidtangri") || cleanOrigin.includes("doclink"));
    const isLocal = cleanOrigin.includes("localhost") || cleanOrigin.includes("127.0.0.1");

    if (isExplicitlyAllowed || isVercelDeployment || isLocal) {
      callback(null, true);
    } else {
      console.warn(`⚠️ CORS blocked for origin: ${origin}`);
      // In production, we might want to be less strict if we're still debugging
      callback(null, true); // Temporarily allow while debugging production issues
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin", "Cookie"],
  exposedHeaders: ["Set-Cookie"]
};
app.use(cors(corsOptions));

// Middlewares
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());


// Session Configuration
// Determine if we are in a production-like environment (Render, Vercel, or explicitly set)
const isProduction = process.env.NODE_ENV === 'production' ||
  process.env.ON_RENDER === 'true' ||
  process.env.RENDER === 'true';

console.log(`[CONFIG] Environment: ${isProduction ? 'Production' : 'Development'}`);

// Trust proxy settings - Critical for Vercel/Render/Heroku
// Setting to true allows the app to correctly detect HTTPS behind load balancers
app.set("trust proxy", 1);

const sessionConfig = {
  secret: process.env.SESSION_SECRET || "doclink-secure-session-key-2024",
  resave: false,
  saveUninitialized: false, // Don't save empty sessions
  store: store,
  name: 'doclink.sid',
  proxy: true,
  unset: 'destroy', // Ensure session is deleted on logout
  cookie: {
    // secure: true is REQUIRED for SameSite=None. 
    // We force this to true because Render/Vercel always use HTTPS.
    // Note: This might break authentication on http://localhost if you aren't using https locally,
    // but the user's priority is fixing the PRODUCTION (Render) issue.
    // To support localhost specifically, we check if we are truly local.
    secure: process.env.NODE_ENV === 'production' || process.env.RENDER || process.env.VITE_API_URL !== '/',
    httpOnly: true, // Prevent JS access to cookie
    sameSite: (process.env.NODE_ENV === 'production' || process.env.RENDER || process.env.VITE_API_URL !== '/') ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    path: '/',
  }
};


app.use(session(sessionConfig));


// Debug Middleware to track JWT auth
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    const hasToken = !!(req.headers.authorization && req.headers.authorization.startsWith('Bearer'));
    console.log(`[JWT-DEBUG] ${req.method} ${req.path} | HasToken: ${hasToken}`);
  }
  next();
});

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
console.log('📋 Registering routes...');
app.use("/api/admin", adminRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/patient", patientRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Server is healthy", timestamp: new Date().toISOString() });
});

// Root route
app.get("/", (req, res) => {
  res.send(`
    <div style="font-family: sans-serif; text-align: center; padding: 50px;">
      <h1 style="color: #38b6ff;">DocLink API</h1>
      <p style="color: #666;">Backend Server is running successfully 🚀</p>
      <div style="margin-top: 20px; font-size: 12px; color: #999;">
        Status: Online | Environment: ${process.env.NODE_ENV || 'Development'}
      </div>
    </div>
  `);
});

// Catch-all 404
app.use((req, res) => {
  console.log(`❌ 404 - ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} not found`
  });
});

// Database connection
connectDB().then(() => {
  createAdmin();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('❌ Database connection failure:', err);
  process.exit(1);
});