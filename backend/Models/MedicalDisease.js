import mongoose from "mongoose";

const MedicalDiseaseSchema = new mongoose.Schema({
    disease: {
        type: String,
        required: true,
        unique: true
    },
    symptoms: {
        type: [String],
        required: true
    },
    severity: {
        type: String,
        enum: ["low", "medium", "high"],
        required: true
    },
    description: {
        type: String,
        required: true
    },
    recommended_doctor: {
        type: String,
        required: true
    },
    embedding: {
        type: [Number], // For vector search
        default: []
    }
}, { timestamps: true });

// Index for symptoms text search as a fallback
MedicalDiseaseSchema.index({ symptoms: 'text', disease: 'text', description: 'text' });

const MedicalDisease = mongoose.model("MedicalDisease", MedicalDiseaseSchema);

export default MedicalDisease;
