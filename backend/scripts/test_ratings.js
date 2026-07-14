
import mongoose from 'mongoose';
import Doctor from '../Models/Doctor.js';

async function check() {
    await mongoose.connect('mongodb://localhost:27017/DocLink');
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Collections:', collections.map(c => c.name));

    const count = await Doctor.countDocuments();
    console.log('Doctor Count:', count);

    const doctors = await Doctor.find({}, 'name rating numReviews verificationStatus');
    console.log('--- DOCTORS RATING CHECK ---');
    doctors.forEach(d => {
        console.log(`${d.name}: Rating=${d.rating}, Reviews=${d.numReviews}`);
    });
    process.exit(0);
}
check();
