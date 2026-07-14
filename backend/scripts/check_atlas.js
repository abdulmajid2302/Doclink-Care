
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Review from '../Models/Review.js';
import Doctor from '../Models/Doctor.js';

dotenv.config();

async function check() {
    console.log('Connecting to Atlas...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected.');

    const doctors = await Doctor.find({}, 'name rating numReviews');
    console.log('Doctor count:', doctors.length);

    const majid = doctors.find(d => d.name.includes('Majid'));
    if (majid) {
        console.log(`Majid found: ID=${majid._id}, Current Rating=${majid.rating}, Reviews Count=${majid.numReviews}`);
        const reviews = await Review.find({ doctorId: majid._id });
        console.log(`Found ${reviews.length} reviews for Majid in Atlas.`);
        reviews.forEach(r => console.log(` - ${r.rating} stars: ${r.comment}`));
    } else {
        console.log('Majid NOT found in database.');
    }

    process.exit(0);
}
check();
