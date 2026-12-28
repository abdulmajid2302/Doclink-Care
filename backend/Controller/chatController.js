import mongoose from "mongoose";
import fs from "fs";
import ChatThread from "../Models/ChatThread.js";
import ChatMessage from "../Models/ChatMessage.js";
import Patient from "../Models/Patient.js";
import Doctor from "../Models/Doctor.js";
import DataConsent from "../Models/DataConsent.js";
import { scanForUrgency } from "../utils/safetyScanner.js";
import { emitToUser } from "../config/socket.js";
import { sendChatNotificationEmail } from "../config/emailService.js";
import { getOpenAIClient } from "../utils/openaiClient.js";

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Rate limiter for chat endpoints (per user)
const chatRateLimiter = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 30; // 30 requests per minute per user
const RATE_LIMIT_CLEANUP_INTERVAL = 5 * 60 * 1000;

// Cleanup rate limiter entries
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of chatRateLimiter) {
    if (now - data.windowStart > RATE_LIMIT_WINDOW * 2) {
      chatRateLimiter.delete(key);
    }
  }
}, RATE_LIMIT_CLEANUP_INTERVAL);

const checkRateLimit = (userId) => {
  const now = Date.now();
  const key = `chat:${userId}`;
  const record = chatRateLimiter.get(key);

  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW) {
    chatRateLimiter.set(key, { windowStart: now, count: 1 });
    return true;
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  record.count++;
  return true;
};

// Per-thread email throttle (15 min) to avoid notification spam.
const chatEmailThrottle = new Map();
const CHAT_EMAIL_THROTTLE_MS = 15 * 60 * 1000;

// Cleanup expired throttle entries every 5 minutes to prevent memory leak
const THROTTLE_CLEANUP_INTERVAL = 5 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamp] of chatEmailThrottle) {
    if (now - timestamp > CHAT_EMAIL_THROTTLE_MS) {
      chatEmailThrottle.delete(key);
    }
  }
}, THROTTLE_CLEANUP_INTERVAL);

const notifyChatEmail = (key, args) => {
  const now = Date.now();
  const last = chatEmailThrottle.get(key) || 0;
  if (now - last < CHAT_EMAIL_THROTTLE_MS) return;
  chatEmailThrottle.set(key, now);
  void sendChatNotificationEmail(args);
};

const safe = (v) => (v && v.trim ? v.trim() : "");

// Sanitize text to prevent XSS - remove potential HTML/script tags
const sanitizeText = (text) => {
  if (!text) return "";
  return text
    .replace(/<[^>]*>/g, "") // Remove HTML tags
    .replace(/javascript:/gi, "") // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, "") // Remove event handlers
    .trim();
};

const getDoctorSummary = (doc) => ({
  id: String(doc._id),
  name: doc.name,
  specialization: doc.specialization || "",
  consultationFee: doc.consultationFee || 0,
  clinicName: doc.clinicName || "",
  profileImage: doc.profileImage || "",
  city: doc.city || ""
});

const getPatientAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const diff = Date.now() - dob.getTime();
  return Math.max(0, Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000)));
};

const getPatientMask = (patient) => ({
  age: getPatientAge(patient.dateOfBirth),
  gender: patient.gender || "other"
});

const fetchThreadForParticipant = async (req) => {
  const threadId = req.params.id;
  if (!isObjectId(threadId)) return null;

  const thread = await ChatThread.findById(threadId);
  if (!thread) return null;

  const userId = String(req.user._id);
  const isPatient = String(thread.patientId) === userId;
  const isDoctor = String(thread.doctorId) === userId;
  if (!isPatient && !isDoctor) return null;

  return { thread, isPatient, isDoctor };
};

const toMessagePayload = (msg) => ({
  id: String(msg._id),
  threadId: String(msg.threadId),
  senderId: String(msg.senderId),
  senderRole: msg.senderRole,
  text: msg.text,
  kind: msg.kind,
  attachment: msg.attachment || null,
  medicalReply: msg.medicalReply || null,
  actionCard: msg.actionCard || null,
  isUrgent: msg.isUrgent,
  readByPatient: msg.readByPatient,
  readByDoctor: msg.readByDoctor,
  readAt: msg.readAt || null,
  clientMessageId: msg.clientMessageId || null,
  deliveredAt: msg.deliveredAt || msg.readAt || null,
  createdAt: msg.createdAt,
  updatedAt: msg.updatedAt
});

