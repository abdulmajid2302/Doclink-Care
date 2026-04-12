import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/licenses');

    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'license-' + uniqueSuffix + ext);
  }
});

// File filter - secure validation for medical licenses
const fileFilter = (req, file, cb) => {
  // Accept images and PDFs only with double-check on extension
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'application/pdf'];
  const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.pdf'];

  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype;

  if (allowedMimes.includes(mime) && allowedExts.includes(ext)) {
    console.log(`📄 [LICENSE_UPLOAD] Authorized Document: ${file.originalname} (${mime})`);
    cb(null, true);
  } else {
    console.error(`🔒 [SECURITY_ALERT] Blocked Illegal Document: ${file.originalname} (Attempted Type: ${mime})`);
    cb(new Error('Security Block: Only JPG, PNG, GIF, and PDF files are allowed.'), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1 // Only one file
  }
});

export default upload;