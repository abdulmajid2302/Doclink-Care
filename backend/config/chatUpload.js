import { createUploader } from './uploadFactory.js';

// Chat photo attachments (patient symptom photos / doctor report snapshots).
// Content is verified via magic bytes before persist (#44).
const chatUpload = createUploader({
  fieldPrefix: 'chat',
  localDir: 'uploads/chat',
  cloudFolder: 'doclink/chat',
  allowedMimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  allowedExts: ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
  imageTransformation: [{ width: 1600, height: 1600, crop: 'limit' }, { quality: 'auto' }]
});

export default chatUpload;