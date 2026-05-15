import mongoose from 'mongoose';
import 'dotenv/config';
import Doctor from './backend/Models/Doctor.js';
import Review from './backend/Models/Review.js';

async function check() {
    await mongoose.connect(process.env.MONGODB_URI);
    const doctors = await Doctor.find({ name: /Hussain/i });
    console.log('Doctors found:', doctors.map(d => ({ id: d._id, name: d.name, isApproved: d.isApproved, numReviews: d.numReviews })));

    for (const d of doctors) {
        const reviews = await Review.find({ doctorId: d._id });
        console.log(`Reviews for ${d.name} (${d._id}):`, reviews.length);
    }

    process.exit();
}
check();
