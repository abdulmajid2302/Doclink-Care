import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: false // Optional for manual reviews
    },
    appointmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Appointment',
        required: false, // Optional for manual reviews
        unique: true,
        sparse: true // Allows multiple null/missing values
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    comment: {
        type: String,
        trim: true,
        maxlength: 500
    },
    // For Manual Admin Reviews
    isManual: {
        type: Boolean,
        default: false
    },
    manualPatientName: {
        type: String,
        trim: true
    },
    manualPatientImage: {
        type: String,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for fetching reviews by doctor
reviewSchema.index({ doctorId: 1, createdAt: -1 });

const Review = mongoose.model('Review', reviewSchema);

export default Review;
