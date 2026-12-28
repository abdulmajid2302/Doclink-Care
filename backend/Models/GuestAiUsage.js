import mongoose from "mongoose";

// Free AI questions spent by a signed-out device. Keyed by IP + user-agent so
// the 3 free guest questions survive closed tabs, cleared local storage and
// incognito windows on the same device. Never resets — signing in is the way
// to keep chatting.
const guestAiUsageSchema = new mongoose.Schema({
    deviceKey: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    count: {
        type: Number,
        default: 0
    },
    firstAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

const GuestAiUsage = mongoose.model("GuestAiUsage", guestAiUsageSchema);

export default GuestAiUsage;
