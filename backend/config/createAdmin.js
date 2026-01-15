import User from "../Models/user.js";

const createAdmin = async () => {
  const plainPassword = "Admin@123";

  let admin = await User.findOne({ email: "admin@system.com" });

  if (admin) {
    // Reset password to known default using model middleware (hash once)
    admin.password = plainPassword;
    await admin.save();
    console.log("Admin already exists - password reset to default (Admin@123)");
    return;
  }

  // Create admin with plain password; User pre-save middleware will hash it
  admin = new User({
    name: "System Admin",
    email: "admin@system.com",
    password: plainPassword,
    role: "admin",
    isVerified: true,
  });

  await admin.save();

  console.log("Initial Admin Created - Email: admin@system.com, Password: Admin@123");
};

export default createAdmin;