import mongoose from "mongoose";
import HealthQuestion from "../Models/HealthQuestion.js";
import QuestionAnswer from "../Models/QuestionAnswer.js";
import Doctor from "../Models/Doctor.js";
import { scanForUrgency } from "../utils/safetyScanner.js";
import { emitToUser, emitToRole } from "../config/socket.js";

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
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

// Rate limiter for question board endpoints (per user)
const questionRateLimiter = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10; // 10 requests per minute per user (stricter for questions)
const RATE_LIMIT_CLEANUP_INTERVAL = 5 * 60 * 1000;

// Cleanup rate limiter entries
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of questionRateLimiter) {
    if (now - data.windowStart > RATE_LIMIT_WINDOW * 2) {
      questionRateLimiter.delete(key);
    }
  }
}, RATE_LIMIT_CLEANUP_INTERVAL);

const checkRateLimit = (userId) => {
  const now = Date.now();
  const key = `question:${userId}`;
  const record = questionRateLimiter.get(key);

  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW) {
    questionRateLimiter.set(key, { windowStart: now, count: 1 });
    return true;
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  record.count++;
  return true;
};

const requireEligibleDoctor = (req, res) => {
  const doc = req.user;
  if (!doc || doc.isApproved !== true || doc.verificationStatus !== "approved") {
    return res.status(403).json({
      success: false,
      message: "Your account must be approved and verified to answer patient questions."
    });
  }
  return doc;
};

const getPatientAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const diff = Date.now() - dob.getTime();
  return Math.max(0, Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000)));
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

const getQuestionMask = (q) => q.patientMask || { age: null, gender: "other" };

const getQuestionSummary = (q, opts = {}) => ({
  questionId: String(q._id),
  patientMask: getQuestionMask(q),
  lastDisease: q.lastDisease || "",
  title: q.title,
  body: q.body,
  category: q.category || "",
  isUrgent: q.isUrgent,
  status: q.status,
  answerCount: q.answerCount || 0,
  ...(opts.includeUnread ? { unreadAnswerCount: q.unreadAnswerCount || 0 } : {}),
  createdAt: q.createdAt,
  updatedAt: q.updatedAt
});

const getAnswerSummary = (a, doctor) => ({
  answerId: String(a._id),
  doctor: doctor ? getDoctorSummary(doctor) : null,
  body: a.body,
  isHelpful: a.isHelpful,
  readByPatient: a.readByPatient,
  createdAt: a.createdAt,
  updatedAt: a.updatedAt
});

const notifyUser = (event, targetId, payload) => {
  try {
    if (targetId) emitToUser(targetId, event, payload);
  } catch (err) {
    console.error(`[QuestionBoard] socket emit ${event} failed:`, err.message);
  }
};

const notifyDoctors = (event, payload) => {
  try {
    emitToRole("doctor", event, payload);
  } catch (err) {
    console.error(`[QuestionBoard] socket broadcast ${event} failed:`, err.message);
  }
};

/* ------------------------------------------------------------------ */
/* PATIENT SIDE                                                        */
/* ------------------------------------------------------------------ */

export const askQuestion = async (req, res) => {
  try {
    // Rate limit check
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }

    const { title, body, category, age, lastDisease } = req.body || {};
    if (!safe(title)) {
      return res.status(400).json({ success: false, message: "Title is required." });
    }
    if (!safe(body)) {
      return res.status(400).json({ success: false, message: "Please describe your question." });
    }

    // Age is required
    const patientAge = parseInt(age, 10);
    if (!age || isNaN(patientAge) || patientAge < 0 || patientAge > 120) {
      return res.status(400).json({ success: false, message: "Please provide your age (0-120)." });
    }

    const patient = req.user;
    const scan = scanForUrgency(`${safe(title)} ${safe(body)}`);

    const question = await HealthQuestion.create({
      patientId: patient._id,
      patientMask: {
        age: patientAge,
        gender: patient.gender || "other"
      },
      lastDisease: sanitizeText(safe(lastDisease).slice(0, 500)),
      title: sanitizeText(safe(title).slice(0, 300)),
      body: sanitizeText(safe(body).slice(0, 5000)),
      category: sanitizeText(safe(category).slice(0, 100)),
      isUrgent: scan.isUrgent
    });

    notifyDoctors("board:questionOpened", { questionId: String(question._id) });

    return res.status(201).json({
      success: true,
      message: scan.isUrgent
        ? "Your question is live. It was flagged urgent for doctors' attention."
        : "Your question is live. Doctors can now answer it.",
      data: { question: getQuestionSummary(question.toObject(), { includeUnread: true }) }
    });
  } catch (err) {
    console.error("[QuestionBoard] askQuestion error:", err);
    return res.status(500).json({ success: false, message: "Failed to post your question." });
  }
};

