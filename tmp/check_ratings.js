import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

async function checkRatings() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const Doctor = mongoose.model('Doctor', new mongoose.Schema({
            name: String,
            rating: Number,
            verificationStatus: String,
            isApproved: Boolean
        }), 'doctors');

        const docs = await Doctor.find({});
        console.log(`Total Doctors: ${docs.length}`);
        docs.forEach(d => {
            console.log(`- ${d.name}: Rating=${d.rating}, Status=${d.verificationStatus}, Approved=${d.isApproved}`);
        });

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkRatings();
