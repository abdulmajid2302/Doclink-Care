import fs from 'fs';
import MedicalRecord from '../Models/MedicalRecord.js';
import DataConsent from '../Models/DataConsent.js';
import RecordAccessLog from '../Models/RecordAccessLog.js';
import Appointment from '../Models/Appointment.js';
import ChatThread from '../Models/ChatThread.js';
import Review from '../Models/Review.js';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';
import { getOpenAIClient, OPENAI_MODEL, chatParams } from '../utils/openaiClient.js';
import { formatDoctorName } from '../utils/doctorName.js';

/**
 * Medical Data Passport + patient-controlled permissions + Healthcare Journey.
 *
 * Safety notes:
 *  - The original uploaded file is always preserved; extracted data is additive.
 *  - AI extraction only structures what is printed on the document — it never
 *    diagnoses or interprets results.
 *  - Doctors only ever see records the patient explicitly approved sharing.
 */

const RECORD_TYPES = ['lab', 'prescription', 'radiology', 'consultation', 'referral', 'vaccination', 'document'];
const CONSENT_SCOPES = [...RECORD_TYPES, 'all'];

const escapeRegex = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFileUrl = (req) =>
  process.env.USE_CLOUDINARY === 'true'
    ? req.file.path
    : `/uploads/records/${req.file.filename}`;

const normalizeDate = (value, fallback = new Date()) => {
  if (!value) return fallback;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d;
};

/* ────────────────────────────────────────────────────────────
   AI document extraction (best effort — never blocks saving)
   ──────────────────────────────────────────────────────────── */

const readImageAsDataUrl = async (file) => {
  const mime = (file.mimetype || '').toLowerCase();
  if (!mime.startsWith('image/')) return null; // PDFs are stored as-is
  try {
    let buffer;
    if (process.env.USE_CLOUDINARY === 'true') {
      const resp = await fetch(file.path);
      if (!resp.ok) return null;
      buffer = Buffer.from(await resp.arrayBuffer());
    } else {
      buffer = fs.readFileSync(file.path);
    }
    return `data:${mime};base64,${buffer.toString('base64')}`;
  } catch (err) {
    console.warn('[Passport] could not read image for extraction:', err.message);
    return null;
  }
};

const sanitizeFields = (fields) => {
  if (!Array.isArray(fields)) return [];
  const allowedFlags = ['normal', 'low', 'high', 'critical', 'unknown'];
  return fields
    .filter((f) => f && (f.name || f.value))
    .slice(0, 80)
    .map((f) => ({
      name: String(f.name || '').slice(0, 200),
      value: String(f.value ?? '').slice(0, 200),
      unit: f.unit ? String(f.unit).slice(0, 50) : undefined,
      referenceRange: f.referenceRange ? String(f.referenceRange).slice(0, 100) : undefined,
      flag: allowedFlags.includes(f.flag) ? f.flag : 'unknown'
    }));
};

const extractRecordData = async ({ dataUrl, type }) => {
  const client = getOpenAIClient();
  const isLab = type === 'lab';
  const prompt = isLab
    ? 'You are a medical document data extractor. Extract the data printed on this lab report image. ' +
      'Return ONLY a JSON object: {"summary": string (max 2 sentences), "fields": [{"name": string, ' +
      '"value": string, "unit": string|null, "referenceRange": string|null, "flag": "normal"|"low"|"high"|"critical"|"unknown"}]}. ' +
      'Use null where information is absent. Copy values exactly as printed. Do not diagnose or interpret beyond the printed values.'
    : 'You are a medical document data extractor. Extract the key content printed on this medical document image. ' +
      'Return ONLY a JSON object: {"summary": string (max 3 sentences), "fields": []}. ' +
      'Do not diagnose, prescribe or interpret.';

  const completion = await client.chat.completions.create(chatParams({
    model: OPENAI_MODEL,
    max_tokens: 1500,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: dataUrl } }
        ]
      }
    ]
  }));

  const parsed = JSON.parse(completion?.choices?.[0]?.message?.content || '{}');
  const fields = sanitizeFields(parsed.fields);
  return {
    summary: String(parsed.summary || '').slice(0, 4000),
    fields,
    status: isLab ? (fields.length ? 'complete' : 'partial') : 'partial',
    extractedAt: new Date(),
    model: OPENAI_MODEL
  };
};

