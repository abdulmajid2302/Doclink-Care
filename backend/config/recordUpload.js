import { createUploader } from './uploadFactory.js';

// Medical Data Passport uploads — lab reports, prescriptions, radiology images,
// referral letters and general medical documents (images + PDF).
// Content is verified via magic bytes before persisting (#44).
const recordUpload = createUploader({
  fieldPrefix: 'record',
  localDir: 'uploads/records',
  cloudFolder: 'doclink/records',
  allowedMimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'],
  allowedExts: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
  imageTransformation: [
    { width: 2400, height: 2400, crop: 'limit' },
    { quality: 'auto' }
  ]
});

export default recordUpload;
