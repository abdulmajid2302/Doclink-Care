import mongoose from "mongoose";

const emergencyBidSchema = new mongoose.Schema(
  {
    caseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EmergencyCase",
      required: true,
      index: true
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true
    },
    fee: {
      type: Number,
      required: [true, "Fee is required"],
      min: 0
    },
    message: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    status: {
      type: String,
      enum: ["pending", "selected", "declined", "withdrawn"],
      default: "pending"
    }
  },
  { timestamps: true }
);

emergencyBidSchema.index({ caseId: 1, doctorId: 1 }, { unique: true });
emergencyBidSchema.index({ doctorId: 1, createdAt: -1 });

const EmergencyBid = mongoose.model("EmergencyBid", emergencyBidSchema);

export default EmergencyBid;