const runExtractionInBackground = (recordId, file, type) => {
  setImmediate(async () => {
    try {
      const dataUrl = await readImageAsDataUrl(file);
      if (!dataUrl) return;
      const extracted = await extractRecordData({ dataUrl, type });
      await MedicalRecord.updateOne({ _id: recordId }, { $set: { extracted } });
    } catch (err) {
      console.warn('[Passport] extraction failed:', err.message);
      await MedicalRecord.updateOne(
        { _id: recordId },
        {
          $set: {
            extracted: { summary: '', fields: [], status: 'failed', extractedAt: new Date() }
          }
        }
      ).catch(() => {});
    }
  });
};

/* ────────────────────────────────────────────────────────────
   Patient — Medical Data Passport CRUD
   ──────────────────────────────────────────────────────────── */

export const listMedicalRecords = async (req, res) => {
  try {
    const patientId = req.user._id;
    const { type, q, from, to, limit } = req.query;

    const filter = { patientId, isDeleted: false };
    if (type && RECORD_TYPES.includes(type)) filter.type = type;
    if (q && String(q).trim()) {
      const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ title: rx }, { source: rx }, { 'extracted.summary': rx }];
    }
    if (from || to) {
      filter.recordDate = {};
      if (from) filter.recordDate.$gte = normalizeDate(from, new Date(0));
      if (to) filter.recordDate.$lte = normalizeDate(to, new Date());
    }

    const capped = Math.min(parseInt(limit, 10) || 200, 500);
    const records = await MedicalRecord.find(filter)
      .sort({ recordDate: -1, createdAt: -1 })
      .limit(capped)
      .lean();

    const statsAgg = await MedicalRecord.aggregate([
      { $match: { patientId: req.user._id, isDeleted: false } },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);
    const stats = { total: 0, byType: {} };
    for (const row of statsAgg) {
      stats.total += row.count;
      stats.byType[row._id] = row.count;
    }

    return res.json({ success: true, data: { records, stats } });
  } catch (err) {
    console.error('[Passport] listMedicalRecords error:', err);
    return res.status(500).json({ success: false, message: 'Could not load your medical records.' });
  }
};

export const createMedicalRecord = async (req, res) => {
  try {
    const patientId = req.user._id;
    const { type, title, description, recordDate, source } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'A record title is required.' });
    }

    const record = await MedicalRecord.create({
      patientId,
      type: RECORD_TYPES.includes(type) ? type : 'document',
      title: String(title).trim().slice(0, 200),
      description: description ? String(description).trim().slice(0, 2000) : undefined,
      source: source ? String(source).trim().slice(0, 200) : undefined,
      recordDate: normalizeDate(recordDate),
      file: req.file
        ? {
            url: buildFileUrl(req),
            filename: req.file.filename,
            originalName: (req.file.originalname || '').slice(0, 300),
            mimeType: req.file.mimetype,
            size: req.file.size || 0
          }
        : undefined,
      extracted: { summary: '', fields: [], status: req.file ? 'pending' : 'none' }
    });

    // AI extraction runs in the background so saving is never blocked.
    if (req.file && (req.file.mimetype || '').toLowerCase().startsWith('image/')) {
      runExtractionInBackground(record._id, req.file, record.type);
    } else if (req.file) {
      record.extracted = { summary: '', fields: [], status: 'none', extractedAt: new Date() };
      await record.save();
    }

    return res.status(201).json({
      success: true,
      message: 'Record added to your Medical Data Passport.',
      data: record
    });
  } catch (err) {
    console.error('[Passport] createMedicalRecord error:', err);
    return res.status(500).json({ success: false, message: 'Could not save the record.' });
  }
};

