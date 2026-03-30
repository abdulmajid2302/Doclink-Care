import Admin from "../Models/Admin.js";

const createAdmin = async () => {
  const plainPassword = "Admin@123";

  let admin = await Admin.findOne({ email: "admin@system.com" });

  if (admin) {
    // Password reset part removed per user request (remove testing cases already shwo)
    console.log("System Admin already exists in dedicated Admin collection.");
    return;
  }

  // Create new admin in dedicated collection if none exists
  admin = new Admin({
    name: "System Admin",
    email: "admin@system.com",
    password: plainPassword,
    role: "admin"
  });

  await admin.save();

  console.log("✅ Initial Admin Created in Dedicated Collection - Email: admin@system.com, Password: Admin@123");
};

export default createAdmin;