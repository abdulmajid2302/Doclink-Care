import Appointment from '../Models/Appointment.js';
import QueueCounter from '../Models/QueueCounter.js';

/** Clinics in Pakistan run on Pakistan time, whatever the server's zone. */
export const QUEUE_TIME_ZONE = 'Asia/Karachi';

export const ACTIVE_STATUSES = ['waiting', 'called', 'in_consultation'];
export const FINISHED_STATUSES = ['done', 'no_show', 'skipped'];

/** Fallback minutes per patient when there is no history yet today. */
const DEFAULT_CONSULT_MINUTES = 15;

/** Today's (or [date]'s) calendar day in Pakistan time, YYYY-MM-DD. */
export const queueDay = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: QUEUE_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);

export const isValidDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Normalised clinic name used to separate queues of a multi-clinic doctor. */
export const clinicKeyOf = (clinicName) => String(clinicName || 'Main Clinic').trim().toLowerCase();

/**
 * Appointment dates are stored as UTC midnight of the chosen calendar day, so
 * a day's appointments are those between that midnight and the next.
 */
export const dayRange = (day) => {
  const start = new Date(`${day}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
};

/** True when the appointment is booked for [day]. */
export const isAppointmentOnDay = (appointment, day) => {
  const { start, end } = dayRange(day);
  const when = appointment.appointmentDate || appointment.preferredDate;
  if (!when) return false;
  const t = new Date(when).getTime();
  return t >= start.getTime() && t < end.getTime();
};

/** Next token for this doctor + clinic + day (atomic). */
export const nextToken = async (doctorId, clinicName, day) => {
  const counter = await QueueCounter.findOneAndUpdate(
    { doctorId, clinicKey: clinicKeyOf(clinicName), date: day },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
  );
  return counter.seq;
};

/** Serving order: in consultation, called, then waiting (urgent first, then token). */
export const STATUS_ORDER = {
  in_consultation: 0,
  called: 1,
  waiting: 2,
  done: 3,
  no_show: 4,
  skipped: 5
};

export const compareQueueEntries = (a, b) => {
  const s = (STATUS_ORDER[a.queue.status] ?? 9) - (STATUS_ORDER[b.queue.status] ?? 9);
  if (s !== 0) return s;
  if (a.queue.status === 'waiting') {
    const p = (b.queue.priority || 0) - (a.queue.priority || 0);
    if (p !== 0) return p;
  }
  return (a.queue.token || 0) - (b.queue.token || 0);
};

/**
 * Average minutes per consultation today: the mean of the last ten finished
 * consultations with real start/end times, else the doctor's visit duration.
 */
export const averageConsultMinutes = (entries, visitDuration) => {
  const durations = entries
    .filter((e) => e.queue.status === 'done' && e.queue.startedAt && e.queue.endedAt)
    .sort((a, b) => new Date(b.queue.endedAt) - new Date(a.queue.endedAt))
    .slice(0, 10)
    .map((e) => (new Date(e.queue.endedAt) - new Date(e.queue.startedAt)) / 60000)
    .filter((m) => m > 0.5 && m < 180);
  if (durations.length === 0) {
    const fallback = Number(visitDuration);
    return Number.isFinite(fallback) && fallback > 0 ? fallback : DEFAULT_CONSULT_MINUTES;
  }
  return durations.reduce((sum, m) => sum + m, 0) / durations.length;
};

/**
 * Estimated minutes until each active entry is seen, given the order and the
 * average consultation time. The patient currently with the doctor counts as
 * half a consultation remaining (or the real remaining time if known).
 */
export const estimateWaits = (orderedActive, avgMinutes, now = new Date()) => {
  const waits = new Map();
  let elapsed = 0;
  for (const entry of orderedActive) {
    const status = entry.queue.status;
    if (status === 'in_consultation') {
      const started = entry.queue.startedAt ? new Date(entry.queue.startedAt) : now;
      const spent = Math.max(0, (now - started) / 60000);
      waits.set(String(entry._id), 0);
      elapsed += Math.max(avgMinutes - spent, avgMinutes * 0.2);
    } else if (status === 'called') {
      waits.set(String(entry._id), 0);
      elapsed += avgMinutes;
    } else {
      waits.set(String(entry._id), Math.round(elapsed));
      elapsed += avgMinutes;
    }
  }
  return waits;
};

const ENTRY_FIELDS =
  'patientId patientName patientPhone appointmentDate appointmentTime preferredDate preferredTime ' +
  'status clinicName city isUrgent bookedVia consultationFee notes queue createdAt';

/**
 * Everything the queue screens need for one doctor, clinic and day: the
 * checked-in line in serving order with estimated waits, the booked patients
 * not yet checked in, and summary numbers.
 */
export const buildQueueSnapshot = async ({ doctorId, day, clinicName = null, visitDuration }) => {
  const { start, end } = dayRange(day);
  const clinicFilter = clinicName
    ? { clinicName: new RegExp(`^${String(clinicName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    : {};

  const [queued, booked] = await Promise.all([
    Appointment.find({ doctorId, 'queue.date': day, ...clinicFilter })
      .select(ENTRY_FIELDS)
      .lean(),
    Appointment.find({
      doctorId,
      isDeletedByDoctor: { $ne: true },
      status: { $in: ['pending', 'confirmed'] },
      'queue.status': null,
      ...clinicFilter,
      $or: [
        { appointmentDate: { $gte: start, $lt: end } },
        { appointmentDate: null, preferredDate: { $gte: start, $lt: end } },
        { appointmentDate: { $exists: false }, preferredDate: { $gte: start, $lt: end } }
      ]
    })
      .select(ENTRY_FIELDS)
      .sort({ preferredTime: 1 })
      .lean()
  ]);

  const avgMinutes = averageConsultMinutes(queued, visitDuration);
  const ordered = [...queued].sort(compareQueueEntries);
  const active = ordered.filter((e) => ACTIVE_STATUSES.includes(e.queue.status));
  const waits = estimateWaits(active, avgMinutes);

  let position = 0;
  const entries = ordered.map((e) => {
    const isActive = ACTIVE_STATUSES.includes(e.queue.status);
    if (e.queue.status === 'waiting') position += 1;
    return {
      ...e,
      queue: {
        ...e.queue,
        position: e.queue.status === 'waiting' ? position : null,
        estimatedWaitMinutes: isActive ? waits.get(String(e._id)) ?? null : null
      }
    };
  });

  const nowServing = active.find((e) => e.queue.status === 'in_consultation')
    || active.find((e) => e.queue.status === 'called')
    || null;

  return {
    date: day,
    clinicName: clinicName || null,
    entries,
    notCheckedIn: booked,
    stats: {
      waiting: entries.filter((e) => e.queue.status === 'waiting').length,
      inConsultation: entries.filter((e) => e.queue.status === 'in_consultation').length,
      called: entries.filter((e) => e.queue.status === 'called').length,
      done: entries.filter((e) => e.queue.status === 'done').length,
      noShow: entries.filter((e) => e.queue.status === 'no_show').length,
      notCheckedIn: booked.length,
      averageConsultMinutes: Math.round(avgMinutes),
      nowServingToken: nowServing ? nowServing.queue.token : null,
      // Rough time to clear everyone currently in the line.
      estimatedClearMinutes: active.length
        ? Math.round((waits.get(String(active[active.length - 1]._id)) || 0) + avgMinutes)
        : 0
    }
  };
};

/**
 * What one patient sees on their phone for their own appointment.
 * Returns null when the appointment is not in today's queue.
 */
export const patientQueueView = async ({ appointment, visitDuration }) => {
  if (!appointment.queue || !appointment.queue.date || !appointment.queue.status) return null;
  const snapshot = await buildQueueSnapshot({
    doctorId: appointment.doctorId,
    day: appointment.queue.date,
    clinicName: appointment.clinicName,
    visitDuration
  });
  const mine = snapshot.entries.find((e) => String(e._id) === String(appointment._id));
  if (!mine) return null;
  return {
    appointmentId: String(appointment._id),
    date: snapshot.date,
    clinicName: appointment.clinicName,
    token: mine.queue.token,
    status: mine.queue.status,
    priority: mine.queue.priority || 0,
    position: mine.queue.position,
    peopleAhead: mine.queue.position ? mine.queue.position - 1 + snapshot.stats.inConsultation + snapshot.stats.called : 0,
    estimatedWaitMinutes: mine.queue.estimatedWaitMinutes,
    nowServingToken: snapshot.stats.nowServingToken,
    averageConsultMinutes: snapshot.stats.averageConsultMinutes,
    updatedAt: new Date().toISOString()
  };
};