export const getMedicalRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findOne({
      _id: req.params.id,
      patientId: req.user._id,
      isDeleted: false
    }).lean();
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    return res.json({ success: true, data: record });
  } catch (err) {
    console.error('[Passport] getMedicalRecord error:', err);
    return res.status(500).json({ success: false, message: 'Could not load the record.' });
  }
};

export const updateMedicalRecord = async (req, res) => {
  try {
    const { type, title, description, recordDate, source } = req.body;
    const record = await MedicalRecord.findOne({
      _id: req.params.id,
      patientId: req.user._id,
      isDeleted: false
    });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ success: false, message: 'A record title is required.' });
      }
      record.title = String(title).trim().slice(0, 200);
    }
    if (type !== undefined && RECORD_TYPES.includes(type)) record.type = type;
    if (description !== undefined) record.description = String(description).trim().slice(0, 2000);
    if (source !== undefined) record.source = String(source).trim().slice(0, 200);
    if (recordDate !== undefined) record.recordDate = normalizeDate(recordDate, record.recordDate);

    await record.save();
    return res.json({ success: true, message: 'Record updated.', data: record });
  } catch (err) {
    console.error('[Passport] updateMedicalRecord error:', err);
    return res.status(500).json({ success: false, message: 'Could not update the record.' });
  }
};

export const deleteMedicalRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findOne({
      _id: req.params.id,
      patientId: req.user._id,
      isDeleted: false
    });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    record.isDeleted = true;
    await record.save();
    return res.json({ success: true, message: 'Record removed from your passport.' });
  } catch (err) {
    console.error('[Passport] deleteMedicalRecord error:', err);
    return res.status(500).json({ success: false, message: 'Could not delete the record.' });
  }
};

/* ────────────────────────────────────────────────────────────
   Patient — controlled sharing (consent) + access audit
   ──────────────────────────────────────────────────────────── */

