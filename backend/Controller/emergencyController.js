import mongoose from "mongoose";
import EmergencyCase from "../Models/EmergencyCase.js";
import EmergencyBid from "../Models/EmergencyBid.js";
import Doctor from "../Models/Doctor.js";
import { emitToUser, emitToRole } from "../config/socket.js";

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const safe = (v) => (v && v.trim ? v.trim() : "");

const URGENCY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

const requireEligibleDoctor = (req, res) => {
  const doc = req.user;
  if (!doc || doc.isApproved !== true || doc.verificationStatus !== "approved") {
    return res.status(403).json({
      success: false,
      message: "Your account must be approved and verified to use the Emergency Response Network."
    });
  }
  return doc;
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

const getBidSummary = (bid, doctor) => ({
  id: String(bid._id),
  doctor: doctor ? getDoctorSummary(doctor) : null,
  fee: bid.fee,
  message: bid.message || "",
  status: bid.status,
  createdAt: bid.createdAt
});

const getCaseSummary = (c, opts = {}) => {
  const poster = opts.poster || c.postedByDoctor || null;
  const specialist = opts.specialist || c.acceptedSpecialist || null;
  const bids = Array.isArray(opts.bids) ? opts.bids : [];

  return {
    caseId: String(c._id),
    postedBy: poster ? getDoctorSummary(poster) : null,
    patientMask: c.patientMask,
    complaint: c.complaint,
    symptoms: c.symptoms || "",
    vitals: c.vitals || {},
    priorHistory: c.priorHistory || "",
    region: c.region,
    urgency: c.urgency,
    status: c.status,
    acceptedSpecialist: specialist ? getDoctorSummary(specialist) : null,
    acceptedBidId: c.acceptedBid ? String(c.acceptedBid) : null,
    callLog: c.callLog || {},
    outcome: c.outcome || {},
    bidsCount: bids.length,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt
  };
};

const notifySocket = (event, targetId, payload) => {
  try {
    if (targetId) emitToUser(targetId, event, payload);
  } catch (err) {
    console.error(`[Emergency] socket emit ${event} failed:`, err.message);
  }
};

/* ------------------------------------------------------------------ */
/* CASE POSTING (posted by rural GP)                                   */
/* ------------------------------------------------------------------ */

export const postEmergencyCase = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const { complaint, symptoms, vitals, priorHistory, region, urgency } = req.body || {};
    if (!safe(complaint)) {
      return res.status(400).json({ success: false, message: "Complaint is required." });
    }
    if (!safe(region)) {
      return res.status(400).json({ success: false, message: "Region is required." });
    }

    const vitalsClean = {
      bloodPressure: safe(vitals?.bloodPressure),
      heartRate: safe(vitals?.heartRate),
      temperature: safe(vitals?.temperature),
      spo2: safe(vitals?.spo2),
      respirations: safe(vitals?.respirations)
    };
    const urgencyVal = ["low", "medium", "high", "critical"].includes(urgency) ? urgency : "medium";

    // Patient identity is NEVER stored. Only age + gender (masked).
    const caseDoc = await EmergencyCase.create({
      postedByDoctor: doc._id,
      patientMask: {
        age: Math.min(120, Math.max(0, Number(req.body?.patientMask?.age) || 0)),
        gender: ["male", "female", "other"].includes(req.body?.patientMask?.gender)
          ? req.body.patientMask.gender
          : "other"
      },
      complaint: safe(complaint).slice(0, 3000),
      symptoms: safe(symptoms).slice(0, 5000),
      vitals: vitalsClean,
      priorHistory: safe(priorHistory).slice(0, 3000),
      region: safe(region).slice(0, 200),
      urgency: urgencyVal
    });

    try {
      emitToRole("doctor", "emergency:caseOpened", { caseId: String(caseDoc._id) });
    } catch (err) {
      console.error("[Emergency] broadcast caseOpened failed:", err.message);
    }

    return res.status(201).json({
      success: true,
      message: "Emergency case posted anonymously.",
      data: getCaseSummary(caseDoc.toObject())
    });
  } catch (err) {
    console.error("[Emergency] postEmergencyCase error:", err);
    return res.status(500).json({ success: false, message: "Failed to post the case." });
  }
};

