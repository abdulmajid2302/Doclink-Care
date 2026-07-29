import { createUploader } from './uploadFactory.js';

// Profile image upload (images only), content-validated.
const uploadProfile = createUploader({
  fieldPrefix: 'profile',
  localDir: 'uploads/profiles',
  cloudFolder: 'doclink/profiles',
  allowedMimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  allowedExts: ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
  imageTransformation: [
    { width: 500, height: 500, crop: 'limit' },
    { quality: 'auto', fetch_format: 'auto' }
  ]
});

export default uploadProfile;
