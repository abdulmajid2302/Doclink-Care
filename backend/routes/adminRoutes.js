import express from "express";
import bcrypt from "bcryptjs";
import User from "../Models/user.js";
import requireAdmin from "../middleware/auth.js";

const router = express.Router();

// ✅ FIXED: Admin Signup - Only allows creation of admin accounts
router.post("/signup", async (req, res) => {
  const { name, email, password, secretKey } = req.body;

  try {
    // Only allow admin creation with a secret key (for security)
    if (secretKey !== process.env.ADMIN_SECRET_KEY) {
      return res.status(403).json({ message: "Unauthorized admin creation" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create admin user - MUST set role to "admin"
    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin", // Explicitly set to admin
      isVerified: true,
    });

    res.status(201).json({ 
      message: "Admin account created successfully", 
      adminId: admin._id,
      role: admin.role 
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ FIXED: Admin Login - Properly validates admin role
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Find user by email
    const user = await User.findOne({ email });
    
    // 2. Check if user exists
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 3. VERIFY USER IS ADMIN
    if (user.role !== "admin") {
      return res.status(403).json({ 
        message: "Access denied. Admin privileges required." 
      });
    }

    // 4. Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 5. Create session
    req.session.userId = user._id;
    req.session.userRole = user.role;

    res.json({ 
      message: "Admin login successful", 
      adminId: user._id,
      name: user.name,
      role: user.role,
      email: user.email
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Admin logout
router.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Logout failed" });
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Logout successful" });
  });
});

// ✅ Get current admin (protected)
router.get("/me", requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Get pending doctor requests (protected)
router.get("/doctor-requests", requireAdmin, async (req, res) => {
  try {
    const requests = await User.find({ 
      role: "doctor", 
      isVerified: false 
    }).select("name email _id");
    
    res.json(requests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch doctor requests" });
  }
});

// ✅ Verify doctor (protected)
router.put("/verify-doctor/:id", requireAdmin, async (req, res) => {
  try {
    const doctor = await User.findOneAndUpdate(
      { _id: req.params.id, role: "doctor" },
      { isVerified: true },
      { new: true }
    );
    
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }
    
    res.json({ message: "Doctor verified successfully", doctor });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Verification failed" });
  }
});

// ✅ Reject doctor (protected)
router.delete("/reject-doctor/:id", requireAdmin, async (req, res) => {
  try {
    const doctor = await User.findOneAndDelete({ 
      _id: req.params.id, 
      role: "doctor",
      isVerified: false 
    });
    
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }
    
    res.json({ message: "Doctor rejected successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Rejection failed" });
  }
});

export default router;