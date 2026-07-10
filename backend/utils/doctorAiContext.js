/**
 * Build a rich practice context for Doctor Practice AI
 * (this doctor's profile, clinics, appointments, slots — never admin/other users).
 */
import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import { generateDoctorSlots, getEnabledBlocks, normalizeTimings } from './slotEngine.js';

const fmtDate = (d) => {
  if (!d) return '';
  try {
    return new Date(d).toISOString().split('T')[0];
  } catch {
    return String(d);
  }
};

/** Local calendar YYYY-MM-DD (avoids UTC day-shift vs toISOString) */
const localDateStr = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const summarizeTimings = (timings) => {
  const normalized = normalizeTimings(timings || {});
  return WEEK_DAYS.map((day) => {
    const t = normalized[day];
    const blocks = getEnabledBlocks(t);
    if (!blocks.length) {
      return { day, available: false, windows: [] };
    }
    return {
      day,
      available: true,
      windows: blocks.map((b) => ({
        session: b.key,
        start: b.start,
        end: b.end
      }))
    };
  });
};

/** Compact day slot view for the AI — counts + session windows, not every time */
const summarizeDaySlots = (day, index) => {
  const slots = day?.slots || [];
  const free = slots.filter((s) => !s.isBooked);
  const bySession = {};

  for (const s of slots) {
    const clinic = s.clinicName || 'Clinic';
    const session = s.session && s.session !== 'full' ? s.session : 'hours';
    const key = `${clinic}|${session}`;
    if (!bySession[key]) {
      bySession[key] = {
        clinic,
        session,
        first: s.displayTime || s.time,
        last: s.displayTime || s.time,
        total: 0,
        remaining: 0
      };
    }
    bySession[key].last = s.displayTime || s.time;
    bySession[key].total += 1;
    if (!s.isBooked) bySession[key].remaining += 1;
  }

  return {
    isToday: index === 0,
    date: day.date,
    day: day.day,
    total: day.totalSlotsCount || slots.length,
    booked: day.bookedSlotsCount || slots.filter((s) => s.isBooked).length,
    remaining: day.availableSlotsCount ?? free.length,
    sessions: Object.values(bySession),
    firstFree: free[0]
      ? `${free[0].displayTime || free[0].time}${free[0].clinicName ? ` @ ${free[0].clinicName}` : ''}`
      : null,
    lastFree: free.length
      ? `${free[free.length - 1].displayTime || free[free.length - 1].time}${
          free[free.length - 1].clinicName ? ` @ ${free[free.length - 1].clinicName}` : ''
        }`
      : null
  };
};

/** Doctor-facing DocLink help only (no admin / internal APIs) */
export const DOCTOR_SYSTEM_GUIDE = {
  dashboard: 'Sidebar → Dashboard — overview of appointments and practice stats',
  appointments: 'Sidebar → Appointments — accept, complete, or manage visit requests',
  patients: 'Sidebar → Patients — your patient list from DocLink bookings',
  clinics: 'Sidebar → Clinics — edit clinic details, fees, and Weekly Schedule / Timings (Morning / Evening / Night)',
  clinicDesk:
    'Sidebar → Clinic Desk — manage clinic assistants (staff), walk-ins, and desk tools. Open the Assistants tab to add staff.',
  reviews: 'Sidebar → Reviews — patient feedback on your profile',
  profile: 'Sidebar → Profile — view your public professional profile',
  settings: 'Sidebar → Settings / Profile Settings — account, password, notifications preferences',
  doctorAI: 'Doctor AI button — Practice mode for your clinic data; Learning mode for medical study with sources',
  patientPortal: 'Patient Dashboard link — browse the patient-facing DocLink site (separate from admin)',
  assistantLogin: 'Clinic staff sign in at /assistant/login (not the doctor login, not admin)'
};

export const HOW_TO_ADD_ASSISTANT = {
  sidebarLabel: 'Clinic Desk',
  path: '/doctor/clinic-desk',
  steps: [
    'Open Clinic Desk from the left sidebar',
    'Open the Assistants tab',
    'Fill Add Assistant: Full Name, Email, optional Phone, Password (min 6 characters)',
    'Tap Create Assistant Account',
    'Share the email + password with your staff (shown once after create)',
    'Staff sign in at /assistant/login to use the clinic desk for your practice'
  ],
  manage: [
    'Same page: activate/deactivate an assistant, or remove them',
    'Deactivated assistants cannot log in until you turn them back on'
  ],
  note: 'Practice AI guides you; it cannot create the assistant account for you. Use Clinic Desk → Assistants.'
};

