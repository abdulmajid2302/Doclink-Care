import mongoose from "mongoose";

const questionAnswerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HealthQuestion",
      required: true,
      index: true
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true
    },
    body: {
      type: String,
      trim: true,
      required: [true, "Answer is required"],
      maxlength: 5000
    },
    isHelpful: {
      type: Boolean,
      default: null
    },
    readByPatient: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

questionAnswerSchema.index({ questionId: 1, doctorId: 1 }, { unique: true });
questionAnswerSchema.index({ doctorId: 1, createdAt: -1 });

const QuestionAnswer = mongoose.model("QuestionAnswer", questionAnswerSchema);

export default QuestionAnswer;