export const listAccessRequests = async (req, res) => {
  try {
    const consents = await DataConsent.find({ patientId: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate('doctorId', 'name specialization profileImage city')
      .populate('recordIds', 'title type recordDate')
      .lean();

    const data = consents.map((c) => ({
      _id: c._id,
      status: c.status,
      scopes: c.scopes,
      recordIds: Array.isArray(c.recordIds) ? c.recordIds.map((r) => String(r._id || r)) : [],
      sharedRecords: Array.isArray(c.recordIds)
        ? c.recordIds
            .filter((r) => r && typeof r === 'object' && r.title)
            .map((r) => ({ _id: r._id, title: r.title, type: r.type, recordDate: r.recordDate }))
        : [],
      reason: c.reason,
      requestedBy: c.requestedBy,
      createdAt: c.createdAt,
      decidedAt: c.decidedAt,
      revokedAt: c.revokedAt,
      doctor: c.doctorId
        ? {
            _id: c.doctorId._id,
            name: c.doctorId.name,
            specialization: c.doctorId.specialization,
            profileImage: c.doctorId.profileImage,
            city: c.doctorId.city
          }
        : null
    }));

    const counts = {
      pending: data.filter((c) => c.status === 'pending').length,
      approved: data.filter((c) => c.status === 'approved').length
    };

    return res.json({ success: true, data: { requests: data, counts } });
  } catch (err) {
    console.error('[Passport] listAccessRequests error:', err);
    return res.status(500).json({ success: false, message: 'Could not load sharing requests.' });
  }
};

export const shareWithDoctor = async (req, res) => {
  try {
    const { doctorId, scopes, recordIds, reason } = req.body || {};
    if (!doctorId) {
      return res.status(400).json({ success: false, message: 'Please select a doctor.' });
    }

    const doctor = await Doctor.findOne({
      _id: doctorId,
      isApproved: true,
      isDeleted: { $ne: true },
      isSuspended: { $ne: true }
    }).select('_id name');

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    // If specific recordIds are provided, validate they belong to this patient.
    let validRecordIds = [];
    if (Array.isArray(recordIds) && recordIds.length > 0) {
      const owned = await MedicalRecord.find({
        _id: { $in: recordIds },
        patientId: req.user._id,
        isDeleted: false
      })
        .select('_id type')
        .lean();
      if (owned.length === 0) {
        return res.status(400).json({ success: false, message: 'Selected record(s) not found.' });
      }
      validRecordIds = owned.map((r) => r._id);
    }

    const cleanScopes = Array.isArray(scopes)
      ? scopes.filter((s) => CONSENT_SCOPES.includes(s))
      : [];
    const finalScopes = validRecordIds.length
      ? []
      : cleanScopes.length
        ? cleanScopes
        : ['all'];
    const cleanReason = reason ? String(reason).trim().slice(0, 500) : 'Shared directly by patient';

    let consent = await DataConsent.findOne({
      patientId: req.user._id,
      doctorId: doctor._id,
      status: { $in: ['pending', 'approved'] }
    });

    if (consent) {
      consent.scopes = finalScopes;
      consent.recordIds = validRecordIds;
      consent.status = 'approved';
      consent.requestedBy = 'patient';
      consent.reason = cleanReason;
      consent.decidedAt = new Date();
      await consent.save();
    } else {
      consent = await DataConsent.create({
        patientId: req.user._id,
        doctorId: doctor._id,
        scopes: finalScopes,
        recordIds: validRecordIds,
        reason: cleanReason,
        status: 'approved',
        requestedBy: 'patient',
        decidedAt: new Date()
      });
    }

    const msg = validRecordIds.length
      ? `Shared ${validRecordIds.length} specific ${validRecordIds.length === 1 ? 'record' : 'records'} with ${formatDoctorName(doctor.name)}.`
      : `Records shared with ${formatDoctorName(doctor.name)}.`;

    return res.status(201).json({
      success: true,
      message: msg,
      data: consent
    });
  } catch (err) {
    console.error('[Passport] shareWithDoctor error:', err);
    return res.status(500).json({ success: false, message: 'Could not share records.' });
  }
};

export const decideAccessRequest = async (req, res) => {
  try {
    const { decision } = req.body;
    if (!['approve', 'deny'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be approve or deny.' });
    }

    const consent = await DataConsent.findOne({ _id: req.params.id, patientId: req.user._id });
    if (!consent) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }
    if (consent.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'This request has already been handled.' });
    }

    consent.status = decision === 'approve' ? 'approved' : 'denied';
    consent.decidedAt = new Date();
    await consent.save();

    return res.json({
      success: true,
      message:
        decision === 'approve'
          ? 'Access granted. The doctor can now view the shared record types.'
          : 'Request declined. No records were shared.',
      data: { _id: consent._id, status: consent.status }
    });
  } catch (err) {
    console.error('[Passport] decideAccessRequest error:', err);
    return res.status(500).json({ success: false, message: 'Could not update the request.' });
  }
};

export const revokeAccessRequest = async (req, res) => {
  try {
    const consent = await DataConsent.findOne({ _id: req.params.id, patientId: req.user._id });
    if (!consent) {
      return res.status(404).json({ success: false, message: 'Sharing record not found.' });
    }
    if (consent.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Only active sharing can be revoked.' });
    }

    consent.status = 'revoked';
    consent.revokedAt = new Date();
    consent.decidedAt = consent.decidedAt || new Date();
    await consent.save();

    return res.json({
      success: true,
      message: 'Access revoked. The doctor can no longer view your records.',
      data: { _id: consent._id, status: consent.status }
    });
  } catch (err) {
    console.error('[Passport] revokeAccessRequest error:', err);
    return res.status(500).json({ success: false, message: 'Could not revoke access.' });
  }
};

