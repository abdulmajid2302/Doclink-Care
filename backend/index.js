import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import createAdmin from "./config/createAdmin.js";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import cookieParser from "cookie-parser";
import session from "express-session";

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || "your-secret-key",
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Admin routes
app.use("/api/admin", adminRoutes);

// Database connection + create initial admin
connectDB().then(() => {
  createAdmin();
});

// Test route
app.get("/", (req, res) => res.send("Backend running successfully"));
app.get("/api/test", (req, res) => res.json({ message: "Frontend connected" }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));