export const listMyQuestions = async (req, res) => {
  try {
    const questions = await HealthQuestion.find({ patientId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      message: "Questions loaded.",
      data: questions.map((q) => getQuestionSummary(q, { includeUnread: true }))
    });
  } catch (err) {
    console.error("[QuestionBoard] listMyQuestions error:", err);
    return res.status(500).json({ success: false, message: "Failed to load your questions." });
  }
};

export const getMyQuestionDetail = async (req, res) => {
  try {
    const questionId = req.params.id;
    if (!isObjectId(questionId)) {
      return res.status(400).json({ success: false, message: "Invalid question." });
    }

    const question = await HealthQuestion.findOne({ _id: questionId, patientId: req.user._id });
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    const answers = await QuestionAnswer.find({ questionId }).sort({ createdAt: 1 }).lean();
    const doctorIds = [...new Set(answers.map((a) => a.doctorId))];
    const doctors = await Doctor.find({ _id: { $in: doctorIds } })
      .select("name specialization consultationFee clinicName profileImage city")
      .lean();
    const doctorMap = Object.fromEntries(doctors.map((d) => [String(d._id), d]));

    if (question.unreadAnswerCount > 0) {
      await QuestionAnswer.updateMany(
        { questionId, readByPatient: false },
        { $set: { readByPatient: true } }
      );
      question.unreadAnswerCount = 0;
      await question.save();
    }

    return res.json({
      success: true,
      message: "Question loaded.",
      data: {
        question: getQuestionSummary(question.toObject(), { includeUnread: true }),
        answers: answers.map((a) => getAnswerSummary(a, doctorMap[String(a.doctorId)] || null))
      }
    });
  } catch (err) {
    console.error("[QuestionBoard] getMyQuestionDetail error:", err);
    return res.status(500).json({ success: false, message: "Failed to load the question." });
  }
};

export const markAnswerHelpful = async (req, res) => {
  try {
    const questionId = req.params.id;
    const answerId = req.params.answerId;
    if (!isObjectId(questionId) || !isObjectId(answerId)) {
      return res.status(400).json({ success: false, message: "Invalid request." });
    }

    const question = await HealthQuestion.findOne({ _id: questionId, patientId: req.user._id });
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    const answer = await QuestionAnswer.findOne({ _id: answerId, questionId });
    if (!answer) {
      return res.status(404).json({ success: false, message: "Answer not found." });
    }

    answer.isHelpful = req.body?.isHelpful === false ? false : true;
    await answer.save();

    const doctor = await Doctor.findById(answer.doctorId)
      .select("name specialization consultationFee clinicName profileImage city")
      .lean();

    return res.json({
      success: true,
      message: "Thank you for your feedback.",
      data: getAnswerSummary(answer, doctor)
    });
  } catch (err) {
    console.error("[QuestionBoard] markAnswerHelpful error:", err);
    return res.status(500).json({ success: false, message: "Failed to update the answer." });
  }
};

export const closeQuestion = async (req, res) => {
  try {
    const questionId = req.params.id;
    if (!isObjectId(questionId)) {
      return res.status(400).json({ success: false, message: "Invalid question." });
    }

    const question = await HealthQuestion.findOne({ _id: questionId, patientId: req.user._id });
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }
    if (question.status === "resolved") {
      return res.status(400).json({ success: false, message: "This question is already closed." });
    }

    question.status = "resolved";
    await question.save();

    notifyDoctors("board:questionClosed", { questionId: String(question._id) });

    return res.json({
      success: true,
      message: "Question closed. Thank you for using the Q&A board.",
      data: getQuestionSummary(question.toObject(), { includeUnread: true })
    });
  } catch (err) {
    console.error("[QuestionBoard] closeQuestion error:", err);
    return res.status(500).json({ success: false, message: "Failed to close the question." });
  }
};

/* ------------------------------------------------------------------ */
/* DOCTOR SIDE                                                         */
/* ------------------------------------------------------------------ */