export const getMyPostedCases = async (req, res) => {
  try {
    const adopt = requireEligibleDoctor(req, res);
    if (!adopt) return;

    const cases = await EmergencyCase.find({ postedByDoctor: req.user._id })
      .sort({ createdAt: -1 })
      .populate("acceptedSpecialist", "name specialization consultationFee clinicName profileImage city")
      .lean();

    const data = await Promise.all(
      cases.map(async (c) => {
        const bids = await EmergencyBid.find({ caseId: c._id }).lean();
        const bidDoctors = await Doctor.find({ _id: { $in: bids.map((b) => b.doctorId) } })
          .select("name specialization consultationFee clinicName profileImage city")
          .lean();
        const bidMap = Object.fromEntries(bidDoctors.map((d) => [String(d._id), d]));
        return getCaseSummary(c, {
          poster: req.user,
          specialist: c.acceptedSpecialist,
          bids: bids.map((b) => getBidSummary(b, bidMap[String(b.doctorId)] || null))
        });
      })
    );

    return res.json({ success: true, message: "Cases loaded.", data });
  } catch (err) {
    console.error("[Emergency] getMyPostedCases error:", err);
    return res.status(500).json({ success: false, message: "Failed to load your cases." });
  }
};

export const getOpenCasesForSpecialists = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const cases = await EmergencyCase.find({
      status: "active",
      postedByDoctor: { $ne: req.user._id }
    })
      .populate("postedByDoctor", "name specialization consultationFee clinicName profileImage city")
      .lean();

    const data = cases
      .sort((a, b) => (URGENCY_ORDER[a.urgency] ?? 4) - (URGENCY_ORDER[b.urgency] ?? 4) || new Date(b.createdAt) - new Date(a.createdAt))
      .map((c) => getCaseSummary(c, { poster: c.postedByDoctor }));

    return res.json({ success: true, message: "Open cases loaded.", data });
  } catch (err) {
    console.error("[Emergency] getOpenCasesForSpecialists error:", err);
    return res.status(500).json({ success: false, message: "Failed to load open cases." });
  }
};

/* ------------------------------------------------------------------ */
/* BIDDING (specialist side)                                           */
/* ------------------------------------------------------------------ */

export const placeBid = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const caseId = req.params.id;
    if (!isObjectId(caseId)) {
      return res.status(400).json({ success: false, message: "Invalid case." });
    }

    const emergencyCase = await EmergencyCase.findById(caseId);
    if (!emergencyCase) {
      return res.status(404).json({ success: false, message: "Case not found." });
    }
    if (String(emergencyCase.postedByDoctor) === String(doc._id)) {
      return res.status(400).json({ success: false, message: "You cannot bid on your own case." });
    }
    if (emergencyCase.status !== "active") {
      return res.status(400).json({ success: false, message: "This case is no longer open for bids." });
    }

    const fee = Number(req.body?.fee);
    if (!Number.isFinite(fee) || fee < 0) {
      return res.status(400).json({ success: false, message: "A valid consultation fee is required." });
    }

    const message = safe(req.body?.message).slice(0, 2000);
    const existing = await EmergencyBid.findOne({ caseId, doctorId: doc._id });
    let bid;
    if (existing) {
      bid = await EmergencyBid.findByIdAndUpdate(
        existing._id,
        { $set: { fee, message, status: "pending" } },
        { new: true }
      );
    } else {
      bid = await EmergencyBid.create({
        caseId,
        doctorId: doc._id,
        fee,
        message,
        status: "pending"
      });
    }

    notifySocket("emergency:bidAdded", emergencyCase.postedByDoctor, {
      caseId: String(emergencyCase._id)
    });

    return res.status(200).json({
      success: true,
      message: "Bid placed. The posting doctor has been notified.",
      data: getBidSummary(bid, doc)
    });
  } catch (err) {
    console.error("[Emergency] placeBid error:", err);
    return res.status(500).json({ success: false, message: "Failed to place the bid." });
  }
};

