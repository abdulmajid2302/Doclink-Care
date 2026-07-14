import mongoose from 'mongoose';
import 'dotenv/config';
import Review from '../Models/Review.js';

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    const idS = "69cc21a9530c6b97833ca76d";
    const idO = new mongoose.Types.ObjectId(idS);

    const byString = await Review.find({ doctorId: idS });
    const byObject = await Review.find({ doctorId: idO });
    const all = await Review.find({});

    console.log('Total reviews in collection:', all.length);
    console.log('Found by String ID:', byString.length);
    console.log('Found by Object ID:', byObject.length);

    if (all.length > 0) {
        console.log('First review doctorId type:', all[0].doctorId.constructor.name);
        console.log('First review doctorId stringified:', String(all[0].doctorId));
    }

    process.exit();
}
check();
