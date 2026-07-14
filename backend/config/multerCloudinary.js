import { createUploader } from './uploadFactory.js';

// Doctor verification licence upload (images or PDF), content-validated.
const upload = createUploader({
  fieldPrefix: 'license',
  localDir: 'uploads/licenses',
  cloudFolder: 'doclink/licenses',
  allowedMimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'application/pdf'],
  allowedExts: ['.jpg', '.jpeg', '.png', '.gif', '.pdf'],
  imageTransformation: [
    { width: 1200, height: 1600, crop: 'limit' },
    { quality: 'auto' }
  ]
});

export default upload;
