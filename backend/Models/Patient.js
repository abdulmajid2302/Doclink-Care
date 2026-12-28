import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { normalizePhone } from "../utils/phoneNormalization.js";
import { encryptField, decryptField } from "../utils/encryption.js";

const patientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"],
        trim: true
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Please enter a valid email"]
    },
    password: {
        type: String,
        required: [true, "Password is required"],
        minlength: [8, "Password must be at least 8 characters"]
    },
    phone: {
        type: String,
        trim: true,
        unique: true,
        sparse: true
    },
    role: {
        type: String,
        enum: ["patient", "deleted_patient"],
        default: "patient"
    },
    dateOfBirth: Date,
    gender: {
        type: String,
        enum: ["male", "female", "other"]
    },
    // Basic health facts collected by the short sign-in questionnaire.
    // Values can be estimates — patients are told a guess is fine.
    heightCm: { type: Number },
    weightKg: { type: Number },
    medicalConditions: { type: [String], default: [] },
    // Allergies and daily medicines — asked right after the illnesses so the
    // doctor sees the full basic picture with every appointment.
    allergies: { type: [String], default: [] },
    currentMedicines: { type: [String], default: [] },
    // True once the patient finished (or explicitly skipped) the questionnaire,
    // so it only asks once per account.
    basicsCompleted: { type: Boolean, default: false },
    bloodGroup: {
        type: String,
        enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
    },
    profilePicture: {
        filename: String,
        path: String,
        mimetype: String
    },
    profileImage: {
        type: String
    },
    lastLogin: Date,
    otp: String,
    otpExpiry: Date,
    otpAttempts: { type: Number, default: 0 },
    // Exact send timestamp — the 2-minute resend cooldown is measured from this
    // rather than back-calculated from otpExpiry, because the WhatsApp channel
    // uses the gateway's TTL (5 min) and not our 10-minute one.
    otpSentAt: Date,
    // Which channel the LIVE code was delivered on. 'whatsapp' means OpenWA-OTP
    // generated it and must verify it; 'email' means DocLink compares `otp`.
    // Required — without it a WhatsApp code would be checked against a value
    // that was never sent to the user.
    otpChannel: { type: String, enum: ['email', 'whatsapp', null], default: null },
    googleId: String,
    // "sub" from Sign in with Apple (stable per person for our app).
    appleId: { type: String, index: true, sparse: true },
    registeredByDoctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        index: true
    },
    registeredByAssistant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ClinicAssistant'
    },
    createdVia: {
        type: String,
        enum: ['self', 'clinic_assistant', 'google', 'apple'],
        default: 'self'
    },
    mustChangePassword: {
        type: Boolean,
        default: false
    },
    isSuspended: {
        type: Boolean,
        default: false
    },
    suspendedReason: {
        type: String,
        trim: true,
        default: ''
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true
    },
    deletedAt: {
        type: Date,
        default: null
    },
    loginAttempts: {
        type: Number,
        default: 0
    },
    lockoutUntil: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

// Pre-save middleware - combined password hashing and timestamp update
patientSchema.pre("save", async function () {
    // Normalize phone number
    if (this.phone) {
        this.phone = normalizePhone(this.phone);
    }

    // Only hash password if it's modified
    if (this.isModified("password")) {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    }
});

// Post-init hook: No PII fields currently on Patient, placeholder for future FLE
patientSchema.post('init', function () {
    // Currently no encrypted PII fields on Patient schema beyond password
    // Add decryptField calls here if CNIC or health ID fields are added
});

// Compare password method
patientSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Virtual for full name
patientSchema.virtual("fullName").get(function () {
    return this.name;
});

const Patient = mongoose.model("Patient", patientSchema);

export default Patient;