/** The sender's own message ID (for safe retries), or null. */
const readClientMessageId = (body) => {
  const raw = String(body?.clientMessageId || "").trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(raw) ? raw : null;
};

/** A message this sender already created with this client ID, if any. */
const findSentCopy = (threadId, senderId, clientMessageId) =>
  clientMessageId ? ChatMessage.findOne({ threadId, senderId, clientMessageId }) : null;

/** Creates a message; a duplicate client ID (race) returns the existing copy. */
const createOnce = async (doc) => {
  try {
    return { message: await ChatMessage.create(doc), duplicate: false };
  } catch (err) {
    if (err?.code === 11000 && doc.clientMessageId) {
      const existing = await ChatMessage.findOne({ threadId: doc.threadId, senderId: doc.senderId, clientMessageId: doc.clientMessageId });
      if (existing) return { message: existing, duplicate: true };
    }
    throw err;
  }
};

const duplicateReply = (res, thread, message) =>
  res.status(200).json({
    success: true,
    duplicate: true,
    message: "Message already delivered to the server.",
    data: { threadId: String(thread._id), message: toMessagePayload(message) }
  });

const readerField = (readerRole) =>
  readerRole === "doctor" ? "readByDoctor" : "readByPatient";

/**
 * Mark all incoming messages as read, clear the thread unread counter, and
 * broadcast a real-time "seen" event to the writer so their sent bubbles
 * update to "Seen ✓".
 */
const markThreadRead = async (thread, readerRole, notifyTargetId) => {
  const writerRole = readerRole === "doctor" ? "patient" : "doctor";
  const unreadFilter = { threadId: thread._id, senderRole: writerRole, [readerField(readerRole)]: false };
  const unread = await ChatMessage.find(unreadFilter).select("_id").lean();
  if (unread.length === 0) return;

  const now = new Date();
  await ChatMessage.updateMany(unreadFilter, {
    $set: { [readerField(readerRole)]: true, readAt: now }
  });
  await ChatMessage.updateMany(
    { _id: { $in: unread.map((m) => m._id) }, deliveredAt: null },
    { $set: { deliveredAt: now } }
  );

  thread[`unread${readerRole === "doctor" ? "Doctor" : "Patient"}`] = 0;
  await thread.save();

  notifySocket("chat:read", notifyTargetId, {
    threadId: String(thread._id),
    readerRole,
    messageIds: unread.map((m) => String(m._id))
  });
};

const normalizePreview = (text, medicalReply) => {
  if (text && text.trim()) return text.slice(0, 500);
  if (medicalReply) return "[Medical reply / prescription sent]";
  return "";
};

const notifySocket = (event, targetId, payload) => {
  try {
    emitToUser(targetId, event, payload);
  } catch (err) {
    console.error(`[Chat] socket emit ${event} failed:`, err.message);
  }
};

const assertParticipantMessagePayload = (body) => {
  const text = safe(body.text);
  const medicalReply = body.medicalReply || null;
  if (!text && !medicalReply) {
    const error = new Error("Message text is required.");
    error.status = 400;
    throw error;
  }
  if (text && text.length > 5000) {
    const error = new Error("Message is too long.");
    error.status = 400;
    throw error;
  }

  // Validate text doesn't contain suspicious patterns
  if (text) {
    const suspiciousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /data:text\/html/i
    ];
    for (const pattern of suspiciousPatterns) {
      if (pattern.test(text)) {
        const error = new Error("Invalid message content.");
        error.status = 400;
        throw error;
      }
    }
  }

  return { text, medicalReply };
};

/* ------------------------------------------------------------------ */
/* PATIENT SIDE                                                        */
/* ------------------------------------------------------------------ */

