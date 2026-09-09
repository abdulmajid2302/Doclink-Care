import mongoose from "mongoose";

const emergencyIncidentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HealthQuestion",
      default: null,
    },
    assignedDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null,
      index: true,
    },
    category: {
      type: String,
      enum: [
        "life_threatening",
        "suicidal_self_harm",
        "dangerous_requests",
        "abuse_sexual",
        "general_emergency",
      ],
      required: true,
      index: true,
    },
    keywordsDetected: [
      {
        type: String,
        trim: true,
      },
    ],
    severity: {
      type: String,
      enum: ["critical", "high", "medium"],
      default: "critical",
    },
    messageSnippet: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    patientActionTaken: {
      type: String,
      default: "pending_acknowledgement", // e.g., 'calling_1122', 'visiting_er', 'acknowledged'
    },
    actionTimestamp: {
      type: Date,
      default: null,
    },
    alertSentToDoctor: {
      type: Boolean,
      default: false,
    },
    alertSentToTeam: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ["active_alert", "acknowledged", "resolved", "escalated"],
      default: "active_alert",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const EmergencyIncident = mongoose.model("EmergencyIncident", emergencyIncidentSchema);

export default EmergencyIncident;
