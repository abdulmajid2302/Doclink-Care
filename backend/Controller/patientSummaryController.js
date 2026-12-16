import MedicalRecord from '../Models/MedicalRecord.js';
import DataConsent from '../Models/DataConsent.js';
import Appointment from '../Models/Appointment.js';
import ChatThread from '../Models/ChatThread.js';
import Review from '../Models/Review.js';
import { formatDoctorName } from '../utils/doctorName.js';

/**
 * Lightweight console summary that powers the patient app shell:
 * sidebar count badges, the "next visit" card and the dashboard KPIs.
 *
 * Deliberately count-only (no timelines, no populations) so the frontend
 * can poll it every minute without weighing the database down.
 */
export const getPatientSummary = async (req, res) => {
  try {
    const patientId = req.user._id;
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const inFourteenDays = new Date(startOfToday.getTime() + 14 * 24 * 60 * 60 * 1000);

    const [
      unreadAgg,
      unreadThreads,
      totalRecords,
      pendingConsents,
      activeConsents,
      openAppts,
      completedAppts,
      reviews,
    ] = await Promise.all([
      ChatThread.aggregate([
        { $match: { patientId } },
        {
          $group: {
            _id: null,
            unread: { $sum: { $ifNull: ['$unreadPatient', 0] } },
          },
        },
      ]),
      ChatThread.countDocuments({ patientId, unreadPatient: { $gt: 0 } }),
      MedicalRecord.countDocuments({ patientId, isDeleted: false }),
      DataConsent.countDocuments({ patientId, status: 'pending' }),
      DataConsent.countDocuments({ patientId, status: 'approved' }),
      Appointment.find({ patientId, status: { $in: ['pending', 'confirmed'] } })
        .sort({ appointmentDate: -1 })
        .limit(100)
        .lean(),
      Appointment.find({ patientId, status: 'completed' })
        .sort({ appointmentDate: -1 })
        .limit(50)
        .select('_id')
        .lean(),
      Review.find({ patientId }).select('appointmentId').lean(),
    ]);

    const reviewed = new Set(reviews.map((r) => String(r.appointmentId)));
    const feedbackDue = completedAppts.filter((a) => !reviewed.has(String(a._id))).length;

    const withDate = openAppts
      .map((a) => ({
        doc: a,
        date: a.appointmentDate || a.preferredDate || null,
      }))
      .map((entry) => ({
        ...entry,
        time: entry.date ? new Date(entry.date).getTime() : NaN,
      }));

    const future = withDate
      .filter((e) => !Number.isNaN(e.time) && e.time >= startOfToday.getTime())
      .sort((a, b) => a.time - b.time);

    const pendingCount = withDate.filter((e) => e.doc.status === 'pending').length;
    const upcomingCount =
      future.length + withDate.filter((e) => Number.isNaN(e.time)).length;
    const confirmedSoon = future.filter(
      (e) => e.doc.status === 'confirmed' && e.time < inFourteenDays.getTime()
    ).length;

    const first = future[0];
    const nextAppointment = first
      ? {
          _id: String(first.doc._id),
          date: first.date,
          time: first.doc.appointmentTime || first.doc.preferredTime || null,
          status: first.doc.status,
          doctorName: first.doc.doctorName
            ? formatDoctorName(first.doc.doctorName)
            : null,
          specialization: first.doc.specialization || null,
          clinicName: first.doc.clinicName || null,
          city: first.doc.city || null,
        }
      : null;

    // Mirrors Healthcare Journey "needs attention" rules (open items count).
    const openActions =
      pendingCount +
      confirmedSoon +
      feedbackDue +
      unreadThreads +
      pendingConsents;

    res.status(200).json({
      success: true,
      data: {
        unreadMessages: unreadAgg[0]?.unread || 0,
        unreadThreads,
        upcomingCount,
        pendingCount,
        openActions,
        totalRecords,
        activeShares: activeConsents,
        feedbackDue,
        nextAppointment,
        updatedAt: now.toISOString(),
      },
    });
  } catch (error) {
    console.error('[PATIENT SUMMARY] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Could not load your dashboard summary.',
    });
  }
};
