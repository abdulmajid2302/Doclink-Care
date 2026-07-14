
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Review from '../Models/Review.js';
import Doctor from '../Models/Doctor.js';

dotenv.config();

async function sync() {
    console.log('Syncing ratings on Atlas...');
    await mongoose.connect(process.env.MONGO_URI);

    const doctors = await Doctor.find({ isDeleted: { $ne: true } });
    console.log(`Processing ${doctors.length} doctors...`);

    for (const doc of doctors) {
        const reviews = await Review.find({ doctorId: doc._id });
        let rating = 0;
        let numReviews = 0;
        if (reviews.length > 0) {
            rating = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
            numReviews = reviews.length;
        }
        await Doctor.updateOne({ _id: doc._id }, { $set: { rating, numReviews } });
        console.log(` - ${doc.name}: Rating=${rating.toFixed(1)}, Reviews=${numReviews}`);
    }

    console.log('Sync complete.');
    process.exit(0);
}
sync();
