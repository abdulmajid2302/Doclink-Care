import mongoose from 'mongoose';

const blockedPatientSchema = new mongoose.Schema({
    doctorId: {
        type: String,
        ref: 'Doctor',
        required: true
    },
    patientId: {
        type: String,
        ref: 'Patient',
        required: true
    },
    rejectionCount: {
        type: Number,
        default: 0
    },
    isBlocked: {
        type: Boolean,
        default: false
    },
    blockedAt: {
        type: Date
    }
}, {
    timestamps: true
});

// Compound index to ensure unique pair of doctor and patient
blockedPatientSchema.index({ doctorId: 1, patientId: 1 }, { unique: true });

const BlockedPatient = mongoose.model('BlockedPatient', blockedPatientSchema);

export default BlockedPatient;
