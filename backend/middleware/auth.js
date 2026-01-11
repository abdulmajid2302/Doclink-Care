import User from "../Models/user.js";

// Middleware to check if user is authenticated
export const requireAuth = async (req, res, next) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ 
        success: false,
        message: "Authentication required. Please login." 
      });
    }

    const user = await User.findById(req.session.userId).select("-password");
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "User not found. Please login again." 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(500).json({ 
      success: false,
      message: "Authentication error" 
    });
  }
};

// Middleware to check if user is admin
export const requireAdmin = async (req, res, next) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ 
        success: false,
        message: "Authentication required" 
      });
    }

    const user = await User.findById(req.session.userId);
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "User not found" 
      });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ 
        success: false,
        message: "Access denied. Admin privileges required." 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Admin middleware error:", error);
    res.status(500).json({ 
      success: false,
      message: "Authorization error" 
    });
  }
};

// Middleware to check if user is doctor
export const requireDoctor = async (req, res, next) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ 
        success: false,
        message: "Authentication required" 
      });
    }

    const user = await User.findById(req.session.userId);
    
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
    next();
  } catch (error) {
    console.error("Doctor middleware error:", error);
    res.status(500).json({ 
      success: false,
      message: "Authorization error" 
    });
  }
};

// Middleware to check if user is patient
export const requirePatient = async (req, res, next) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ 
        success: false,
        message: "Authentication required" 
      });
    }

    const user = await User.findById(req.session.userId);
    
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
    next();
  } catch (error) {
    console.error("Patient middleware error:", error);
    res.status(500).json({ 
      success: false,
      message: "Authorization error" 
    });
  }
};

export default requireAdmin;