export const patientListThreads = async (req, res) => {
  try {
    const threads = await ChatThread.find({ patientId: req.user._id })
      .sort({ lastMessageAt: -1 })
      .populate("doctorId", "name specialization consultationFee clinicName profileImage city")
      .lean();

    const data = await Promise.all(
      threads.map(async (t) => ({
        threadId: String(t._id),
        doctor: getDoctorSummary(t.doctorId || {}),
        status: t.status,
        urgent: t.urgent,
        unreadCount: t.unreadPatient || 0,
        lastMessagePreview: t.lastMessagePreview || "",
        lastSenderId: t.lastSenderId ? String(t.lastSenderId) : null,
        lastMessageAt: t.lastMessageAt,
        createdAt: t.createdAt
      }))
    );

    return res.json({ success: true, message: "Chats loaded.", data });
  } catch (err) {
    console.error("[Chat] patientListThreads error:", err);
    return res.status(500).json({ success: false, message: "Failed to load chats." });
  }
};

export const patientOpenThread = async (req, res) => {
  try {
    // Rate limit check
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }

    const doctorId = req.body?.doctorId;
    if (!isObjectId(doctorId)) {
      return res.status(400).json({ success: false, message: "Invalid doctor selection." });
    }

    const doctor = await Doctor.findById(doctorId).lean();
    if (!doctor || doctor.role === "deleted_doctor" || doctor.isDeleted) {
      return res.status(404).json({ success: false, message: "Doctor not found." });
    }

    let thread = await ChatThread.findOne({ patientId: req.user._id, doctorId });
    if (!thread) {
      thread = await ChatThread.create({ patientId: req.user._id, doctorId });
    }

    await markThreadRead(thread, "patient", thread.doctorId);

    const messages = await ChatMessage.find({ threadId: thread._id })
      .sort({ createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      message: "Chat opened.",
      data: {
        threadId: String(thread._id),
        doctor: getDoctorSummary(doctor),
        messages: messages.map(toMessagePayload)
      }
    });
  } catch (err) {
    console.error("[Chat] patientOpenThread error:", err);
    return res.status(500).json({ success: false, message: "Failed to open chat." });
  }
};

export const patientGetThread = async (req, res) => {
  try {
    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isPatient) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    const { thread } = found;

    await markThreadRead(thread, "patient", thread.doctorId);

    const messages = await ChatMessage.find({ threadId: thread._id })
      .sort({ createdAt: 1 })
      .lean();
    const doctor = await Doctor.findById(thread.doctorId).lean();

    return res.json({
      success: true,
      message: "Messages loaded.",
      data: {
        threadId: String(thread._id),
        doctor: doctor ? getDoctorSummary(doctor) : null,
        messages: messages.map(toMessagePayload)
      }
    });
  } catch (err) {
    console.error("[Chat] patientGetThread error:", err);
    return res.status(500).json({ success: false, message: "Failed to load messages." });
  }
};

