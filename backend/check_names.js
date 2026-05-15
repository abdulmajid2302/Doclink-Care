import mongoose from 'mongoose';
import 'dotenv/config';
import Doctor from './Models/Doctor.js';

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    const all = await Doctor.find({});
    console.log(`Total doctors: ${all.length}`);
    for (const d of all) {
        if (d.name.includes('Hussain')) {
            console.log(`- "${d.name}" (${d._id})`);
        }
    }
    process.exit();
}
check();
