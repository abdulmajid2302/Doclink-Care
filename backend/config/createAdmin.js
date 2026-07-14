import Admin from "../Models/Admin.js";

// Bootstraps a single admin account ONLY when ADMIN_EMAIL and ADMIN_PASSWORD are
// provided via environment variables. No hardcoded default credentials are used.
const createAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    // No bootstrap credentials configured — skip silently.
    return;
  }

  const existing = await Admin.findOne({ email });
  if (existing) {
    console.log("Admin bootstrap: account already exists, skipping.");
    return;
  }

  const admin = new Admin({
    name: process.env.ADMIN_NAME || "System Admin",
    email,
    password, // hashed by the Admin model pre-save hook
    role: "admin"
  });

  await admin.save();
  console.log(`Admin bootstrap: created admin account for ${email}.`);
};

export default createAdmin;