export const patientSendMessage = async (req, res) => {
  try {
    // Rate limit check
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }

    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isPatient) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    if (found.thread.status === "closed") {
      return res.status(400).json({ success: false, message: "This chat has been closed." });
    }

    let payload;
    try {
      payload = assertParticipantMessagePayload(req.body);
    } catch (err) {
      return res.status(err.status || 400).json({ success: false, message: err.message });
    }
    if (payload.medicalReply) {
      return res.status(400).json({ success: false, message: "Patients can only send text messages." });
    }

    const clientMessageId = readClientMessageId(req.body);
    const sentCopy = await findSentCopy(found.thread._id, req.user._id, clientMessageId);
    if (sentCopy) return duplicateReply(res, found.thread, sentCopy);

    const scan = scanForUrgency(payload.text);
    const created = await createOnce({
      threadId: found.thread._id,
      senderId: req.user._id,
      senderRole: "patient",
      text: payload.text,
      kind: "text",
      isUrgent: scan.isUrgent,
      clientMessageId
    });
    if (created.duplicate) return duplicateReply(res, found.thread, created.message);
    const message = created.message;

    found.thread.unreadDoctor = (found.thread.unreadDoctor || 0) + 1;
    if (scan.isUrgent) found.thread.urgent = true;
    found.thread.lastSenderId = req.user._id;
    found.thread.lastMessagePreview = payload.text.slice(0, 500);
    found.thread.lastMessageAt = new Date();
    await found.thread.save();

    notifySocket("chat:message", found.thread.doctorId, {
      threadId: String(found.thread._id),
      message: toMessagePayload(message)
    });
    notifySocket("chat:threadUpdated", found.thread.doctorId, {
      threadId: String(found.thread._id),
      urgent: found.thread.urgent,
      lastMessagePreview: found.thread.lastMessagePreview,
      lastMessageAt: found.thread.lastMessageAt,
      unreadCount: found.thread.unreadDoctor
    });

    const doctor = await Doctor.findById(found.thread.doctorId).lean();
    notifyChatEmail(`doctor:${String(found.thread._id)}`, {
      toEmail: doctor?.email,
      toName: doctor?.name || "Doctor",
      subject: scan.isUrgent ? "URGENT: New patient message - DocLink" : "You have a new patient message - DocLink",
      preview: payload.text,
      urgent: scan.isUrgent,
      ctaUrl: "/doctor/chats"
    });

    return res.status(201).json({
      success: true,
      message: scan.isUrgent
        ? "Message sent. It was flagged as urgent for the doctor's attention."
        : "Message sent.",
      data: { threadId: String(found.thread._id), message: toMessagePayload(message), scan }
    });
  } catch (err) {
    console.error("[Chat] patientSendMessage error:", err);
    return res.status(500).json({ success: false, message: "Failed to send message." });
  }
};

/* ------------------------------------------------------------------ */
/* DOCTOR SIDE                                                         */
/* ------------------------------------------------------------------ */

export const doctorListThreads = async (req, res) => {
  try {
    const threads = await ChatThread.find({ doctorId: req.user._id })
      .sort({ lastMessageAt: -1 })
      .populate("patientId", "name dateOfBirth gender role isDeleted")
      .lean();

    const data = await Promise.all(
      threads.map(async (t) => {
        const p = t.patientId || {};
        const hidden = p.role === "deleted_patient" || p.isDeleted;
        return {
          threadId: String(t._id),
          patientMask: hidden ? { age: null, gender: "other" } : getPatientMask(p),
          status: t.status,
          urgent: t.urgent,
          unreadCount: t.unreadDoctor || 0,
          lastMessagePreview: t.lastMessagePreview || "",
          lastSenderId: t.lastSenderId ? String(t.lastSenderId) : null,
          lastMessageAt: t.lastMessageAt,
          createdAt: t.createdAt
        };
      })
    );

    return res.json({ success: true, message: "Chats loaded.", data });
  } catch (err) {
    console.error("[Chat] doctorListThreads error:", err);
    return res.status(500).json({ success: false, message: "Failed to load chats." });
  }
};

export const doctorGetThread = async (req, res) => {
  try {
    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isDoctor) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    const { thread } = found;

    await markThreadRead(thread, "doctor", thread.patientId);

    const messages = await ChatMessage.find({ threadId: thread._id })
      .sort({ createdAt: 1 })
      .lean();
    const patient = await Patient.findById(thread.patientId).lean();

    return res.json({
      success: true,
      message: "Messages loaded.",
      data: {
        threadId: String(thread._id),
        patientMask: patient ? getPatientMask(patient) : { age: null, gender: "other" },
        status: thread.status,
        messages: messages.map(toMessagePayload)
      }
    });
  } catch (err) {
    console.error("[Chat] doctorGetThread error:", err);
    return res.status(500).json({ success: false, message: "Failed to load messages." });
  }
};

