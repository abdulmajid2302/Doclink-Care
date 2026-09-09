import HealthQuestion from "../Models/HealthQuestion.js";
import EmergencyIncident from "../Models/EmergencyIncident.js";
import Patient from "../Models/Patient.js";
import Doctor from "../Models/Doctor.js";
import { analyzeEmergencySafety, getEmergencyGuidance } from "../utils/emergencyAI.js";

/**
 * Determine best matching doctor specialization based on symptoms
 */
const inferSpecialization = (symptoms = []) => {
  const symStr = symptoms.join(" ").toLowerCase();

  if (/chest|heart|palpitat|bp|blood pressure|cardio/i.test(symStr)) {
    return "Cardiologist";
  }
  if (/skin|rash|itch|acne|hair|eczema|psoriasis|fungal/i.test(symStr)) {
    return "Dermatologist";
  }
  if (/headache|migraine|dizzi|nerve|numb|spine|brain/i.test(symStr)) {
    return "Neurologist";
  }
  if (/stomach|gastric|acid|vomit|nausea|diarrhea|constipat|liver|digest/i.test(symStr)) {
    return "Gastroenterologist";
  }
  if (/ear|nose|throat|sinus|hearing|tonsil/i.test(symStr)) {
    return "ENT Specialist";
  }
  if (/bone|joint|knee|back pain|fracture|muscle|arthritis/i.test(symStr)) {
    return "Orthopedic Surgeon";
  }
  if (/child|baby|infant|pediatr/i.test(symStr)) {
    return "Pediatrician";
  }
  if (/period|pregnan|gynae|menstrua|ovary/i.test(symStr)) {
    return "Gynecologist";
  }
  if (/depress|anxiety|stress|mental|panic|sleep/i.test(symStr)) {
    return "Psychiatrist";
  }
  if (/eye|vision|blur|cataract/i.test(symStr)) {
    return "Ophthalmologist";
  }
  return "General Physician";
};

/**
 * Calculate age from Date of Birth
 */
const calculateAge = (dob) => {
  if (!dob) return null;
  const birthDate = new Date(dob);
  if (isNaN(birthDate.getTime())) return null;
  const diff = Date.now() - birthDate.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
};

/**
 * 1. Real-time safety check before sending message
 */
export const checkQuestionSafety = async (req, res) => {
  try {
    const { question, symptoms = [], medicalHistory = "" } = req.body;

    if (!question || question.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid question to evaluate safety.",
      });
    }

    const safetyResult = await analyzeEmergencySafety({
      question,
      symptoms,
      medicalHistory,
    });

    if (safetyResult.isEmergency) {
      // Log emergency incident immediately
      const incident = new EmergencyIncident({
        patientId: req.user?._id || null,
        category: safetyResult.category,
        keywordsDetected: safetyResult.detectedKeywords,
        severity: "critical",
        messageSnippet: question.substring(0, 250),
        patientActionTaken: "pending_acknowledgement",
      });
      await incident.save();

      return res.json({
        success: true,
        isEmergency: true,
        category: safetyResult.category,
        detectedKeywords: safetyResult.detectedKeywords,
        guidance: safetyResult.guidance,
        incidentId: incident._id,
      });
    }

    return res.json({
      success: true,
      isEmergency: false,
      category: "none",
      guidance: null,
    });
  } catch (error) {
    console.error("Safety check error:", error);
    res.status(500).json({
      success: false,
      message: "Safety evaluation encountered an error.",
    });
  }
};

/**
 * 2. Submit Question (Patient Flow)
 */
