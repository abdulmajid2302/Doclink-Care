import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200
    },
    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },
    target: {
        type: String,
        enum: ['all', 'doctors', 'patients'],
        default: 'all'
    },
    type: {
        type: String,
        enum: ['info', 'warning', 'success', 'urgent'],
        default: 'info'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    }
}, {
    timestamps: true
});

announcementSchema.index({ target: 1, isActive: 1, expiresAt: -1 });

const Announcement = mongoose.model('Announcement', announcementSchema);

export default Announcement;