export const doctorSendMessage = async (req, res) => {
  try {
    // Rate limit check
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }

    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isDoctor) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    if (found.thread.status === "closed") {
      return res.status(400).json({ success: false, message: "This chat has been closed." });
    }

    let payload;
    try {
      payload = assertParticipantMessagePayload(req.body);
    } catch (err) {
      return res.status(err.status || 400).json({ success: false, message: err.message });
    }

    const medicalReply = payload.medicalReply || null;
    const kind = medicalReply ? "medical" : "text";
    const meds = Array.isArray(medicalReply?.medications)
      ? medicalReply.medications.slice(0, 30).map((m) => ({
          name: sanitizeText(safe(m.name).slice(0, 200)),
          dosage: sanitizeText(safe(m.dosage).slice(0, 200)),
          timing: sanitizeText(safe(m.timing).slice(0, 200)),
          duration: sanitizeText(safe(m.duration).slice(0, 200)),
          notes: sanitizeText(safe(m.notes).slice(0, 500))
        }))
      : [];
    const cleanReply = medicalReply
      ? {
          diagnosis: sanitizeText(safe(medicalReply.diagnosis).slice(0, 3000)),
          medications: meds,
          advice: sanitizeText(safe(medicalReply.advice).slice(0, 3000)),
          followUp: sanitizeText(safe(medicalReply.followUp).slice(0, 1000))
        }
      : null;

    const clientMessageId = readClientMessageId(req.body);
    const sentCopy = await findSentCopy(found.thread._id, req.user._id, clientMessageId);
    if (sentCopy) return duplicateReply(res, found.thread, sentCopy);

    const created = await createOnce({
      threadId: found.thread._id,
      senderId: req.user._id,
      senderRole: "doctor",
      text: payload.text,
      kind,
      medicalReply: cleanReply,
      isUrgent: false,
      clientMessageId
    });
    if (created.duplicate) return duplicateReply(res, found.thread, created.message);
    const message = created.message;

    found.thread.unreadPatient = (found.thread.unreadPatient || 0) + 1;
    found.thread.lastSenderId = req.user._id;
    found.thread.lastMessagePreview = (payload.text || (cleanReply ? "[Medical prescription sent]" : "")).slice(0, 500);
    found.thread.lastMessageAt = new Date();
    await found.thread.save();

    notifySocket("chat:message", found.thread.patientId, {
      threadId: String(found.thread._id),
      message: toMessagePayload(message)
    });
    notifySocket("chat:threadUpdated", found.thread.patientId, {
      threadId: String(found.thread._id),
      lastMessagePreview: found.thread.lastMessagePreview,
      lastMessageAt: found.thread.lastMessageAt,
      unreadCount: found.thread.unreadPatient
    });

    const patient = await Patient.findById(found.thread.patientId).lean();
    notifyChatEmail(`patient:${String(found.thread._id)}`, {
      toEmail: patient?.email,
      toName: patient?.name || "Patient",
      subject: kind === "medical" ? "Your doctor sent a prescription - DocLink" : "Your doctor replied - DocLink",
      preview: normalizePreview(payload.text, cleanReply),
      urgent: false,
      ctaUrl: `/patient?chat=1&thread=${String(found.thread._id)}`
    });

    return res.status(201).json({
      success: true,
      message: "Message sent.",
      data: { threadId: String(found.thread._id), message: toMessagePayload(message) }
    });
  } catch (err) {
    console.error("[Chat] doctorSendMessage error:", err);
    return res.status(500).json({ success: false, message: "Failed to send message." });
  }
};

const buildAttachmentUrl = (req) =>
  process.env.USE_CLOUDINARY === "true"
    ? req.file.path
    : `/uploads/chat/${req.file.filename}`;