export const submitQuestion = async (req, res) => {
  try {
    const {
      question,
      symptoms = [],
      medicalHistory = "",
      attachments = [],
      targetSpecialization: customSpecialization,
    } = req.body;

    // Validation: 10+ characters
    if (!question || question.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: "Question must be at least 10 characters long.",
      });
    }

    // Validation: At least one symptom selected
    if (!Array.isArray(symptoms) || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one symptom.",
      });
    }

    // Safety Screen: Check for Emergency Keywords / Intent via Gemini AI
    const safetyResult = await analyzeEmergencySafety({
      question,
      symptoms,
      medicalHistory,
    });

    if (safetyResult.isEmergency) {
      // Create Emergency Incident Record
      const incident = new EmergencyIncident({
        patientId: req.user._id,
        category: safetyResult.category,
        keywordsDetected: safetyResult.detectedKeywords,
        severity: "critical",
        messageSnippet: question.substring(0, 250),
        patientActionTaken: "blocked_from_doctor_queue",
        alertSentToTeam: true,
      });
      await incident.save();

      // BLOCK message from doctor queue and return emergency popup response
      return res.status(403).json({
        success: false,
        isEmergency: true,
        incidentId: incident._id,
        message: "EMERGENCY DETECTED: This message requires urgent emergency care.",
        emergency: safetyResult.guidance,
      });
    }

    // Retrieve Patient to obtain ONLY age and gender
    const patient = await Patient.findById(req.user._id).select("dateOfBirth gender").lean();
    const calculatedAge = patient ? calculateAge(patient.dateOfBirth) : null;
    const gender = patient?.gender || "unknown";

    const specialization = customSpecialization || inferSpecialization(symptoms);

    // Assign to an available approved doctor matching specialization
    let assignedDoctor = await Doctor.findOne({
      specialization: new RegExp(specialization, "i"),
      isApproved: true,
      verificationStatus: "approved",
      isSuspended: { $ne: true },
      isDeleted: { $ne: true },
    }).select("_id name specialization");

    // Fallback to general physician if no specialist found
    if (!assignedDoctor) {
      assignedDoctor = await Doctor.findOne({
        isApproved: true,
        verificationStatus: "approved",
        isSuspended: { $ne: true },
        isDeleted: { $ne: true },
      }).select("_id name specialization");
    }

    // Process attachments
    const formattedAttachments = (attachments || []).map((att) => ({
      url: att.url || att,
      publicId: att.publicId || "",
      fileName: att.fileName || "medical-attachment",
      fileType: att.fileType || "image",
      uploadedAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Auto-delete after 1 year
    }));

    // Create question with encrypted medical history & anonymized demographics
    const newQuestion = new HealthQuestion({
      patientId: req.user._id,
      patientDemographics: {
        age: calculatedAge,
        gender: gender,
      },
      question: question.trim(),
      symptoms,
      medicalHistory: medicalHistory.trim(), // AES-256-GCM encrypted in model pre-save
      attachments: formattedAttachments,
      targetSpecialization: specialization,
      assignedDoctorId: assignedDoctor?._id || null,
      status: "pending",
    });

    await newQuestion.save();

    res.status(201).json({
      success: true,
      message: "Your question has been sent. Doctor will respond within 24 hours.",
      data: {
        id: newQuestion._id,
        question: newQuestion.question,
        symptoms: newQuestion.symptoms,
        targetSpecialization: newQuestion.targetSpecialization,
        status: newQuestion.status,
        expectedResponseTime: "Within 24 hours",
        createdAt: newQuestion.createdAt,
      },
    });
  } catch (error) {
    console.error("Submit question error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit health question.",
    });
  }
};

/**
 * 3. Get Patient's Submitted Questions
 */
export const getPatientQuestions = async (req, res) => {
  try {
    const questions = await HealthQuestion.find({ patientId: req.user._id })
      .populate("assignedDoctorId", "name specialization profileImage")
      .sort({ createdAt: -1 })
      .lean();

    const formatted = questions.map((q) => ({
      _id: q._id,
      question: q.question,
      symptoms: q.symptoms,
      targetSpecialization: q.targetSpecialization,
      status: q.status,
      attachmentsCount: q.attachments?.length || 0,
      attachments: q.attachments || [],
      doctorResponse: q.doctorResponse,
      assignedDoctor: q.assignedDoctorId
        ? {
            name: q.assignedDoctorId.name,
            specialization: q.assignedDoctorId.specialization,
            profileImage: q.assignedDoctorId.profileImage,
          }
        : null,
      createdAt: q.createdAt,
      updatedAt: q.updatedAt,
    }));

    res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error("Get patient questions error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch health questions.",
    });
  }
};

/**
 * 4. Acknowledge Emergency Action (Patient Flow)
 */
export const acknowledgeEmergencyAction = async (req, res) => {
  try {
    const { incidentId, actionTaken } = req.body;

    if (incidentId) {
      await EmergencyIncident.findByIdAndUpdate(incidentId, {
        patientActionTaken: actionTaken || "acknowledged_emergency",
        actionTimestamp: new Date(),
        status: "acknowledged",
      });
    }

    res.json({
      success: true,
      message: "Emergency response logged safely.",
    });
  } catch (error) {
    console.error("Emergency ack error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to log emergency action.",
    });
  }
};

