import bcrypt from "bcryptjs";
import User from "../Models/user.js";

const createAdmin = async () => {
  const adminExists = await User.findOne({ email: "admin@system.com" });
  if (adminExists) {
    console.log("Admin already exists");
    return;
  }

  const hashedPassword = await bcrypt.hash("Admin@123", 10);

  await User.create({
    name: "System Admin",
    email: "admin@system.com",
    password: hashedPassword,
    role: "admin",
    isVerified: true,
  });

  console.log("Initial Admin Created - Email: admin@system.com, Password: Admin@123");
};

export default createAdmin;