export const listOpenQuestions = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const answered = await QuestionAnswer.find({ doctorId: doc._id }).distinct("questionId");
    const questions = await HealthQuestion.find({
      status: "open",
      _id: { $nin: answered }
    })
      .sort({ isUrgent: -1, createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      message: "Open questions loaded.",
      data: questions.map((q) => getQuestionSummary(q))
    });
  } catch (err) {
    console.error("[QuestionBoard] listOpenQuestions error:", err);
    return res.status(500).json({ success: false, message: "Failed to load open questions." });
  }
};

export const getQuestionForDoctor = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const questionId = req.params.id;
    if (!isObjectId(questionId)) {
      return res.status(400).json({ success: false, message: "Invalid question." });
    }

    const question = await HealthQuestion.findById(questionId).lean();
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    const myAnswer = await QuestionAnswer.findOne({ questionId, doctorId: doc._id }).lean();
    if (!myAnswer && question.status === "resolved") {
      return res.status(403).json({ success: false, message: "This question is closed." });
    }

    const doctor = await Doctor.findById(doc._id)
      .select("name specialization consultationFee clinicName profileImage city")
      .lean();

    return res.json({
      success: true,
      message: "Question loaded.",
      data: {
        question: getQuestionSummary(question),
        myAnswer: myAnswer ? getAnswerSummary(myAnswer, doctor) : null
      }
    });
  } catch (err) {
    console.error("[QuestionBoard] getQuestionForDoctor error:", err);
    return res.status(500).json({ success: false, message: "Failed to load the question." });
  }
};

export const answerQuestion = async (req, res) => {
  try {
    // Rate limit check
    if (!checkRateLimit(req.user._id)) {
      return res.status(429).json({ success: false, message: "Too many requests. Please try again later." });
    }

    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const questionId = req.params.id;
    if (!isObjectId(questionId)) {
      return res.status(400).json({ success: false, message: "Invalid question." });
    }

    const question = await HealthQuestion.findById(questionId);
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }
    if (question.status !== "open") {
      return res.status(400).json({ success: false, message: "This question is closed." });
    }

    const existing = await QuestionAnswer.findOne({ questionId, doctorId: doc._id });
    if (existing) {
      return res.status(400).json({ success: false, message: "You have already answered this question." });
    }

    const body = sanitizeText(safe(req.body?.body));
    if (!body) {
      return res.status(400).json({ success: false, message: "Answer text is required." });
    }

    const answer = await QuestionAnswer.create({
      questionId,
      doctorId: doc._id,
      body: body.slice(0, 5000)
    });

    question.answerCount = (question.answerCount || 0) + 1;
    question.unreadAnswerCount = (question.unreadAnswerCount || 0) + 1;
    await question.save();

    notifyUser("board:answer", question.patientId, { questionId: String(question._id) });

    const doctor = await Doctor.findById(doc._id)
      .select("name specialization consultationFee clinicName profileImage city")
      .lean();

    return res.status(201).json({
      success: true,
      message: "Answer submitted. The patient has been notified.",
      data: { myAnswer: getAnswerSummary(answer, doctor) }
    });
  } catch (err) {
    console.error("[QuestionBoard] answerQuestion error:", err);
    return res.status(500).json({ success: false, message: "Failed to submit your answer." });
  }
};

export const listMyBoardAnswers = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const answers = await QuestionAnswer.find({ doctorId: doc._id })
      .sort({ createdAt: -1 })
      .lean();

    const questionIds = [...new Set(answers.map((a) => a.questionId))];
    const questions = await HealthQuestion.find({ _id: { $in: questionIds } }).lean();
    const questionMap = Object.fromEntries(questions.map((q) => [String(q._id), q]));

    const doctor = await Doctor.findById(doc._id)
      .select("name specialization consultationFee clinicName profileImage city")
      .lean();

    const data = answers.map((a) => ({
      ...getAnswerSummary(a, doctor),
      question: questionMap[String(a.questionId)]
        ? getQuestionSummary(questionMap[String(a.questionId)])
        : null
    }));

    return res.json({
      success: true,
      message: "Your answers loaded.",
      data
    });
  } catch (err) {
    console.error("[QuestionBoard] listMyBoardAnswers error:", err);
    return res.status(500).json({ success: false, message: "Failed to load your answers." });
  }
};