/**
 * 5. Doctor Flow: Get Questions
 * PRIVACY GUARANTEE: Patient's identity (name, email, phone, ID) is COMPLETELY HIDDEN.
 * Doctor sees ONLY: age, gender, symptoms, question, images.
 */
export const getDoctorQuestions = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const doctor = await Doctor.findById(doctorId).select("specialization").lean();

    const specRegex = doctor?.specialization
      ? new RegExp(doctor.specialization, "i")
      : null;

    const query = {
      $or: [
        { assignedDoctorId: doctorId },
        {
          assignedDoctorId: null,
          targetSpecialization: specRegex || "General Physician",
          status: "pending",
        },
      ],
      status: { $ne: "flagged_emergency" },
    };

    // STRICT PROJECTION: Explicitly do NOT select patientId
    const questions = await HealthQuestion.find(query)
      .select(
        "patientDemographics symptoms question attachments targetSpecialization status doctorResponse createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    // Sanitized output format
    const sanitizedQuestions = questions.map((q) => ({
      _id: q._id,
      age: q.patientDemographics?.age ?? "Not specified",
      gender: q.patientDemographics?.gender ?? "Not specified",
      symptoms: q.symptoms || [],
      question: q.question,
      attachments: (q.attachments || []).map((att) => ({
        url: att.url,
        fileName: att.fileName,
        fileType: att.fileType,
      })),
      targetSpecialization: q.targetSpecialization,
      status: q.status,
      doctorResponse: q.doctorResponse,
      createdAt: q.createdAt,
    }));

    res.json({
      success: true,
      data: sanitizedQuestions,
    });
  } catch (error) {
    console.error("Doctor get questions error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch patient questions.",
    });
  }
};

/**
 * 6. Doctor Flow: Accept Question
 */
export const acceptQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const doctorId = req.user._id;

    const question = await HealthQuestion.findById(id);
    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    if (question.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Question is already ${question.status}.`,
      });
    }

    question.status = "accepted";
    question.assignedDoctorId = doctorId;
    await question.save();

    res.json({
      success: true,
      message: "Question accepted. You can now respond.",
      data: {
        id: question._id,
        status: question.status,
      },
    });
  } catch (error) {
    console.error("Accept question error:", error);
    res.status(500).json({ success: false, message: "Failed to accept question." });
  }
};

/**
 * 7. Doctor Flow: Respond to Question
 */
export const respondToQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const { answer, followUpAdvice } = req.body;
    const doctorId = req.user._id;

    if (!answer || answer.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: "Response answer must be at least 10 characters.",
      });
    }

    const doctor = await Doctor.findById(doctorId).select("name specialization").lean();
    const question = await HealthQuestion.findById(id);

    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    question.status = "answered";
    question.assignedDoctorId = doctorId;
    question.doctorResponse = {
      doctorId,
      doctorName: doctor?.name ? `Dr. ${doctor.name}` : "Specialist Doctor",
      doctorSpecialization: doctor?.specialization || "General Physician",
      answer: answer.trim(),
      followUpAdvice: followUpAdvice ? followUpAdvice.trim() : "",
      answeredAt: new Date(),
    };

    await question.save();

    res.json({
      success: true,
      message: "Response successfully sent to patient.",
      data: question.doctorResponse,
    });
  } catch (error) {
    console.error("Respond question error:", error);
    res.status(500).json({ success: false, message: "Failed to send response." });
  }
};

/**
 * 8. Doctor Flow: Get Emergency Alerts
 */
export const getDoctorEmergencyAlerts = async (req, res) => {
  try {
    const doctorId = req.user._id;

    const alerts = await EmergencyIncident.find({
      $or: [{ assignedDoctorId: doctorId }, { status: "active_alert" }],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    res.json({
      success: true,
      data: alerts.map((a) => ({
        _id: a._id,
        category: a.category,
        keywordsDetected: a.keywordsDetected,
        severity: a.severity,
        messageSnippet: a.messageSnippet,
        patientActionTaken: a.patientActionTaken,
        status: a.status,
        createdAt: a.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get emergency alerts error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch emergency alerts." });
  }
};
