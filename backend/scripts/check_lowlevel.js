import mongoose from 'mongoose';
import 'dotenv/config';

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    const db = mongoose.connection.db;
    const reviews = await db.collection('reviews').find({}).toArray();
    console.log(`Total raw reviews count: ${reviews.length}`);
    if (reviews.length > 0) {
        console.log('Sample review doctorId:', reviews[0].doctorId);
        console.log('Sample review doctorId type:', typeof reviews[0].doctorId);
        console.log('Sample review doctorId constructor:', reviews[0].doctorId.constructor.name);
    }

    // Find reviews for Hussain
    const hussainId = new mongoose.Types.ObjectId("69cc21a9530c6b97833ca76d");
    const hDocs = await db.collection('reviews').find({ doctorId: hussainId }).toArray();
    console.log(`Reviews for Hussain using ObjectId: ${hDocs.length}`);

    const hStrDocs = await db.collection('reviews').find({ doctorId: "69cc21a9530c6b97833ca76d" }).toArray();
    console.log(`Reviews for Hussain using String: ${hStrDocs.length}`);

    process.exit();
}
check();
