import Admin from "../Models/Admin.js";

const createAdmin = async () => {
  // SECURITY: Removed hardcoded credentials for production safety
  // Admin creation should be done manually via secure signup endpoint with ADMIN_SECRET_KEY
  // This function now only checks if admin exists without creating default accounts
  
  const adminCount = await Admin.countDocuments();
  
  if (adminCount === 0) {
    console.log("⚠️  No admin accounts found. Use the admin signup endpoint with ADMIN_SECRET_KEY to create the first admin.");
  } else {
    console.log(`✅ Admin system active: ${adminCount} admin account(s) exist.`);
  }
};

export default createAdmin;