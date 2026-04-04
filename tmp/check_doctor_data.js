import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../backend/.env') });

const mongoUri = process.env.MONGO_URI;

async function checkDoctor() {
    try {
        await mongoose.connect(mongoUri);
        const Doctor = mongoose.model('Doctor', new mongoose.Schema({}, { strict: false }));

        // Find Dr. Hussain (his id from patientController logs was 69cc21a9530c6b97833ca76d)
        const doctorId = '69cc21a9530c6b97833ca76d';
        const doctor = await Doctor.findById(doctorId);

        if (doctor) {
            console.log('--- Doctor Timings ---');
            console.log(JSON.stringify(doctor.timings, null, 2));
            console.log('--- Clinics ---');
            doctor.clinics.forEach((c, i) => {
                console.log(`Clinic ${i}: ${c.clinicName}`);
                console.log(JSON.stringify(c.timings, null, 2));
            });
        } else {
            console.log('Doctor not found');
        }

        await mongoose.disconnect();
    } catch (error) {
        console.error(error);
    }
}

checkDoctor();
