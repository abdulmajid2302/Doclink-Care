import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Patient from '../Models/Patient.js';
import Appointment from '../Models/Appointment.js';
import { deleteMyPatientAccount } from '../Controller/accountController.js';

let mongoServer;

const call = async (user, body) => {
  const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  await deleteMyPatientAccount({ user, body, headers: {}, ip: '127.0.0.1', get: () => '' }, res);
  return res;
};

const makePatient = async (extra = {}) =>
  Patient.create({
    name: 'Ayesha Khan',
    email: `ayesha${Date.now()}${Math.random().toString(16).slice(2)}@example.com`,
    phone: `0300${Math.floor(1000000 + Math.random() * 8999999)}`,
    password: 'Secret123', // the model hashes it on save
    role: 'patient',
    ...extra,
  });

const appointment = (patientId, status) => ({
  patientId,
  doctorId: new mongoose.Types.ObjectId(),
  patientName: 'Ayesha Khan',
  patientEmail: 'a@example.com',
  patientPhone: '03001234567',
  doctorName: 'Dr. Sana',
  preferredDate: new Date('2030-01-15'),
  preferredTime: '10:00 AM',
  status,
});

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('patient deletes their own account', () => {
  test('needs the word DELETE and the right password', async () => {
    const p = await makePatient();
    expect((await call(p, { confirm: 'yes', password: 'Secret123' })).statusCode).toBe(400);
    expect((await call(p, { confirm: 'DELETE', password: 'wrong' })).statusCode).toBe(401);
    expect((await Patient.findById(p._id)).isDeleted).not.toBe(true);
  });

  test('wipes personal details, frees the email, keeps only completed visits', async () => {
    const p = await makePatient({ bloodGroup: 'O+', gender: 'female' });
    const email = p.email;
    await Appointment.create([appointment(p._id, 'pending'), appointment(p._id, 'completed')], { validateBeforeSave: false });

    const res = await call(p, { confirm: 'delete', password: 'Secret123' });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);

    const after = await Patient.findById(p._id);
    expect(after.isDeleted).toBe(true);
    expect(after.name).toBe('Deleted user');
    expect(after.email).not.toBe(email);
    expect(after.bloodGroup).toBeUndefined();
    expect(await bcrypt.compare('Secret123', after.password)).toBe(false);
    expect(await Patient.findOne({ email })).toBeNull();

    const left = await Appointment.find({ patientId: p._id });
    expect(left.map((a) => a.status)).toEqual(['completed']);

    // A second attempt finds nothing to delete.
    expect((await call(p, { confirm: 'DELETE', password: 'Secret123' })).statusCode).toBe(404);
  });

  test('Google-only accounts confirm with the word alone', async () => {
    const p = await makePatient({ googleId: 'g-123' });
    expect((await call(p, { confirm: 'DELETE' })).statusCode).toBe(200);
  });

  test('Apple accounts confirm with the word and lose the Apple link', async () => {
    const p = await makePatient({ appleId: 'apple-xyz' });
    // No Apple key configured in tests, so revoking is skipped quietly.
    expect((await call(p, { confirm: 'DELETE', appleAuthorizationCode: 'code' })).statusCode).toBe(200);
    expect((await Patient.findById(p._id)).appleId).toBeUndefined();
    expect(await Patient.findOne({ appleId: 'apple-xyz' })).toBeNull();
  });
});
