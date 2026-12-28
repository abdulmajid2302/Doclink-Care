import mongoose from "mongoose";

const medicationSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true, maxlength: 200 },
    dosage: { type: String, trim: true, maxlength: 200 },
    timing: { type: String, trim: true, maxlength: 200 },
    duration: { type: String, trim: true, maxlength: 200 },
    notes: { type: String, trim: true, maxlength: 500 }
  },
  { _id: false }
);

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, maxlength: 1000 },
    filename: { type: String, trim: true, maxlength: 255 },
    mimeType: { type: String, maxlength: 100 },
    size: { type: Number, max: 25 * 1024 * 1024 },
    transcript: { type: String, trim: true, maxlength: 5000, default: "" },
    durationMs: { type: Number, default: 0 }
  },
  { _id: false }
);

const actionCardSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["passport_request", "followup_invite"], required: true },
    title: { type: String, trim: true, maxlength: 200 },
    subtitle: { type: String, trim: true, maxlength: 500 },
    scopes: [{ type: String, maxlength: 50 }],
    clinicName: { type: String, trim: true, maxlength: 200 },
    suggestedDate: { type: String, trim: true, maxlength: 50 },
    suggestedSlot: { type: String, trim: true, maxlength: 50 },
    consentId: { type: mongoose.Schema.Types.ObjectId, ref: "DataConsent", default: null },
    status: { type: String, enum: ["pending", "accepted", "declined"], default: "pending" }
  },
  { _id: false }
);

const medicalReplySchema = new mongoose.Schema(
  {
    diagnosis: { type: String, trim: true, maxlength: 3000 },
    medications: [medicationSchema],
    advice: { type: String, trim: true, maxlength: 3000 },
    followUp: { type: String, trim: true, maxlength: 1000 }
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    threadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatThread",
      required: true,
      index: true
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    senderRole: {
      type: String,
      enum: ["patient", "doctor"],
      required: true
    },
    text: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: ""
    },
    kind: {
      type: String,
      enum: ["text", "medical", "image", "voice", "action"],
      default: "text"
    },
    attachment: {
      type: attachmentSchema,
      default: null
    },
    medicalReply: {
      type: medicalReplySchema,
      default: null
    },
    actionCard: {
      type: actionCardSchema,
      default: null
    },
    isUrgent: {
      type: Boolean,
      default: false
    },
    readByPatient: {
      type: Boolean,
      default: false
    },
    readByDoctor: {
      type: Boolean,
      default: false
    },
    readAt: {
      type: Date,
      default: null
    },
    // Set by the sender's device. Retrying a send with the same ID never
    // creates a second copy (WhatsApp-style reliable delivery).
    clientMessageId: {
      type: String,
      default: null
    },
    // When the recipient's device received the message (two grey ticks).
    deliveredAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

chatMessageSchema.index({ threadId: 1, createdAt: 1 });
chatMessageSchema.index(
  { threadId: 1, senderId: 1, clientMessageId: 1 },
  { unique: true, partialFilterExpression: { clientMessageId: { $type: "string" } } }
);

const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);

export default ChatMessage;