const createAttachmentMessage = async (found, reader, req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "No image file received." });
  }
  if (found.thread.status === "closed") {
    return res.status(400).json({ success: false, message: "This chat has been closed." });
  }
  const writer = reader === "patient" ? "doctor" : "patient";

  const attachment = {
    url: buildAttachmentUrl(req),
    filename: req.file.originalname || "photo.jpg",
    mimeType: req.file.mimetype || "image/jpeg",
    size: req.file.size || 0
  };

  const clientMessageId = readClientMessageId(req.body);
  const sentCopy = await findSentCopy(found.thread._id, req.user._id, clientMessageId);
  if (sentCopy) return duplicateReply(res, found.thread, sentCopy);

  const created = await createOnce({
    threadId: found.thread._id,
    senderId: req.user._id,
    senderRole: reader,
    text: "",
    kind: "image",
    attachment,
    clientMessageId
  });
  if (created.duplicate) return duplicateReply(res, found.thread, created.message);
  const message = created.message;

  found.thread[`unread${writer === "doctor" ? "Doctor" : "Patient"}`] =
    (found.thread[`unread${writer === "doctor" ? "Doctor" : "Patient"}`] || 0) + 1;
  found.thread.lastSenderId = req.user._id;
  found.thread.lastMessagePreview = "[Photo attached]";
  found.thread.lastMessageAt = new Date();
  await found.thread.save();

  const targetId = reader === "patient" ? found.thread.doctorId : found.thread.patientId;
  notifySocket("chat:message", targetId, {
    threadId: String(found.thread._id),
    message: toMessagePayload(message)
  });
  notifySocket("chat:threadUpdated", targetId, {
    threadId: String(found.thread._id),
    lastMessagePreview: found.thread.lastMessagePreview,
    lastMessageAt: found.thread.lastMessageAt,
    unreadCount: found.thread[`unread${writer === "doctor" ? "Doctor" : "Patient"}`]
  });

  const target = reader === "patient"
    ? await Doctor.findById(found.thread.doctorId).lean()
    : await Patient.findById(found.thread.patientId).lean();
  notifyChatEmail(`${writer}:${String(found.thread._id)}`, {
    toEmail: target?.email,
    toName: target?.name || (writer === "doctor" ? "Doctor" : "Patient"),
    subject: writer === "doctor" ? "A patient sent you a photo - DocLink" : "Your doctor shared an attachment - DocLink",
    preview: "Photo attached to your conversation.",
    urgent: false,
    ctaUrl: writer === "doctor" ? "/doctor/chats" : `/patient?chat=1&thread=${String(found.thread._id)}`
  });

  return res.status(201).json({
    success: true,
    message: "Photo sent.",
    data: { threadId: String(found.thread._id), message: toMessagePayload(message) }
  });
};

export const patientUploadChatImage = async (req, res) => {
  try {
    // Rate limit check
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }

    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isPatient) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    return await createAttachmentMessage(found, "patient", req, res);
  } catch (err) {
    console.error("[Chat] patientUploadChatImage error:", err);
    return res.status(500).json({ success: false, message: "Failed to send photo." });
  }
};

export const doctorUploadChatImage = async (req, res) => {
  try {
    // Rate limit check
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }

    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isDoctor) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    return await createAttachmentMessage(found, "doctor", req, res);
  } catch (err) {
    console.error("[Chat] doctorUploadChatImage error:", err);
    return res.status(500).json({ success: false, message: "Failed to send photo." });
  }
};

export const doctorCloseThread = async (req, res) => {
  try {
    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isDoctor) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    found.thread.status = "closed";
    await found.thread.save();

    notifySocket("chat:closed", found.thread.patientId, {
      threadId: String(found.thread._id)
    });

    return res.json({ success: true, message: "Chat closed.", data: { threadId: String(found.thread._id) } });
  } catch (err) {
    console.error("[Chat] doctorCloseThread error:", err);
    return res.status(500).json({ success: false, message: "Failed to close chat." });
  }
};

/* ------------------------------------------------------------------ */
/* VOICE NOTES WITH AUTO-TRANSCRIPTION                                 */
/* ------------------------------------------------------------------ */

const tryTranscribeAudio = async (filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) return "";
    const openai = getOpenAIClient();
    if (!openai) return "";
    const tr = await openai.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: "whisper-1"
    });
    return sanitizeText(String(tr?.text || "").slice(0, 4000));
  } catch (err) {
    console.warn("[Chat] voice transcription skipped:", err.message);
    return "";
  }
};

