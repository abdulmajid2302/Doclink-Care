import mongoose from 'mongoose';
import Appointment from './backend/Models/Appointment.js';
import Review from './backend/Models/Review.js';
import dotenv from 'dotenv';

dotenv.config();

const migrate = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const reviews = await Review.find({});
        console.log(`Found ${reviews.length} reviews`);

        let updatedCount = 0;
        for (const review of reviews) {
            if (review.appointmentId) {
                const result = await Appointment.updateOne(
                    { _id: review.appointmentId, isReviewed: { $ne: true } },
                    { $set: { isReviewed: true } }
                );
                if (result.modifiedCount > 0) updatedCount++;
            }
        }

        console.log(`Updated ${updatedCount} appointments with isReviewed: true`);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

migrate();
