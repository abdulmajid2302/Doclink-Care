import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure Cloudinary
if (process.env.CLOUDINARY_URL) {
    // Cloudinary SDK automatically picks up CLOUDINARY_URL from process.env
} else {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });
}

// Determine if we should use Cloudinary or local storage
const useCloudinary = process.env.USE_CLOUDINARY === 'true';

let storage;
let fileFilter;

if (useCloudinary) {
    // PRODUCTION: Cloudinary Storage
    storage = new CloudinaryStorage({
        cloudinary: cloudinary,
        params: async (req, file) => {
            // Determine resource type based on file mimetype
            const isImage = file.mimetype.startsWith('image/');

            return {
                folder: 'doclink/profiles', // Folder name in Cloudinary
                allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
                resource_type: isImage ? 'image' : 'raw', // 'raw' for non-images like PDFs
                transformation: isImage ? [
                    { width: 500, height: 500, crop: 'limit' }, // Resize large images
                    { quality: 'auto' } // Automatic quality optimization
                ] : undefined,
                public_id: `profile-${Date.now()}-${Math.round(Math.random() * 1E9)}`
            };
        }
    });

    // File filter for Cloudinary
    fileFilter = (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files (JPG, PNG, GIF, WEBP) are allowed'), false);
        }
    };
} else {
    // 🔧 LOCAL DEVELOPMENT: Disk Storage
    storage = multer.diskStorage({
        destination: function (req, file, cb) {
            const uploadDir = path.join(__dirname, '../uploads/profiles');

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
            cb(null, 'profile-' + uniqueSuffix + ext);
        }
    });

    // File filter for local storage
    fileFilter = (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files (JPG, PNG, GIF, WEBP) are allowed'), false);
        }
    };
}

// Configure multer for profile images
const uploadProfile = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
        files: 1 // Only one file
    }
});

// Log which storage is being used
console.log(`📸 Profile Upload Storage: ${useCloudinary ? 'Cloudinary (Production)' : 'Disk (Local Development)'}`);

export default uploadProfile;
