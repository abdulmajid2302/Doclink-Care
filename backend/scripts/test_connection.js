import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import 'dotenv/config';

// Import Models
import Review from '../Models/Review.js';
import Patient from '../Models/Patient.js';
import Doctor from '../Models/Doctor.js';

const app = express();
app.use(cors());

// Connect to DB same as main server
mongoose.connect(process.env.MONGO_URI).then(() => console.log("✅ Diagnostic Tunnel Connected to Database"));

app.get('/api/reviews/:docId', async (req, res) => {
    try {
        const { docId } = req.params;
        const cleanId = docId.trim();
        console.log(` [TUNNEL] Fetching real reviews for: ${cleanId}`);

        // Try to find by ID
        let reviews = await Review.find({ doctorId: cleanId })
            .populate('patientId', 'name profileImage profilePicture')
            .sort({ createdAt: -1 })
            .lean();
        // If no reviews found by ID, try finding the doctor name and searching by manualDoctorName
        if (reviews.length === 0) {
            const doctor = await Doctor.findById(cleanId).lean();
            if (doctor) {
                console.log(`⚠️ [TUNNEL] ID match empty for ${doctor.name}, trying Name match...`);
                reviews = await Review.find({ manualDoctorName: doctor.name }).lean();
            }
        }

        const processed = reviews.map(r => ({
            ...r,
            _id: r._id.toString(),
            patientName: r.patientId?.name || r.manualPatientName || 'Verified Patient',
            patientImage: r.patientId?.profileImage || r.patientId?.profilePicture || r.manualPatientImage || null
        }));

        res.json({ success: true, data: processed });
    } catch (err) {
        console.error("Tunnel Error:", err);
        res.json({ success: true, data: [] });
    }
});

app.listen(5001, () => {
    console.log("\n🚀 FINAL DATABASE TUNNEL ACTIVE ON PORT 5001");
});
