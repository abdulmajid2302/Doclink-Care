import mongoose from 'mongoose';
import 'dotenv/config';
import Doctor from '../Models/Doctor.js';
import Patient from '../Models/Patient.js';
import { normalizePhone } from '../utils/phoneNormalization.js';

const migrate = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        const doctors = await Doctor.find({});
        console.log(`Found ${doctors.length} doctors`);

        for (const doc of doctors) {
            if (doc.phone) {
                const normalized = normalizePhone(doc.phone);
                if (normalized !== doc.phone) {
                    console.log(`Normalizing Doctor ${doc.email}: ${doc.phone} -> ${normalized}`);
                    doc.phone = normalized;
                    await doc.save();
                }
            }
        }

        const users = await User.find({});
        console.log(`Found ${users.length} users`);

        for (const user of users) {
            if (user.phone) {
                const normalized = normalizePhone(user.phone);
                if (normalized !== user.phone) {
                    console.log(`Normalizing User ${user.email}: ${user.phone} -> ${normalized}`);
                    user.phone = normalized;
                    await user.save();
                }
            }
        }

        console.log('Migration complete');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};

migrate();