const createVoiceMessage = async (found, writer, req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "No audio file received." });
  }
  if (found.thread.status === "closed") {
    return res.status(400).json({ success: false, message: "This chat has been closed." });
  }

  const clientMessageId = readClientMessageId(req.body);
  const sentCopy = await findSentCopy(found.thread._id, req.user._id, clientMessageId);
  if (sentCopy) return duplicateReply(res, found.thread, sentCopy);

  const transcript = await tryTranscribeAudio(req.file.path);
  const durationMs = Math.max(0, Number(req.body?.durationMs) || 0);
  const url = `/uploads/chat-audio/${req.file.filename}`;

  const created = await createOnce({
    threadId: found.thread._id,
    senderId: req.user._id,
    senderRole: writer,
    text: transcript,
    kind: "voice",
    attachment: {
      url,
      filename: req.file.originalname || req.file.filename,
      mimeType: req.file.mimetype || "audio/webm",
      size: req.file.size || 0,
      transcript,
      durationMs
    },
    isUrgent: transcript ? scanForUrgency(transcript).urgent : false,
    clientMessageId
  });
  if (created.duplicate) return duplicateReply(res, found.thread, created.message);
  const message = created.message;

  const reader = writer === "patient" ? "doctor" : "patient";
  const unreadKey = reader === "doctor" ? "unreadDoctor" : "unreadPatient";
  found.thread[unreadKey] = (found.thread[unreadKey] || 0) + 1;
  found.thread.lastSenderId = req.user._id;
  found.thread.lastMessagePreview = transcript ? `[Voice] ${transcript.slice(0, 450)}` : "[Voice message]";
  found.thread.lastMessageAt = new Date();
  await found.thread.save();

  const peerId = writer === "patient" ? found.thread.doctorId : found.thread.patientId;
  notifySocket("chat:message", peerId, {
    threadId: String(found.thread._id),
    message: toMessagePayload(message)
  });
  notifySocket("chat:threadUpdated", peerId, {
    threadId: String(found.thread._id),
    lastMessagePreview: found.thread.lastMessagePreview,
    lastMessageAt: found.thread.lastMessageAt,
    unreadCount: found.thread[unreadKey]
  });

  return res.status(201).json({
    success: true,
    message: "Voice note sent.",
    data: { threadId: String(found.thread._id), message: toMessagePayload(message) }
  });
};

export const patientUploadChatVoice = async (req, res) => {
  try {
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }
    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isPatient) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    return await createVoiceMessage(found, "patient", req, res);
  } catch (err) {
    console.error("[Chat] patientUploadChatVoice error:", err);
    return res.status(500).json({ success: false, message: "Failed to send voice note." });
  }
};

export const doctorUploadChatVoice = async (req, res) => {
  try {
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }
    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isDoctor) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    return await createVoiceMessage(found, "doctor", req, res);
  } catch (err) {
    console.error("[Chat] doctorUploadChatVoice error:", err);
    return res.status(500).json({ success: false, message: "Failed to send voice note." });
  }
};

/* ------------------------------------------------------------------ */
/* IN-CHAT ACTION CARDS (PASSPORT REQUEST / FOLLOW-UP INVITE)          */
/* ------------------------------------------------------------------ */

const VALID_SCOPES = new Set(["lab", "prescription", "radiology", "consultation", "referral", "vaccination", "document", "all"]);

