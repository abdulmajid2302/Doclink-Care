import Patient from '../Models/Patient.js';
import Doctor from '../Models/Doctor.js';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import { confirmDeviceChallenge, resendDeviceChallenge } from '../utils/deviceTrust.js';
import { recordAudit } from '../utils/auditLog.js';
import { completePatientLogin } from './patientController.js';
import { completeDoctorLogin } from './doctorController.js';
import { completeAssistantLogin } from './clinicController.js';

const MODELS = { patient: Patient, doctor: Doctor, assistant: ClinicAssistant };

/**
 * POST /api/auth/device/verify { challengeId, code }
 * Confirms the emailed code for a new-device sign-in and, if the account is
 * still allowed to sign in, finishes the sign-in exactly as the login route
 * would (same token, session and payload).
 */
export const verifyDeviceSignIn = async (req, res) => {
  try {
    const result = await confirmDeviceChallenge(req, req.body?.challengeId, req.body?.code);
    if (!result.challenge) {
      return res.status(result.status).json({ success: false, message: result.message });
    }
    const { challenge } = result;
    const Model = MODELS[challenge.role];
    const user = Model ? await Model.findById(challenge.userId) : null;

    // The account may have changed while the code was in the inbox.
    if (!user || user.isDeleted) {
      return res.status(403).json({ success: false, message: 'This account is no longer available.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ success: false, message: 'Your account has been suspended. Please contact admin.', suspended: true });
    }
    if (challenge.role === 'doctor' && !user.isApproved) {
      return res.status(403).json({ success: false, message: 'Your account is pending admin approval.', verificationStatus: user.verificationStatus });
    }
    if (challenge.role === 'assistant' && !user.isActive) {
      return res.status(403).json({ success: false, message: 'Your assistant account is deactivated. Please contact your doctor.' });
    }

    await recordAudit({ action: `${challenge.role}.login.device_verified`, actorId: user._id, actorRole: challenge.role, actorEmail: user.email, req, metadata: { deviceLabel: challenge.deviceLabel } });

    if (challenge.role === 'patient') return completePatientLogin(req, res, user, user.email);
    if (challenge.role === 'doctor') return completeDoctorLogin(req, res, user, user.email);
    return completeAssistantLogin(req, res, user, user.email);
  } catch (error) {
    console.error('[Device] verify error:', error.message);
    return res.status(500).json({ success: false, message: 'Could not verify the code. Please try again.' });
  }
};

/** POST /api/auth/device/resend { challengeId } */
export const resendDeviceCode = async (req, res) => {
  try {
    const result = await resendDeviceChallenge(req.body?.challengeId, async (challenge) => {
      const Model = MODELS[challenge.role];
      const user = Model ? await Model.findById(challenge.userId).select('name').lean() : null;
      return user?.name;
    });
    return res.status(result.status).json({ success: result.status === 200, message: result.message });
  } catch (error) {
    console.error('[Device] resend error:', error.message);
    return res.status(500).json({ success: false, message: 'Could not send a new code.' });
  }
};
