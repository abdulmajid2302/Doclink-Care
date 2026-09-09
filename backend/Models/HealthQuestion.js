import mongoose from "mongoose";
import { encryptField, decryptField } from "../utils/encryption.js";

const healthQuestionSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },
    // Demographics stored directly on question so doctor NEVER needs access to patient record
    patientDemographics: {
      age: {
        type: Number,
        default: null,
      },
      gender: {
        type: String,
        enum: ["male", "female", "other", "prefer_not_to_say", "unknown"],
        default: "unknown",
      },
    },
    question: {
      type: String,
      required: [true, "Question is required"],
      minlength: [10, "Question must be at least 10 characters"],
      trim: true,
    },
    symptoms: {
      type: [String],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: "At least one symptom must be selected",
      },
      required: true,
    },
    // Stored encrypted via AES-256-GCM
    medicalHistory: {
      type: String,
      default: "",
    },
    attachments: [
      {
        url: { type: String, required: true },
        publicId: { type: String },
        fileName: { type: String },
        fileType: { type: String },
        uploadedAt: { type: Date, default: Date.now },
        expiresAt: {
          type: Date,
          default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year retention
        },
      },
    ],
    targetSpecialization: {
      type: String,
      default: "General Physician",
      trim: true,
    },
    assignedDoctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "answered", "flagged_emergency", "cancelled"],
      default: "pending",
      index: true,
    },
    flaggedEmergency: {
      type: Boolean,
      default: false,
    },
    emergencyDetails: {
      category: { type: String },
      keywordsDetected: [{ type: String }],
      flaggedAt: { type: Date },
      actionTaken: { type: String, default: "" },
    },
    doctorResponse: {
      doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        default: null,
      },
      doctorName: { type: String, default: "" },
      doctorSpecialization: { type: String, default: "" },
      answer: { type: String, default: "" },
      followUpAdvice: { type: String, default: "" },
      answeredAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
  }
);

// Encrypt medicalHistory before saving if modified
healthQuestionSchema.pre("save", function () {
  if (this.isModified("medicalHistory") && this.medicalHistory) {
    this.medicalHistory = encryptField(this.medicalHistory);
  }
});

// Decrypt medicalHistory when initialized from database
healthQuestionSchema.post("init", function () {
  if (this.medicalHistory) {
    this.medicalHistory = decryptField(this.medicalHistory);
  }
});

const HealthQuestion = mongoose.model("HealthQuestion", healthQuestionSchema);

export default HealthQuestion;
