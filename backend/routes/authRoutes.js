import express from 'express';
import { verifyDeviceSignIn, resendDeviceCode } from '../Controller/deviceController.js';

const router = express.Router();

// New-device sign-in: confirm the emailed 6-digit code, or ask for a new one.
router.post('/device/verify', verifyDeviceSignIn);
router.post('/device/resend', resendDeviceCode);

export default router;