export const getMyBids = async (req, res) => {
  try {
    const adopt = requireEligibleDoctor(req, res);
    if (!adopt) return;

    const bids = await EmergencyBid.find({ doctorId: req.user._id, status: { $ne: "withdrawn" } })
      .sort({ createdAt: -1 })
      .lean();

    const caseIds = [...new Set(bids.map((b) => b.caseId))];
    const cases = await EmergencyCase.find({ _id: { $in: caseIds } }).lean();
    const caseMap = Object.fromEntries(cases.map((c) => [String(c._id), c]));

    const data = bids.map((b) => {
      const c = caseMap[String(b.caseId)];
      return {
        bid: getBidSummary(b, req.user),
        case: c
          ? getCaseSummary(c)
          : null
      };
    });

    return res.json({ success: true, message: "Bids loaded.", data });
  } catch (err) {
    console.error("[Emergency] getMyBids error:", err);
    return res.status(500).json({ success: false, message: "Failed to load your bids." });
  }
};

/* ------------------------------------------------------------------ */
/* GP ACCEPTANCE / case management                                     */
/* ------------------------------------------------------------------ */

export const acceptBid = async (req, res) => {
  try {
    const adopt = requireEligibleDoctor(req, res);
    if (!adopt) return;

    const { id: caseId, bidId } = req.params;
    if (!isObjectId(caseId) || !isObjectId(bidId)) {
      return res.status(400).json({ success: false, message: "Invalid request." });
    }

    const emergencyCase = await EmergencyCase.findOne({ _id: caseId, postedByDoctor: req.user._id });
    if (!emergencyCase) {
      return res.status(403).json({ success: false, message: "You do not own this case." });
    }
    if (emergencyCase.status !== "active") {
      return res.status(400).json({ success: false, message: "This case is no longer open." });
    }

    const bid = await EmergencyBid.findOne({ _id: bidId, caseId });
    if (!bid) {
      return res.status(404).json({ success: false, message: "Bid not found." });
    }
    if (bid.status !== "pending") {
      return res.status(400).json({ success: false, message: "This bid is no longer available." });
    }

    emergencyCase.acceptedBid = bid._id;
    emergencyCase.acceptedSpecialist = bid.doctorId;
    emergencyCase.status = "assigned";
    emergencyCase.callLog = { ...(emergencyCase.callLog || {}), startedAt: null, endedAt: null };
    await emergencyCase.save();

    await EmergencyBid.updateMany(
      { caseId, doctorId: { $ne: bid.doctorId } },
      { $set: { status: "declined" } }
    );
    bid.status = "selected";
    await bid.save();

    notifySocket("emergency:bidAccepted", bid.doctorId, {
      caseId: String(emergencyCase._id),
      bidId: String(bid._id)
    });

    return res.json({
      success: true,
      message: "Bid accepted. You can now arrange a masked consultation call.",
      data: getCaseSummary(emergencyCase.toObject(), { poster: req.user })
    });
  } catch (err) {
    console.error("[Emergency] acceptBid error:", err);
    return res.status(500).json({ success: false, message: "Failed to accept the bid." });
  }
};

export const getCaseDetail = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const caseId = req.params.id;
    if (!isObjectId(caseId)) {
      return res.status(400).json({ success: false, message: "Invalid case." });
    }

    const c = await EmergencyCase.findById(caseId)
      .populate("postedByDoctor acceptedSpecialist", "name specialization consultationFee clinicName profileImage city")
      .lean();
    if (!c) {
      return res.status(404).json({ success: false, message: "Case not found." });
    }

    const isPoster = String(c.postedByDoctor._id) === String(doc._id);
    const isSpecialist = c.acceptedSpecialist && String(c.acceptedSpecialist._id) === String(doc._id);

    let bids = [];
    const bidDoctors = await Doctor.find({
      _id: { $in: (await EmergencyBid.find({ caseId }).lean()).map((b) => b.doctorId) }
    }).select("name specialization consultationFee clinicName profileImage city").lean();
    const bidDocMap = Object.fromEntries(bidDoctors.map((d) => [String(d._id), d]));

    if (isPoster) {
      const rawBids = await EmergencyBid.find({ caseId }).lean();
      bids = rawBids.map((b) => getBidSummary(b, bidDocMap[String(b.doctorId)] || null));
    }

    if (!isPoster && !isSpecialist) {
      return res.status(403).json({ success: false, message: "Access denied to this case." });
    }

    return res.json({
      success: true,
      message: "Case loaded.",
      data: {
        ...getCaseSummary(c, { poster: c.postedByDoctor, specialist: c.acceptedSpecialist, bids }),
        // The bids panel reads `data.bids`; the summary only carries the count.
        bids,
        canManage: isPoster,
        canDocument: isSpecialist && c.status === "assigned"
      }
    });
  } catch (err) {
    console.error("[Emergency] getCaseDetail error:", err);
    return res.status(500).json({ success: false, message: "Failed to load case." });
  }
};