export const getAccessAudit = async (req, res) => {
  try {
    const logs = await RecordAccessLog.find({ patientId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('doctorId', 'name specialization profileImage')
      .populate('recordId', 'title type')
      .lean();

    const data = logs.map((l) => ({
      _id: l._id,
      action: l.action,
      createdAt: l.createdAt,
      doctor: l.doctorId
        ? {
            _id: l.doctorId._id,
            name: l.doctorId.name,
            specialization: l.doctorId.specialization,
            profileImage: l.doctorId.profileImage
          }
        : null,
      record: l.recordId ? { _id: l.recordId._id, title: l.recordId.title, type: l.recordId.type } : null
    }));

    return res.json({ success: true, data });
  } catch (err) {
    console.error('[Passport] getAccessAudit error:', err);
    return res.status(500).json({ success: false, message: 'Could not load the access history.' });
  }
};

/* ────────────────────────────────────────────────────────────
   Doctor — request access / read shared records (consent-gated)
   ──────────────────────────────────────────────────────────── */

export const requestRecordAccess = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { patientId, scopes, reason } = req.body;

    if (!patientId) {
      return res.status(400).json({ success: false, message: 'A patient is required.' });
    }
    const patient = await Patient.findById(patientId).select('name isDeleted').lean();
    if (!patient || patient.isDeleted) {
      return res.status(404).json({ success: false, message: 'Patient not found.' });
    }

    const cleanScopes = (Array.isArray(scopes) ? scopes : [])
      .filter((s) => CONSENT_SCOPES.includes(s));
    if (cleanScopes.length === 0) {
      return res.status(400).json({ success: false, message: 'Select at least one record type to request.' });
    }

    const existing = await DataConsent.findOne({
      patientId,
      doctorId,
      status: { $in: ['pending', 'approved'] }
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message:
          existing.status === 'pending'
            ? 'You already have a pending request for this patient.'
            : 'This patient has already shared their records with you.'
      });
    }

    const consent = await DataConsent.create({
      patientId,
      doctorId,
      scopes: cleanScopes,
      reason: reason ? String(reason).trim().slice(0, 500) : undefined,
      status: 'pending',
      requestedBy: 'doctor'
    });

    return res.status(201).json({
      success: true,
      message: 'Access request sent to the patient for approval.',
      data: { _id: consent._id, status: consent.status, scopes: consent.scopes }
    });
  } catch (err) {
    console.error('[Passport] requestRecordAccess error:', err);
    return res.status(500).json({ success: false, message: 'Could not send the access request.' });
  }
};

