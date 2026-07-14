import mongoose from 'mongoose';
import 'dotenv/config';
import Doctor from '../Models/Doctor.js';
import Review from '../Models/Review.js';

async function check() {
    try {
        const uri = process.env.MONGO_URI;
        console.log('Connecting to MongoDB...');
        await mongoose.connect(uri);

        const doctors = await Doctor.find({ isApproved: true, isDeleted: { $ne: true } });
        console.log(`Found ${doctors.length} approved doctors.`);

        for (const d of doctors) {
            const reviews = await Review.find({ doctorId: d._id });
            if (reviews.length > 0 || d.numReviews > 0) {
                console.log(`DOCTOR: ${d.name} (${d._id})`);
                console.log(`  - DB aggregated numReviews: ${d.numReviews}`);
                console.log(`  - Actual Review documents found: ${reviews.length}`);

                if (reviews.length > 0) {
                    console.log(`  - Sample Review patientId: ${reviews[0].patientId}`);
                    console.log(`  - Sample Review comment: ${reviews[0].comment}`);
                }
            }
        }

    } catch (err) {
        console.error('Check failed:', err);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}
check();