export const cancelCase = async (req, res) => {
  try {
    const adopt = requireEligibleDoctor(req, res);
    if (!adopt) return;

    const caseId = req.params.id;
    const emergencyCase = await EmergencyCase.findOne({ _id: caseId, postedByDoctor: req.user._id });
    if (!emergencyCase) {
      return res.status(403).json({ success: false, message: "You do not own this case." });
    }
    if (emergencyCase.status === "resolved" || emergencyCase.status === "cancelled") {
      return res.status(400).json({ success: false, message: "This case is already closed." });
    }

    emergencyCase.status = "cancelled";
    await emergencyCase.save();
    await EmergencyBid.updateMany({ caseId }, { $set: { status: "withdrawn" } });

    if (emergencyCase.acceptedSpecialist) {
      notifySocket("emergency:caseCancelled", emergencyCase.acceptedSpecialist, {
        caseId: String(emergencyCase._id)
      });
    }

    return res.json({ success: true, message: "Case cancelled.", data: getCaseSummary(emergencyCase.toObject(), { poster: req.user }) });
  } catch (err) {
    console.error("[Emergency] cancelCase error:", err);
    return res.status(500).json({ success: false, message: "Failed to cancel the case." });
  }
};

/* ------------------------------------------------------------------ */
/* MASKED CALL LOG (coordination record between GP and specialist)      */
/* ------------------------------------------------------------------ */

export const startCall = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const caseId = req.params.id;
    const emergencyCase = await EmergencyCase.findById(caseId);
    if (!emergencyCase) {
      return res.status(404).json({ success: false, message: "Case not found." });
    }
    if (emergencyCase.status !== "assigned") {
      return res.status(400).json({ success: false, message: "This case is not in a callable state." });
    }

    const isParticipant =
      String(emergencyCase.postedByDoctor) === String(doc._id) ||
      (emergencyCase.acceptedSpecialist && String(emergencyCase.acceptedSpecialist) === String(doc._id));
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: "Only case participants can log a call." });
    }

    if (emergencyCase.callLog?.startedAt && !emergencyCase.callLog?.endedAt) {
      return res.status(400).json({ success: false, message: "A call is already in progress." });
    }

    emergencyCase.callLog = {
      startedAt: new Date(),
      endedAt: null,
      durationSec: 0,
      notes: emergencyCase.callLog?.notes || "",
      startedBy: doc._id
    };
    await emergencyCase.save();

    return res.json({ success: true, message: "Call started.", data: emergencyCase.callLog });
  } catch (err) {
    console.error("[Emergency] startCall error:", err);
    return res.status(500).json({ success: false, message: "Failed to start the call." });
  }
};

export const endCall = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const caseId = req.params.id;
    const emergencyCase = await EmergencyCase.findById(caseId);
    if (!emergencyCase) {
      return res.status(404).json({ success: false, message: "Case not found." });
    }

    const isParticipant =
      String(emergencyCase.postedByDoctor) === String(doc._id) ||
      (emergencyCase.acceptedSpecialist && String(emergencyCase.acceptedSpecialist) === String(doc._id));
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: "Only case participants can log a call." });
    }

    const startedAt = emergencyCase.callLog?.startedAt;
    if (!startedAt) {
      return res.status(400).json({ success: false, message: "No call is in progress." });
    }

    const durationSec = Math.round((Date.now() - new Date(startedAt).getTime()) / 1000);
    const notes = safe(req.body?.notes).slice(0, 2000);
    emergencyCase.callLog = {
      ...(emergencyCase.callLog || {}),
      endedAt: new Date(),
      durationSec: Math.max(0, durationSec),
      notes
    };
    await emergencyCase.save();

    return res.json({ success: true, message: "Call ended and logged.", data: emergencyCase.callLog });
  } catch (err) {
    console.error("[Emergency] endCall error:", err);
    return res.status(500).json({ success: false, message: "Failed to end the call." });
  }
};

