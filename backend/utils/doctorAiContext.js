/**
 * Build a compact practice context for Doctor Practice AI
 * (appointments, patients, remaining slots, clinics).
 */
import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';
import { generateDoctorSlots } from './slotEngine.js';

const fmtDate = (d) => {
  if (!d) return '';
  try {
    return new Date(d).toISOString().split('T')[0];
  } catch {
    return String(d);
  }
};

export const buildDoctorPracticeContext = async (doctorId) => {
  const doctor = await Doctor.findById(doctorId)
    .select('name specialization experience clinics clinicName city consultationFee visitDuration timings phone email')
    .lean();

  if (!doctor) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const in7 = new Date(today);
  in7.setDate(in7.getDate() + 7);

  const [upcoming, pending, recentCompleted, slotsData] = await Promise.all([
    Appointment.find({
      doctorId,
      isDeletedByDoctor: { $ne: true },
      status: { $in: ['pending', 'confirmed'] }
    })
      .sort({ appointmentDate: 1, appointmentTime: 1 })
      .limit(25)
      .select('patientName patientPhone patientEmail appointmentDate appointmentTime preferredDate preferredTime status clinicName notes prescription symptoms')
      .lean(),
    Appointment.countDocuments({
      doctorId,
      status: 'pending',
      isDeletedByDoctor: { $ne: true }
    }),
    Appointment.find({
      doctorId,
      status: 'completed',
      isDeletedByDoctor: { $ne: true }
    })
      .sort({ updatedAt: -1 })
      .limit(8)
      .select('patientName appointmentDate appointmentTime clinicName prescription notes')
      .lean(),
    generateDoctorSlots(doctorId, 7).catch(() => [])
  ]);

  const clinics = (doctor.clinics || []).filter((c) => !c.isDeleted).map((c) => ({
    name: c.clinicName || 'Clinic',
    city: c.city || '',
    fee: c.consultationFee,
    visitDuration: c.visitDuration,
    address: c.address || ''
  }));

  if (!clinics.length && doctor.clinicName) {
    clinics.push({
      name: doctor.clinicName,
      city: doctor.city || '',
      fee: doctor.consultationFee,
      visitDuration: doctor.visitDuration,
      address: ''
    });
  }

  const slotSummary = (slotsData || []).map((day) => ({
    date: day.date,
    day: day.day,
    total: day.totalSlotsCount || 0,
    booked: day.bookedSlotsCount || 0,
    remaining: day.availableSlotsCount || 0,
    freeTimes: (day.slots || [])
      .filter((s) => !s.isBooked)
      .slice(0, 12)
      .map((s) => `${s.displayTime || s.time}${s.clinicName ? ` @ ${s.clinicName}` : ''}${s.session && s.session !== 'full' ? ` (${s.session})` : ''}`)
  }));

  const todayStr = today.toISOString().split('T')[0];
  const todaySlots = slotSummary.find((d) => d.date === todayStr) || null;

  const upcomingBrief = upcoming.map((a) => ({
    patient: a.patientName,
    phone: a.patientPhone || '',
    date: fmtDate(a.appointmentDate || a.preferredDate),
    time: a.appointmentTime || a.preferredTime || '',
    status: a.status,
    clinic: a.clinicName || '',
    notes: a.notes || '',
    symptoms: a.prescription?.symptoms || a.symptoms || ''
  }));

  const completedBrief = recentCompleted.map((a) => ({
    patient: a.patientName,
    date: fmtDate(a.appointmentDate),
    time: a.appointmentTime || '',
    clinic: a.clinicName || '',
    rx: a.prescription
      ? {
          symptoms: a.prescription.symptoms || '',
          diagnosis: a.prescription.diagnosis || '',
          medicines: a.prescription.medicines || ''
        }
      : null
  }));

  return {
    doctor: {
      name: doctor.name,
      specialization: doctor.specialization,
      experience: doctor.experience
    },
    clinics,
    counts: {
      pendingRequests: pending,
      upcomingListed: upcomingBrief.length
    },
    todaySlots,
    next7DaysSlots: slotSummary,
    upcomingAppointments: upcomingBrief,
    recentCompleted: completedBrief,
    howToUpdateSlots: {
      page: '/doctor/clinics',
      sidebarLabel: 'Clinics',
      steps: [
        'Open Clinics from the left sidebar (or go to /doctor/clinics)',
        'Edit the clinic whose hours you want to change',
        'Open Weekly Schedule / Timings',
        'Turn on Morning, Evening, and/or Night and set start–end times',
        'Save — available slots update automatically for patients'
      ],
      note: 'Practice AI reports remaining slots; it cannot edit timings for you. Use Clinics → Timings to change your schedule.'
    },
    generatedAt: new Date().toISOString()
  };
};
