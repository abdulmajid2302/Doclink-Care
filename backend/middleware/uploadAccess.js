import path from 'path';
import { fileURLToPath } from 'url';
import MedicalRecord from '../Models/MedicalRecord.js';
import ChatMessage from '../Models/ChatMessage.js';
import ChatThread from '../Models/ChatThread.js';
import DataConsent from '../Models/DataConsent.js';
import Doctor from '../Models/Doctor.js';
import { requireAuth } from './authMiddleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');

const ADMIN_ROLES = new Set(['admin', 'superadmin']);

/**
 * Profile avatars are rendered on public pages (doctor directory, sign-in),
 * so they stay public by design — they carry no clinical data.
 * Everything under /uploads is otherwise sensitive.
 */
const PUBLIC_DIRS = new Set(['profiles']);

const sameId = (a, b) => String(a || '') === String(b || '');

const denied = (res) =>
  res.status(403).json({ success: false, message: 'Not allowed to access this file.' });

const notFound = (res) =>
  res.status(404).json({ success: false, message: 'File not found.' });

/** Escapes a filename for use inside a $regex literal. */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Authorizes one file read under /uploads.
 *
 * Historically this path was `express.static` with no token and no ownership
 * check, so any leaked URL gave permanent unauthenticated access to lab
 * reports, prescriptions, PMDC licences and chat media — bypassing the
 * DataConsent gating that the API itself enforces correctly.
 *
 * @returns {Promise<'allow'|'deny'|'missing'>}
 */
const authorize = async (req) => {
  const decodedPath = decodeURIComponent(req.path || '');
  const segments = decodedPath.split('/').filter(Boolean);
  const dir = segments[0] || '';
  const filename = path.basename(segments[segments.length - 1] || '');

  // Reject traversal and empty names before touching the database.
  if (!filename || decodedPath.includes('..') || segments.includes('..')) {
    return 'deny';
  }

  if (PUBLIC_DIRS.has(dir)) return 'allow';

  const user = req.user;
  const role = req.userRole;

  if (dir === 'records') {
    const record = await MedicalRecord.findOne({
      $or: [
        { 'file.filename': filename },
        { 'file.url': `/uploads/records/${filename}` },
      ],
    })
      .select('patientId')
      .lean();

    if (!record) return 'missing';
    if (sameId(record.patientId, user._id)) return 'allow';
    if (ADMIN_ROLES.has(role)) return 'allow';

    // A doctor may read a patient's file only through an approved consent,
    // mirroring getPatientRecord in medicalRecordController.
    if (role === 'doctor') {
      const consent = await DataConsent.findOne({
        patientId: record.patientId,
        doctorId: user._id,
        status: 'approved',
      })
        .select('_id')
        .lean();
      if (consent) return 'allow';
    }
    return 'deny';
  }

  if (dir === 'licenses') {
    if (ADMIN_ROLES.has(role)) return 'allow';
    if (role === 'doctor') {
      const doctor = await Doctor.findOne({
        $or: [
          { 'verificationDocument.filename': filename },
          { 'verificationDocument.path': `/uploads/licenses/${filename}` },
        ],
      })
        .select('_id')
        .lean();
      if (doctor && sameId(doctor._id, user._id)) return 'allow';
    }
    return 'deny';
  }

  if (dir === 'chat' || dir === 'chat-audio') {
    const message = await ChatMessage.findOne({
      'attachment.url': { $regex: escapeRegex(filename) },
    })
      .select('threadId')
      .lean();

    if (!message) return 'missing';

    const thread = await ChatThread.findOne({ _id: message.threadId })
      .select('patientId doctorId')
      .lean();

    if (!thread) return 'missing';
    if (sameId(thread.patientId, user._id)) return 'allow';
    if (sameId(thread.doctorId, user._id)) return 'allow';
    if (ADMIN_ROLES.has(role)) return 'allow';
    return 'deny';
  }

  // Unknown directory: refuse rather than guess.
  return 'deny';
};

/**
 * Mounted in front of express.static for /uploads.
 *
 * `requireAuth` reads the HttpOnly `doclink_token` cookie as well as the
 * Authorization header, so same-origin <img>/<a> requests authenticate
 * without any frontend change.
 */
export const uploadAccess = async (req, res, next) => {
  try {
    // Public directories (avatars) skip authentication entirely.
    const dir = decodeURIComponent(req.path || '').split('/').filter(Boolean)[0] || '';
    if (PUBLIC_DIRS.has(dir)) return next();

    await requireAuth(req, res, async () => {
      // Reached only after requireAuth has verified the caller.
      try {
        const verdict = await authorize(req);
        if (verdict === 'allow') return next();
        if (verdict === 'missing') return notFound(res);
        return denied(res);
      } catch (err) {
        if (!res.headersSent) next(err);
      }
    });
  } catch (err) {
    if (!res.headersSent) next(err);
  }
};

export { UPLOAD_ROOT };
