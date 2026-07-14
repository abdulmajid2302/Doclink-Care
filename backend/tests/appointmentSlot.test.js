import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Appointment, { buildSlotKey } from '../Models/Appointment.js';

let mongoServer;

const baseAppointment = (overrides = {}) => ({
  patientId: new mongoose.Types.ObjectId(),
  doctorId: DOCTOR_ID,
  patientName: 'Test Patient',
  patientEmail: 'patient@example.com',
  doctorName: 'Dr. Test',
  specialization: 'Cardiology',
  consultationFee: 1000,
  preferredDate: new Date('2026-08-01T00:00:00.000Z'),
  preferredTime: '10:00 AM',
  clinicName: 'Main Clinic',
  status: 'pending',
  ...overrides
});

const DOCTOR_ID = new mongoose.Types.ObjectId();

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Appointment.init(); // ensure indexes (incl. unique slotKey) are built
}, 60000);

afterEach(async () => {
  await Appointment.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('buildSlotKey', () => {
  it('produces a key for slot-holding statuses', () => {
    expect(buildSlotKey({ doctorId: DOCTOR_ID, status: 'pending', preferredDate: new Date('2026-08-01'), preferredTime: '10:00 AM', clinicName: 'Main Clinic' })).toBeTruthy();
    expect(buildSlotKey({ doctorId: DOCTOR_ID, status: 'confirmed', preferredDate: new Date('2026-08-01'), preferredTime: '10:00 AM', clinicName: 'Main Clinic' })).toBeTruthy();
  });

  it('returns null for released statuses', () => {
    expect(buildSlotKey({ doctorId: DOCTOR_ID, status: 'cancelled', preferredDate: new Date('2026-08-01'), preferredTime: '10:00 AM' })).toBeNull();
    expect(buildSlotKey({ doctorId: DOCTOR_ID, status: 'completed', preferredDate: new Date('2026-08-01'), preferredTime: '10:00 AM' })).toBeNull();
  });

  it('returns null when date or time is missing', () => {
    expect(buildSlotKey({ doctorId: DOCTOR_ID, status: 'pending', preferredTime: '10:00 AM' })).toBeNull();
    expect(buildSlotKey({ doctorId: DOCTOR_ID, status: 'pending', preferredDate: new Date('2026-08-01') })).toBeNull();
  });

  it('normalizes time casing/whitespace so equivalent slots collide', () => {
    const a = buildSlotKey({ doctorId: DOCTOR_ID, status: 'pending', preferredDate: new Date('2026-08-01'), preferredTime: '10:00 AM', clinicName: 'Main Clinic' });
    const b = buildSlotKey({ doctorId: DOCTOR_ID, status: 'pending', preferredDate: new Date('2026-08-01'), preferredTime: '  10:00   am ', clinicName: 'main clinic' });
    expect(a).toBe(b);
  });
});

describe('atomic double-booking guard', () => {
  it('rejects a second active booking for the same doctor/date/time slot', async () => {
    await Appointment.create(baseAppointment());
    await expect(Appointment.create(baseAppointment({ patientEmail: 'other@example.com' })))
      .rejects.toMatchObject({ code: 11000 });
    expect(await Appointment.countDocuments({})).toBe(1);
  });

  it('allows the same slot at a different clinic', async () => {
    await Appointment.create(baseAppointment());
    await Appointment.create(baseAppointment({ clinicName: 'Branch Clinic' }));
    expect(await Appointment.countDocuments({})).toBe(2);
  });

  it('frees the slot when the holding appointment is cancelled', async () => {
    const first = await Appointment.create(baseAppointment());
    first.status = 'cancelled';
    await first.save();
    expect(first.slotKey).toBeNull();

    // A new patient can now book the same slot.
    const second = await Appointment.create(baseAppointment({ patientEmail: 'other@example.com' }));
    expect(second.slotKey).toBeTruthy();
    expect(await Appointment.countDocuments({ status: { $in: ['pending', 'confirmed'] } })).toBe(1);
  });

  it('keeps the reservation across a pending -> confirmed transition', async () => {
    const appt = await Appointment.create(baseAppointment());
    const key = appt.slotKey;
    appt.status = 'confirmed';
    await appt.save();
    expect(appt.slotKey).toBe(key);
  });
});