/* ------------------------------------------------------------------ */
/* OUTCOME & PROFESSIONAL RECORD                                       */
/* ------------------------------------------------------------------ */

export const documentOutcome = async (req, res) => {
  try {
    const doc = requireEligibleDoctor(req, res);
    if (!doc) return;

    const caseId = req.params.id;
    const emergencyCase = await EmergencyCase.findById(caseId);
    if (!emergencyCase) {
      return res.status(404).json({ success: false, message: "Case not found." });
    }
    if (!emergencyCase.acceptedSpecialist || String(emergencyCase.acceptedSpecialist) !== String(doc._id)) {
      return res.status(403).json({ success: false, message: "Only the assigned specialist can document outcomes." });
    }
    if (emergencyCase.status === "resolved" || emergencyCase.status === "cancelled") {
      return res.status(400).json({ success: false, message: "This case is already documented." });
    }

    const { summary, suggestedFollowUp } = req.body || {};
    if (!safe(summary)) {
      return res.status(400).json({ success: false, message: "Outcome summary is required." });
    }

    emergencyCase.outcome = {
      summary: safe(summary).slice(0, 5000),
      suggestedFollowUp: safe(suggestedFollowUp).slice(0, 2000),
      documentedAt: new Date()
    };
    emergencyCase.status = "resolved";
    await emergencyCase.save();

    notifySocket("emergency:caseResolved", emergencyCase.postedByDoctor, {
      caseId: String(emergencyCase._id)
    });

    const updated = await EmergencyCase.findById(caseId).populate("acceptedSpecialist", "name specialization profileImage").lean();
    return res.json({
      success: true,
      message: "Outcome documented. It has been added to your professional record.",
      data: getCaseSummary(updated, { specialist: updated.acceptedSpecialist })
    });
  } catch (err) {
    console.error("[Emergency] documentOutcome error:", err);
    return res.status(500).json({ success: false, message: "Failed to document the outcome." });
  }
};

export const getMyResolutions = async (req, res) => {
  try {
    const adopt = requireEligibleDoctor(req, res);
    if (!adopt) return;

    const cases = await EmergencyCase.find({
      acceptedSpecialist: req.user._id,
      status: "resolved"
    })
      .sort({ createdAt: -1 })
      .populate("postedByDoctor", "name specialization clinicName profileImage city")
      .lean();

    const data = cases.map((c) => getCaseSummary(c, { poster: c.postedByDoctor, specialist: req.user }));

    return res.json({
      success: true,
      message: "Resolutions loaded.",
      data,
      meta: { count: data.length }
    });
  } catch (err) {
    console.error("[Emergency] getMyResolutions error:", err);
    return res.status(500).json({ success: false, message: "Failed to load resolutions." });
  }
};

export const getMyAssignedCases = async (req, res) => {
  try {
    const adopt = requireEligibleDoctor(req, res);
    if (!adopt) return;

    const cases = await EmergencyCase.find({
      acceptedSpecialist: req.user._id,
      status: "assigned"
    })
      .sort({ updatedAt: -1 })
      .populate("postedByDoctor", "name specialization clinicName profileImage city")
      .lean();

    const data = cases.map((c) => getCaseSummary(c, { poster: c.postedByDoctor, specialist: req.user }));

    return res.json({ success: true, message: "Assigned cases loaded.", data });
  } catch (err) {
    console.error("[Emergency] getMyAssignedCases error:", err);
    return res.status(500).json({ success: false, message: "Failed to load assigned cases." });
  }
};