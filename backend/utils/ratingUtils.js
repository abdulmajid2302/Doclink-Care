import Doctor from '../Models/Doctor.js';
import Review from '../Models/Review.js';

/**
 * Recalculates and updates a doctor's cached rating and review count.
 * @param {string} doctorId - The ID of the doctor to update.
 */
export const updateDoctorRating = async (doctorId) => {
    try {
        const reviews = await Review.find({ doctorId });

        if (reviews.length === 0) {
            await Doctor.findByIdAndUpdate(doctorId, {
                rating: 0,
                numReviews: 0
            });
            return;
        }

        const total = reviews.reduce((acc, r) => acc + r.rating, 0);
        const avg = total / reviews.length;

        await Doctor.findByIdAndUpdate(doctorId, {
            rating: parseFloat(avg.toFixed(1)),
            numReviews: reviews.length
        });

        console.log(`[RATING_SYNC] Updated Doctor ${doctorId}: Rating ${avg.toFixed(1)}, Reviews ${reviews.length}`);
    } catch (error) {
        console.error(`[RATING_SYNC_ERROR] Failed to update rating for doctor ${doctorId}:`, error.message);
    }
};
