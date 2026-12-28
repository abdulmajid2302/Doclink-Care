import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const clinicAssistantSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters']
    },
    phone: {
        type: String,
        trim: true
    },
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true,
        index: true
    },
    role: {
        type: String,
        enum: ['assistant'],
        default: 'assistant'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    // Wrong-password lockout (same rule as patients and doctors).
    loginAttempts: {
        type: Number,
        default: 0
    },
    lockoutUntil: {
        type: Date,
        default: null
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true
    },
    deletedAt: {
        type: Date
    },
    googleId: {
        type: String,
        sparse: true,
        unique: true
    },
    otp: {
        type: String
    },
    otpExpiry: {
        type: Date
    },
    otpAttempts: {
        type: Number,
        default: 0
    },
    // Exact send timestamp — the resend cooldown measures from this, not from
    // otpExpiry, because the WhatsApp channel uses the gateway's TTL.
    otpSentAt: {
        type: Date
    },
    // 'whatsapp' → OpenWA-OTP owns this code and verifies it; 'email' → we do.
    otpChannel: {
        type: String,
        enum: ['email', 'whatsapp', null],
        default: null
    }
}, {
    timestamps: true
});

clinicAssistantSchema.pre('save', async function () {
    if (this.isModified('password')) {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    }
});

clinicAssistantSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

const ClinicAssistant = mongoose.model('ClinicAssistant', clinicAssistantSchema);

export default ClinicAssistant;