export const listDoctorAccessRequests = async (req, res) => {
  try {
    const consents = await DataConsent.find({ doctorId: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate('patientId', 'name gender dateOfBirth phone')
      .lean();

    const data = consents.map((c) => ({
      _id: c._id,
      status: c.status,
      scopes: c.scopes,
      reason: c.reason,
      createdAt: c.createdAt,
      decidedAt: c.decidedAt,
      revokedAt: c.revokedAt,
      patient: c.patientId
        ? {
            _id: c.patientId._id,
            name: c.patientId.name,
            gender: c.patientId.gender,
            dateOfBirth: c.patientId.dateOfBirth,
            phone: c.patientId.phone
          }
        : null
    }));

    return res.json({ success: true, data });
  } catch (err) {
    console.error('[Passport] listDoctorAccessRequests error:', err);
    return res.status(500).json({ success: false, message: 'Could not load access requests.' });
  }
};

const findApprovedConsent = (patientId, doctorId) =>
  DataConsent.findOne({ patientId, doctorId, status: 'approved' });

const consentCoversRecord = (consent, record) => {
  if (Array.isArray(consent.recordIds) && consent.recordIds.length > 0) {
    const target = String(record._id);
    return consent.recordIds.some((id) => String(id) === target);
  }
  return consent.scopes.includes('all') || consent.scopes.includes(record.type);
};

const logAccess = async (patientId, doctorId, action, recordId, consentId, req) => {
  try {
    await RecordAccessLog.create({
      patientId,
      doctorId,
      action,
      recordId: recordId || null,
      consentId: consentId || null,
      ip: req.ip,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 300)
    });
  } catch (err) {
    console.warn('[Passport] access log failed:', err.message);
  }
};

export const getPatientRecords = async (req, res) => {
  try {
    const { patientId } = req.params;
    const doctorId = req.user._id;

    const consent = await findApprovedConsent(patientId, doctorId);
    if (!consent) {
      return res.status(403).json({
        success: false,
        code: 'CONSENT_REQUIRED',
        message: 'This patient has not shared their medical records with you.'
      });
    }

    const filter = { patientId, isDeleted: false };
    if (Array.isArray(consent.recordIds) && consent.recordIds.length > 0) {
      filter._id = { $in: consent.recordIds };
    } else if (!consent.scopes.includes('all')) {
      filter.type = { $in: consent.scopes };
    }

    const records = await MedicalRecord.find(filter)
      .sort({ recordDate: -1 })
      .limit(500)
      .lean();

    await logAccess(patientId, doctorId, 'list', null, consent._id, req);

    return res.json({
      success: true,
      data: {
        records,
        consent: {
          scopes: consent.scopes,
          recordIds: consent.recordIds || [],
          decidedAt: consent.decidedAt
        }
      }
    });
  } catch (err) {
    console.error('[Passport] getPatientRecords error:', err);
    return res.status(500).json({ success: false, message: 'Could not load patient records.' });
  }
};

export const getPatientRecord = async (req, res) => {
  try {
    const { patientId, recordId } = req.params;
    const doctorId = req.user._id;

    const consent = await findApprovedConsent(patientId, doctorId);
    if (!consent) {
      return res.status(403).json({
        success: false,
        code: 'CONSENT_REQUIRED',
        message: 'This patient has not shared their medical records with you.'
      });
    }

    const record = await MedicalRecord.findOne({
      _id: recordId,
      patientId,
      isDeleted: false
    }).lean();
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }
    if (!consentCoversRecord(consent, record)) {
      return res.status(403).json({
        success: false,
        code: 'SCOPE_MISMATCH',
        message: 'This record is outside what the patient approved to share.'
      });
    }

    await logAccess(patientId, doctorId, 'view', record._id, consent._id, req);

    return res.json({ success: true, data: record });
  } catch (err) {
    console.error('[Passport] getPatientRecord error:', err);
    return res.status(500).json({ success: false, message: 'Could not load the record.' });
  }
};

/* ────────────────────────────────────────────────────────────
   Patient — Personal Healthcare Journey (timeline + open items)
   ──────────────────────────────────────────────────────────── */

