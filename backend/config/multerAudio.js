import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads/temp directory exists
const uploadDir = path.join(__dirname, '../uploads/temp');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        // Only known audio extensions: the temp folder sits under /uploads.
        const raw = path.extname(file.originalname || '').toLowerCase();
        const ext = /^\.(webm|wav|mp3|mpeg|ogg|m4a|mp4|aac|flac)$/.test(raw) ? raw : '.webm';
        cb(null, 'audio-' + uniqueSuffix + ext);
    }
});

const uploadAudio = multer({
    storage: storage,
    limits: {
        fileSize: 25 * 1024 * 1024 // 25MB — longer voice notes
    },
    fileFilter: (req, file, cb) => {
        const mime = (file.mimetype || '').toLowerCase();
        const name = (file.originalname || '').toLowerCase();
        const allowed =
            mime.startsWith('audio/') ||
            mime === 'video/webm' || // Chrome sometimes labels webm audio this way
            mime === 'application/octet-stream' ||
            /\.(webm|wav|mp3|mpeg|ogg|m4a|mp4|aac|flac)$/i.test(name);

        if (allowed) {
            cb(null, true);
        } else {
            cb(new Error(`Invalid audio format (${mime || 'unknown'}). Please provide webm, wav, mp3, m4a or ogg.`));
        }
    }
});

export default uploadAudio;
