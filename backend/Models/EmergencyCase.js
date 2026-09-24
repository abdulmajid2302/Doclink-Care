import mongoose from "mongoose";

const callLogSchema = new mongoose.Schema(
  {
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    durationSec: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
    startedBy: { type: mongoose.Schema.Types.ObjectId, default: null }
  },
  { _id: false }
);

const emergencyCaseSchema = new mongoose.Schema(
  {
    postedByDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true
    },
    patientMask: {
      age: { type: Number, min: 0, max: 120, required: true },
      gender: { type: String, enum: ["male", "female", "other"], required: true }
    },
    complaint: {
      type: String,
      trim: true,
      required: [true, "Complaint is required"],
      maxlength: 3000
    },
    symptoms: {
      type: String,
      trim: true,
      maxlength: 5000
    },
    vitals: {
      bloodPressure: { type: String, trim: true, maxlength: 50 },
      heartRate: { type: String, trim: true, maxlength: 50 },
      temperature: { type: String, trim: true, maxlength: 50 },
      spo2: { type: String, trim: true, maxlength: 50 },
      respirations: { type: String, trim: true, maxlength: 50 }
    },
    priorHistory: {
      type: String,
      trim: true,
      maxlength: 3000
    },
    region: {
      type: String,
      trim: true,
      required: [true, "Region is required"],
      maxlength: 200
    },
    urgency: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium"
    },
    status: {
      type: String,
      enum: ["active", "assigned", "resolved", "cancelled"],
      default: "active",
      index: true
    },
    acceptedBid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EmergencyBid",
      default: null
    },
    acceptedSpecialist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null
    },
    callLog: {
      type: callLogSchema,
      default: () => ({})
    },
    outcome: {
      summary: { type: String, trim: true, maxlength: 5000, default: "" },
      suggestedFollowUp: { type: String, trim: true, maxlength: 2000, default: "" },
      documentedAt: { type: Date, default: null }
    }
  },
  { timestamps: true }
);

emergencyCaseSchema.index({ status: 1, urgency: 1, createdAt: -1 });
emergencyCaseSchema.index({ acceptedSpecialist: 1, status: 1 });
emergencyCaseSchema.index({ postedByDoctor: 1, createdAt: -1 });

const EmergencyCase = mongoose.model("EmergencyCase", emergencyCaseSchema);

export default EmergencyCase;