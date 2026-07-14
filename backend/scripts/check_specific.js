import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

async function checkSpecificDoctor() {
    try {
        const uri = process.env.MONGO_URI;
        await mongoose.connect(uri);
        console.log('Connected');

        const Doctor = mongoose.model('Doctor', new mongoose.Schema({
            name: String,
            clinics: [mongoose.Schema.Types.Mixed],
            timings: mongoose.Schema.Types.Mixed
        }), 'doctors');

        const doc = await Doctor.findOne({ name: /Hussain/i });
        if (doc) {
            console.log(`Doc: ${doc.name}`);
            console.log(`Timings: ${JSON.stringify(doc.timings, null, 2)}`);
            console.log(`Clinics: ${JSON.stringify(doc.clinics, null, 2)}`);
        } else {
            console.log('Not found');
        }

        await mongoose.disconnect();
    } catch (err) { console.error(err); }
}
checkSpecificDoctor();
