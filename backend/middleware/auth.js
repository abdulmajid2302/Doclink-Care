import jwt from "jsonwebtoken";
import User from "../Models/user.js";

/**
 * JWT Authentication Middleware
 * Verifies JWT token from Authorization header
 */
export const requireAuth = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please login."
      });
    }

    // Extract token
    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from database
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found. Please login again."
      });
    }

    // Attach user to request
    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error.message);

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: "Invalid token. Please login again."
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: "Token expired. Please login again."
      });
    }

    res.status(500).json({
      success: false,
      message: "Authentication error"
    });
  }
};

/**
 * Admin Role Middleware
 * Requires user to be authenticated and have admin role
 */
export const requireAdmin = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    // Extract and verify token
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from database
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found"
      });
    }

    // Check admin role
    if (user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required."
      });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    console.error("Admin middleware error:", error.message);

    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    res.status(500).json({
      success: false,
      message: "Authorization error"
    });
  }
};

/**
 * Doctor Role Middleware
 * Requires user to be authenticated and have doctor or admin role
 */
export const requireDoctor = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found"
      });
    }

    if (user.role !== "doctor" && user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Doctor or admin privileges required."
      });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    console.error("Doctor middleware error:", error.message);

    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    res.status(500).json({
      success: false,
      message: "Authorization error"
    });
  }
};

/**
 * Patient Role Middleware
 * Requires user to be authenticated and have patient or admin role
 */
export const requirePatient = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found"
      });
    }

    if (user.role !== "patient" && user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Patient or admin privileges required."
      });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    console.error("Patient middleware error:", error.message);

    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    res.status(500).json({
      success: false,
      message: "Authorization error"
    });
  }
};

export default requireAdmin;