export const doctorSendActionCard = async (req, res) => {
  try {
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }
    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isDoctor) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    if (found.thread.status === "closed") {
      return res.status(400).json({ success: false, message: "This chat has been closed." });
    }

    const { type, scopes, clinicName, suggestedDate, suggestedSlot, note } = req.body || {};
    if (!["passport_request", "followup_invite"].includes(type)) {
      return res.status(400).json({ success: false, message: "Invalid action card type." });
    }

    let actionCard;
    if (type === "passport_request") {
      const cleanScopes = Array.isArray(scopes) ? scopes.filter((s) => VALID_SCOPES.has(s)) : [];
      const finalScopes = cleanScopes.length ? cleanScopes : ["all"];
      let consent = await DataConsent.findOne({
        patientId: found.thread.patientId,
        doctorId: req.user._id,
        status: { $in: ["pending", "approved"] }
      });
      if (!consent) {
        consent = await DataConsent.create({
          patientId: found.thread.patientId,
          doctorId: req.user._id,
          scopes: finalScopes,
          reason: sanitizeText(safe(note).slice(0, 400)) || "Requested in chat",
          status: "pending",
          requestedBy: "doctor"
        });
      }
      actionCard = {
        type: "passport_request",
        title: "Health Passport Access Request",
        subtitle: sanitizeText(safe(note).slice(0, 400)) || "Doctor is requesting access to review your medical records.",
        scopes: finalScopes,
        consentId: consent._id,
        status: consent.status === "approved" ? "accepted" : "pending"
      };
    } else {
      actionCard = {
        type: "followup_invite",
        title: "Follow-up Visit Suggested",
        subtitle: sanitizeText(safe(note).slice(0, 400)) || "Doctor recommended booking a clinic follow-up visit.",
        clinicName: sanitizeText(safe(clinicName).slice(0, 200)),
        suggestedDate: sanitizeText(safe(suggestedDate).slice(0, 50)),
        suggestedSlot: sanitizeText(safe(suggestedSlot).slice(0, 50)),
        status: "pending"
      };
    }

    const message = await ChatMessage.create({
      threadId: found.thread._id,
      senderId: req.user._id,
      senderRole: "doctor",
      text: actionCard.title,
      kind: "action",
      actionCard
    });

    found.thread.unreadPatient = (found.thread.unreadPatient || 0) + 1;
    found.thread.lastSenderId = req.user._id;
    found.thread.lastMessagePreview = `[${actionCard.title}]`;
    found.thread.lastMessageAt = new Date();
    await found.thread.save();

    notifySocket("chat:message", found.thread.patientId, {
      threadId: String(found.thread._id),
      message: toMessagePayload(message)
    });
    notifySocket("chat:threadUpdated", found.thread.patientId, {
      threadId: String(found.thread._id),
      lastMessagePreview: found.thread.lastMessagePreview,
      lastMessageAt: found.thread.lastMessageAt,
      unreadCount: found.thread.unreadPatient
    });

    return res.status(201).json({
      success: true,
      message: "Action sent.",
      data: { threadId: String(found.thread._id), message: toMessagePayload(message) }
    });
  } catch (err) {
    console.error("[Chat] doctorSendActionCard error:", err);
    return res.status(500).json({ success: false, message: "Failed to send action." });
  }
};

export const patientRespondActionCard = async (req, res) => {
  try {
    const found = await fetchThreadForParticipant(req);
    if (!found || !found.isPatient) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }
    const { msgId } = req.params;
    const { decision } = req.body || {};
    if (!isObjectId(msgId) || !["accepted", "declined"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Invalid decision." });
    }

    const msg = await ChatMessage.findOne({ _id: msgId, threadId: found.thread._id, kind: "action" });
    if (!msg || !msg.actionCard) {
      return res.status(404).json({ success: false, message: "Action card not found." });
    }

    if (msg.actionCard.type === "passport_request") {
      const scopes = msg.actionCard.scopes?.length ? msg.actionCard.scopes : ["all"];
      let consent = msg.actionCard.consentId
        ? await DataConsent.findOne({ _id: msg.actionCard.consentId, patientId: req.user._id })
        : null;
      if (!consent) {
        consent = await DataConsent.findOne({
          patientId: req.user._id,
          doctorId: found.thread.doctorId,
          status: { $in: ["pending", "approved"] }
        });
      }
      if (decision === "accepted") {
        if (consent) {
          consent.status = "approved";
          consent.scopes = scopes;
          consent.decidedAt = new Date();
          await consent.save();
        } else {
          consent = await DataConsent.create({
            patientId: req.user._id,
            doctorId: found.thread.doctorId,
            scopes,
            reason: "Approved in chat",
            status: "approved",
            requestedBy: "doctor",
            decidedAt: new Date()
          });
        }
        msg.actionCard.consentId = consent._id;
      } else if (consent && consent.status === "pending") {
        consent.status = "denied";
        consent.decidedAt = new Date();
        await consent.save();
      }
    }

    msg.actionCard.status = decision;
    await msg.save();

    const payload = {
      threadId: String(found.thread._id),
      messageId: String(msg._id),
      actionCard: msg.actionCard
    };
    notifySocket("chat:actionUpdated", found.thread.doctorId, payload);
    notifySocket("chat:actionUpdated", found.thread.patientId, payload);

    return res.json({
      success: true,
      message: decision === "accepted" ? "Action accepted." : "Action declined.",
      data: toMessagePayload(msg)
    });
  } catch (err) {
    console.error("[Chat] patientRespondActionCard error:", err);
    return res.status(500).json({ success: false, message: "Could not update action." });
  }
};