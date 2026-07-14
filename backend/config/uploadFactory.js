import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { isContentAllowed } from '../utils/fileSignature.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure Cloudinary (SDK auto-reads CLOUDINARY_URL when present)
if (!process.env.CLOUDINARY_URL) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

const useCloudinary = process.env.USE_CLOUDINARY === 'true';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const uploadBufferToCloudinary = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) =>
      err ? reject(err) : resolve(result)
    );
    stream.end(buffer);
  });

/**
 * Build a hardened upload handler.
 *
 * Security properties:
 *  - Files are buffered in memory, then their real content is verified against
 *    the allow-list (magic bytes) before anything is persisted (#44).
 *  - Extension + declared MIME must both be in the allow-list (defense in depth).
 *  - The stored filename is generated server-side (random), never derived from
 *    the untrusted original name (#46).
 *  - Size and count are capped.
 *
 * The resulting `req.file` keeps the same shape controllers already rely on
 * (`path`, `filename`, `mimetype`, `size`, `originalname`): in production
 * `path` is the Cloudinary secure URL; locally it is the absolute disk path.
 */
export const createUploader = ({
  fieldPrefix,
  localDir,
  cloudFolder,
  allowedMimes,
  allowedExts,
  imageTransformation
}) => {
  const multerInstance = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE, files: 1 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const mime = (file.mimetype || '').toLowerCase();
      if (allowedMimes.includes(mime) && allowedExts.includes(ext)) {
        return cb(null, true);
      }
      cb(new Error(`Invalid file type. Allowed: ${allowedExts.join(', ')}`));
    }
  });

  const processUpload = async (req, res, next) => {
    try {
      if (!req.file || !req.file.buffer) return next();

      // Verify the real content, not just the claimed type.
      if (!isContentAllowed(req.file.buffer, allowedMimes)) {
        return res.status(415).json({
          success: false,
          message: 'File content does not match an allowed file type.'
        });
      }

      const ext = path.extname(req.file.originalname || '').toLowerCase();
      const safeStem = `${fieldPrefix}-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
      const isImage = (req.file.mimetype || '').startsWith('image/');

      if (useCloudinary) {
        const result = await uploadBufferToCloudinary(req.file.buffer, {
          folder: cloudFolder,
          resource_type: isImage ? 'image' : 'raw',
          public_id: safeStem,
          transformation: isImage ? imageTransformation : undefined
        });
        req.file.path = result.secure_url;
        req.file.filename = result.public_id;
      } else {
        const dir = path.join(__dirname, '..', localDir);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const safeName = `${safeStem}${ext}`;
        const dest = path.join(dir, safeName);
        fs.writeFileSync(dest, req.file.buffer);
        req.file.path = dest;
        req.file.filename = safeName;
      }

      // Release the in-memory buffer once persisted.
      req.file.buffer = undefined;
      next();
    } catch (err) {
      console.error('[UPLOAD] Processing failed:', err.message);
      res.status(500).json({ success: false, message: 'File upload failed. Please try again.' });
    }
  };

  // Return a middleware array so existing routes keep calling `.single(field)`.
  return {
    single(fieldName) {
      return [multerInstance.single(fieldName), processUpload];
    }
  };
};

export default createUploader;