export const getHealthJourney = async (req, res) => {
  try {
    const patientId = req.user._id;

    const [appointments, records, threads, pendingConsents, reviews, approvedConsents] =
      await Promise.all([
        Appointment.find({ patientId }).sort({ appointmentDate: -1 }).limit(100).lean(),
        MedicalRecord.find({ patientId, isDeleted: false }).sort({ recordDate: -1 }).limit(200).lean(),
        ChatThread.find({ patientId })
          .sort({ lastMessageAt: -1 })
          .limit(50)
          .populate('doctorId', 'name specialization')
          .lean(),
        DataConsent.find({ patientId, status: 'pending' })
          .populate('doctorId', 'name specialization')
          .lean(),
        Review.find({ patientId }).select('appointmentId').lean(),
        DataConsent.find({ patientId, status: 'approved' }).select('_id').lean()
      ]);

    const reviewedAppointments = new Set(reviews.map((r) => String(r.appointmentId)));
    const now = Date.now();
    const fourteenDays = 14 * 24 * 60 * 60 * 1000;

    const timeline = [];
    const openItems = [];

    for (const appt of appointments) {
      const date = appt.appointmentDate || appt.preferredDate || appt.createdAt;
      timeline.push({
        id: String(appt._id),
        kind: 'appointment',
        date,
        title: appt.doctorName ? `Appointment with ${formatDoctorName(appt.doctorName)}` : 'Doctor appointment',
        status: appt.status,
        meta: {
          specialization: appt.specialization,
          clinicName: appt.clinicName,
          city: appt.city
        }
      });

      if (appt.status === 'pending') {
        openItems.push({
          type: 'appointment_pending',
          refId: String(appt._id),
          date,
          title: 'Appointment awaiting confirmation',
          detail: appt.doctorName ? `${formatDoctorName(appt.doctorName)} has not confirmed this appointment yet.` : 'The doctor has not confirmed this appointment yet.'
        });
      }

      const apptTime = date ? new Date(date).getTime() : NaN;
      if (
        appt.status === 'confirmed' &&
        !Number.isNaN(apptTime) &&
        apptTime >= now &&
        apptTime - now <= fourteenDays
      ) {
        openItems.push({
          type: 'upcoming_appointment',
          refId: String(appt._id),
          date,
          title: 'Upcoming appointment',
          detail: appt.doctorName
            ? `Visit with ${formatDoctorName(appt.doctorName)} is coming up.`
            : 'Your confirmed visit is coming up.'
        });
      }

      if (appt.status === 'completed' && !reviewedAppointments.has(String(appt._id))) {
        openItems.push({
          type: 'feedback_due',
          refId: String(appt._id),
          date,
          title: 'Feedback pending',
          detail: appt.doctorName
            ? `Share feedback for your consultation with ${formatDoctorName(appt.doctorName)}.`
            : 'Share feedback for your completed consultation.'
        });
      }
    }

    for (const rec of records) {
      timeline.push({
        id: String(rec._id),
        kind: 'record',
        date: rec.recordDate || rec.createdAt,
        title: rec.title,
        status: rec.type,
        meta: { type: rec.type, source: rec.source, hasFile: !!rec.file?.url }
      });
    }

    for (const thread of threads) {
      timeline.push({
        id: String(thread._id),
        kind: 'chat',
        date: thread.lastMessageAt || thread.createdAt,
        title: thread.doctorId?.name ? `Chat with ${formatDoctorName(thread.doctorId.name)}` : 'Doctor chat',
        status: thread.status,
        meta: { preview: thread.lastMessagePreview, doctorId: String(thread.doctorId?._id || thread.doctorId) }
      });

      if (thread.unreadPatient) {
        openItems.push({
          type: 'unread_reply',
          refId: String(thread._id),
          date: thread.lastMessageAt,
          title: 'Unread doctor reply',
          detail: thread.lastMessagePreview
            ? `New message: ${String(thread.lastMessagePreview).slice(0, 120)}`
            : 'A doctor replied to your consultation.'
        });
      }
    }

    for (const consent of pendingConsents) {
      openItems.push({
        type: 'access_request',
        refId: String(consent._id),
        date: consent.createdAt,
        title: 'Record access request',
        detail: consent.doctorId?.name
          ? `${formatDoctorName(consent.doctorId.name)} requested access to your medical records.`
          : 'A doctor requested access to your medical records.'
      });
    }

    timeline.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    openItems.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    const appointmentStats = {
      total: appointments.length,
      pending: appointments.filter((a) => a.status === 'pending').length,
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      completed: appointments.filter((a) => a.status === 'completed').length
    };

    return res.json({
      success: true,
      data: {
        timeline: timeline.slice(0, 60),
        openItems,
        stats: {
          records: records.length,
          appointments: appointmentStats,
          activeShares: approvedConsents.length,
          openActions: openItems.length
        }
      }
    });
  } catch (err) {
    console.error('[Passport] getHealthJourney error:', err);
    return res.status(500).json({ success: false, message: 'Could not load your healthcare journey.' });
  }
};
