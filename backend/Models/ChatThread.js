import mongoose from "mongoose";

const chatThreadSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open"
    },
    lastMessageAt: {
      type: Date,
      default: Date.now
    },
    lastMessagePreview: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500
    },
    lastSenderId: {
      type: mongoose.Schema.Types.ObjectId
    },
    urgent: {
      type: Boolean,
      default: false
    },
    unreadPatient: {
      type: Number,
      default: 0,
      min: 0
    },
    unreadDoctor: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

chatThreadSchema.index({ patientId: 1, doctorId: 1 }, { unique: true });
chatThreadSchema.index({ doctorId: 1, lastMessageAt: -1 });
chatThreadSchema.index({ patientId: 1, lastMessageAt: -1 });

const ChatThread = mongoose.model("ChatThread", chatThreadSchema);

export default ChatThread;