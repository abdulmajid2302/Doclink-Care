import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../uploads/chat-audio');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const raw = path.extname(file.originalname || '').toLowerCase();
    const ext = /^\.(webm|wav|mp3|mpeg|ogg|m4a|mp4|aac|flac)$/.test(raw) ? raw : '.webm';
    cb(null, 'voice-' + uniqueSuffix + ext);
  }
});

const chatAudioUpload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const name = (file.originalname || '').toLowerCase();
    const allowed =
      mime.startsWith('audio/') ||
      mime === 'video/webm' ||
      mime === 'application/octet-stream' ||
      /\.(webm|wav|mp3|mpeg|ogg|m4a|mp4|aac|flac)$/i.test(name);
    if (allowed) return cb(null, true);
    cb(new Error('Invalid audio format. Supported: webm, wav, mp3, m4a, ogg.'));
  }
});

export default chatAudioUpload;
