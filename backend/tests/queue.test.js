import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Appointment from '../Models/Appointment.js';
import QueueCounter from '../Models/QueueCounter.js';
import {
  averageConsultMinutes,
  buildQueueSnapshot,
  dayRange,
  estimateWaits,
  isAppointmentOnDay,
  nextToken,
  queueDay
} from '../utils/queueService.js';

let mongoServer;
const DOCTOR_ID = new mongoose.Types.ObjectId();
const DAY = '2030-01-15';

const appointment = (overrides = {}) => ({
  patientId: new mongoose.Types.ObjectId(),
  doctorId: DOCTOR_ID,
  patientName: 'Patient',
  patientEmail: 'p@example.com',
  doctorName: 'Dr. Test',
  specialization: 'Cardiology',
  consultationFee: 1000,
  preferredDate: new Date(`${DAY}T00:00:00.000Z`),
  preferredTime: '10:00 AM',
  clinicName: 'Main Clinic',
  status: 'confirmed',
  ...overrides
});

const queued = (token, status = 'waiting', extra = {}) =>
  appointment({
    preferredTime: `${9 + token}:00 AM`,
    patientName: `Patient ${token}`,
    queue: { date: DAY, token, status, priority: 0, checkedInAt: new Date(), ...extra }
  });

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Appointment.init();
  await QueueCounter.init();
}, 60000);

afterEach(async () => {
  await Appointment.deleteMany({});
  await QueueCounter.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('queue days', () => {
  it('uses Pakistan time for the queue day', () => {
    // 20:30 UTC is already the next day in Pakistan (UTC+5).
    expect(queueDay(new Date('2030-01-15T20:30:00.000Z'))).toBe('2030-01-16');
    expect(queueDay(new Date('2030-01-15T10:00:00.000Z'))).toBe('2030-01-15');
  });

  it('matches appointments stored as UTC midnight of the chosen day', () => {
    const { start, end } = dayRange(DAY);
    expect(start.toISOString()).toBe('2030-01-15T00:00:00.000Z');
    expect(end.toISOString()).toBe('2030-01-16T00:00:00.000Z');
    expect(isAppointmentOnDay({ preferredDate: new Date('2030-01-15T00:00:00.000Z') }, DAY)).toBe(true);
    expect(isAppointmentOnDay({ preferredDate: new Date('2030-01-16T00:00:00.000Z') }, DAY)).toBe(false);
  });
});

describe('tokens', () => {
  it('hands out sequential tokens per doctor, clinic and day, even when concurrent', async () => {
    const tokens = await Promise.all(
      Array.from({ length: 8 }, () => nextToken(DOCTOR_ID, 'Main Clinic', DAY))
    );
    expect([...tokens].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    // Another clinic of the same doctor has its own numbering.
    expect(await nextToken(DOCTOR_ID, 'City Clinic', DAY)).toBe(1);
    // So does another day.
    expect(await nextToken(DOCTOR_ID, 'Main Clinic', '2030-01-16')).toBe(1);
  });
});

describe('wait estimates', () => {
  it('falls back to the doctor visit duration without history', () => {
    expect(averageConsultMinutes([], 20)).toBe(20);
    expect(averageConsultMinutes([], undefined)).toBe(15);
  });

  it('averages real consultation times', () => {
    const t = (m) => new Date(Date.UTC(2030, 0, 15, 9, m));
    const entries = [
      { queue: { status: 'done', startedAt: t(0), endedAt: t(10) } },
      { queue: { status: 'done', startedAt: t(10), endedAt: t(30) } }
    ];
    expect(averageConsultMinutes(entries, 30)).toBe(15);
  });

  it('counts people ahead in serving order', () => {
    const now = new Date('2030-01-15T09:05:00.000Z');
    const active = [
      { _id: 'a', queue: { status: 'in_consultation', startedAt: new Date('2030-01-15T09:00:00.000Z') } },
      { _id: 'b', queue: { status: 'waiting' } },
      { _id: 'c', queue: { status: 'waiting' } }
    ];
    const waits = estimateWaits(active, 10, now);
    expect(waits.get('a')).toBe(0);
    expect(waits.get('b')).toBe(5); // 10 min average, 5 already spent
    expect(waits.get('c')).toBe(15);
  });
});

describe('snapshot', () => {
  it('orders the line: in consultation, called, urgent waiting, then by token', async () => {
    await Appointment.create([
      queued(1, 'done', { startedAt: new Date(), endedAt: new Date() }),
      queued(2, 'in_consultation', { startedAt: new Date() }),
      queued(3, 'waiting'),
      queued(4, 'waiting', { priority: 1 }),
      queued(5, 'called'),
      appointment({ preferredTime: '03:00 PM', patientName: 'Not here yet' })
    ]);

    const snap = await buildQueueSnapshot({ doctorId: DOCTOR_ID, day: DAY, visitDuration: 10 });
    expect(snap.entries.map((e) => e.queue.token)).toEqual([2, 5, 4, 3, 1]);
    expect(snap.entries.find((e) => e.queue.token === 4).queue.position).toBe(1);
    expect(snap.entries.find((e) => e.queue.token === 3).queue.position).toBe(2);
    expect(snap.stats.nowServingToken).toBe(2);
    expect(snap.stats.waiting).toBe(2);
    expect(snap.stats.done).toBe(1);
    expect(snap.notCheckedIn.map((a) => a.patientName)).toEqual(['Not here yet']);
  });

  it('separates the queues of different clinics', async () => {
    await Appointment.create([
      queued(1),
      { ...queued(1), clinicName: 'City Clinic' }
    ]);
    const main = await buildQueueSnapshot({ doctorId: DOCTOR_ID, day: DAY, clinicName: 'main clinic' });
    expect(main.entries).toHaveLength(1);
    expect(main.entries[0].clinicName).toBe('Main Clinic');
  });
});

describe('appointment status closes the queue entry', () => {
  it('marks the entry done when the doctor completes the appointment', async () => {
    const doc = await Appointment.create(queued(1, 'in_consultation', { startedAt: new Date() }));
    doc.status = 'completed';
    await doc.save();
    const saved = await Appointment.findById(doc._id).lean();
    expect(saved.queue.status).toBe('done');
    expect(saved.queue.endedAt).toBeTruthy();
  });

  it('marks the entry skipped when the appointment is cancelled', async () => {
    const doc = await Appointment.create(queued(1, 'waiting'));
    doc.status = 'cancelled';
    await doc.save();
    const saved = await Appointment.findById(doc._id).lean();
    expect(saved.queue.status).toBe('skipped');
  });

  it('leaves appointments without a queue entry alone', async () => {
    const doc = await Appointment.create(appointment());
    doc.status = 'completed';
    await doc.save();
    const saved = await Appointment.findById(doc._id).lean();
    expect(saved.queue.status).toBeNull();
  });
});