export const buildDoctorPracticeContext = async (doctorId) => {
  const doctor = await Doctor.findById(doctorId)
    .select(
      'name email phone specialization experience qualifications about gender city clinicName consultationFee visitDuration timings clinics approvalStatus isVerified profileImage pmdcNumber'
    )
    .lean();

  if (!doctor) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayLocal = localDateStr(today);

  const [upcoming, pending, confirmed, completedCount, totalAppointments, recentCompleted, slotsData, reviewStats, assistants] =
    await Promise.all([
      Appointment.find({
        doctorId,
        isDeletedByDoctor: { $ne: true },
        status: { $in: ['pending', 'confirmed'] }
      })
        .sort({ appointmentDate: 1, appointmentTime: 1 })
        .limit(30)
        .select(
          'patientName patientPhone patientEmail appointmentDate appointmentTime preferredDate preferredTime status clinicName notes prescription'
        )
        .lean(),
      Appointment.countDocuments({
        doctorId,
        status: 'pending',
        isDeletedByDoctor: { $ne: true }
      }),
      Appointment.countDocuments({
        doctorId,
        status: 'confirmed',
        isDeletedByDoctor: { $ne: true }
      }),
      Appointment.countDocuments({
        doctorId,
        status: 'completed',
        isDeletedByDoctor: { $ne: true }
      }),
      Appointment.countDocuments({
        doctorId,
        isDeletedByDoctor: { $ne: true }
      }),
      Appointment.find({
        doctorId,
        status: 'completed',
        isDeletedByDoctor: { $ne: true }
      })
        .sort({ updatedAt: -1 })
        .limit(10)
        .select('patientName appointmentDate appointmentTime clinicName prescription notes')
        .lean(),
      generateDoctorSlots(doctorId, 7).catch(() => []),
      (async () => {
        try {
          const Review = (await import('../Models/Review.js')).default;
          const reviews = await Review.find({ doctorId }).select('rating').lean();
          if (!reviews.length) return { count: 0, average: null };
          const sum = reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0);
          return { count: reviews.length, average: Math.round((sum / reviews.length) * 10) / 10 };
        } catch {
          return { count: 0, average: null };
        }
      })(),
      ClinicAssistant.find({ doctorId, isDeleted: { $ne: true } })
        .select('name email phone isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean()
        .catch(() => [])
    ]);

  const clinics = (doctor.clinics || [])
    .filter((c) => !c.isDeleted)
    .map((c) => ({
      name: c.clinicName || 'Clinic',
      city: c.city || '',
      fee: c.consultationFee,
      visitDuration: c.visitDuration,
      address: c.address || '',
      weeklySchedule: summarizeTimings(c.timings)
    }));

  if (!clinics.length && (doctor.clinicName || doctor.timings)) {
    clinics.push({
      name: doctor.clinicName || 'Primary clinic',
      city: doctor.city || '',
      fee: doctor.consultationFee,
      visitDuration: doctor.visitDuration,
      address: '',
      weeklySchedule: summarizeTimings(doctor.timings)
    });
  }

  const slotSummary = (slotsData || []).map((day, index) => summarizeDaySlots(day, index));
  // Index 0 from generateDoctorSlots is always "today" (past times already excluded)
  const todaySlots = slotSummary[0] || null;

  const upcomingBrief = upcoming.map((a) => ({
    patient: a.patientName,
    phone: a.patientPhone || '',
    email: a.patientEmail || '',
    date: fmtDate(a.appointmentDate || a.preferredDate),
    time: a.appointmentTime || a.preferredTime || '',
    status: a.status,
    clinic: a.clinicName || '',
    notes: a.notes || '',
    symptoms: a.prescription?.symptoms || ''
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

  const clinicAssistants = (assistants || []).map((a) => ({
    name: a.name,
    email: a.email,
    phone: a.phone || '',
    isActive: Boolean(a.isActive)
  }));

  return {
    doctor: {
      name: doctor.name,
      email: doctor.email,
      phone: doctor.phone,
      specialization: doctor.specialization,
      experience: doctor.experience,
      qualifications: doctor.qualifications || '',
      about: doctor.about || '',
      gender: doctor.gender || '',
      city: doctor.city || '',
      pmdcNumber: doctor.pmdcNumber || '',
      approvalStatus: doctor.approvalStatus || '',
      isVerified: Boolean(doctor.isVerified)
    },
    clinics,
    clinicAssistants,
    counts: {
      pendingRequests: pending,
      confirmedUpcoming: confirmed,
      completedTotal: completedCount,
      appointmentsTotal: totalAppointments,
      upcomingListed: upcomingBrief.length,
      reviews: reviewStats.count,
      averageRating: reviewStats.average,
      assistantsTotal: clinicAssistants.length,
      assistantsActive: clinicAssistants.filter((a) => a.isActive).length
    },
    todayLocalDate: todayLocal,
    todaySlots,
    next7DaysSlots: slotSummary,
    upcomingAppointments: upcomingBrief,
    recentCompleted: completedBrief,
    doctorSystemGuide: DOCTOR_SYSTEM_GUIDE,
    howToAddAssistant: HOW_TO_ADD_ASSISTANT,
    howToUpdateSlots: {
      sidebarLabel: 'Clinics',
      steps: [
        'Open Clinics from the left sidebar',
        'Edit the clinic whose hours you want to change',
        'Open Weekly Schedule / Timings',
        'Turn on Morning, Evening, and/or Night and set start–end times',
        'Save — available slots update automatically for patients'
      ],
      note: 'Practice AI reports remaining slots; it cannot edit timings for you. Use Clinics → Timings.'
    },
    generatedAt: new Date().toISOString()
  };
};
