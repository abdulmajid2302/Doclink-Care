import mongoose from "mongoose";

const healthQuestionSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true
    },
    patientMask: {
      age: { type: Number, min: 0, max: 120, required: true },
      gender: { type: String, enum: ["male", "female", "other"], default: "other" }
    },
    lastDisease: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    title: {
      type: String,
      trim: true,
      required: [true, "Title is required"],
      maxlength: 300
    },
    body: {
      type: String,
      trim: true,
      required: [true, "Question is required"],
      maxlength: 5000
    },
    category: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    isUrgent: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
      index: true
    },
    answerCount: {
      type: Number,
      default: 0
    },
    unreadAnswerCount: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

healthQuestionSchema.index({ patientId: 1, createdAt: -1 });
healthQuestionSchema.index({ status: 1, isUrgent: -1, createdAt: -1 });

const HealthQuestion = mongoose.model("HealthQuestion", healthQuestionSchema);

export default HealthQuestion;