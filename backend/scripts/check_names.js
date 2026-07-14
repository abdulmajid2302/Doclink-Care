import mongoose from 'mongoose';
import 'dotenv/config';
import Doctor from '../Models/Doctor.js';

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    const doc = await Doctor.findOne({});
    console.log("Doctor Document:", JSON.stringify(doc, null, 2));
    process.exit();
}
check();
