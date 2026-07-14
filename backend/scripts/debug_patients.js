
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/doclink';
        await mongoose.connect(uri);
        console.log('MongoDB Connected');
    } catch (error) {
        console.error('Connection Error:', error);
        process.exit(1);
    }
};

const runDebug = async () => {
    await connectDB();

    try {
        const doctors = await mongoose.connection.db.collection('doctors').find({
            name: { $regex: 'Majid', $options: 'i' }
        }).toArray();

        if (doctors.length === 0) {
            console.log('No doctor found "Majid"');
            return;
        }

        const doctor = doctors[0];
        console.log(`\nFound Doctor: ${doctor.name} (_id: ${doctor._id})`);

        const appointments = await mongoose.connection.db.collection('appointments').find({
            $or: [
                { doctorId: doctor._id },
                { doctorId: doctor._id.toString() }
            ]
        }).toArray();

        console.log(`\nFound ${appointments.length} total appointments.`);

        if (appointments.length > 0) {
            console.log('\n--- First Appointment Detail ---');
            const apt = appointments[0];
            console.log(JSON.stringify(apt, null, 2));

            console.log(`\nChecking Patient ID: ${apt.patientId}`);
            const patient = await mongoose.connection.db.collection('users').findOne({ _id: apt.patientId });
            console.log(`Patient in Users Collection: ${patient ? 'YES' : 'NO'}`);
            if (patient) console.log(JSON.stringify(patient, null, 2));
        }

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.disconnect();
    }
};

runDebug();
