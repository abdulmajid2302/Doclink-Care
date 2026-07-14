import mongoose from 'mongoose';
import 'dotenv/config';
import Doctor from '../Models/Doctor.js';
import Review from '../Models/Review.js';

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    const doctors = await Doctor.find({ name: /Hussain/i });
    console.log(`Found ${doctors.length} doctors matching 'Hussain'`);

    for (const d of doctors) {
        const countRes = await Review.countDocuments({ doctorId: d._id });
        console.log(`Doctor: ${d.name} (${d._id})`);
        console.log(`- numReviews (DB field): ${d.numReviews}`);
        console.log(`- Reviews in DB: ${countRes}`);
        console.log(`- Specialization: ${d.specialization}`);
    }

    process.exit();
}
check();
