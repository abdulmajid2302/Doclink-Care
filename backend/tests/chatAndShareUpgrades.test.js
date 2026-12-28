import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import jwt from 'jsonwebtoken';

import Patient from '../Models/Patient.js';
import Doctor from '../Models/Doctor.js';
import ChatThread from '../Models/ChatThread.js';
import ChatMessage from '../Models/ChatMessage.js';
import DataConsent from '../Models/DataConsent.js';
import AuthSession from '../Models/AuthSession.js';
import patientRoutes from '../routes/patientRoutes.js';
import doctorRoutes from '../routes/doctorRoutes.js';

let mongoServer;
let app;
let patient;
let doctor;
let unapprovedDoctor;
let patientToken;
let doctorToken;

const signFor = async (user, role) => {
  const jti = new mongoose.Types.ObjectId().toString();
  const token = jwt.sign(
    { userId: user._id.toString(), role, jti },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  await AuthSession.create({
    jti,
    userId: user._id,
    role,
    expiresAt: new Date(Date.now() + 3600 * 1000)
  });
  return token;
};

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-at-least-32-chars-long';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  app = express();
  app.use(express.json());
  app.use('/api/patient', patientRoutes);
  app.use('/api/doctor', doctorRoutes);

  patient = await Patient.create({
    name: 'Test Patient',
    email: 'patient.upgrade@test.com',
    password: 'Password123!',
    phone: '03001234567',
    role: 'patient',
    isVerified: true
  });

  doctor = await Doctor.create({
    name: 'Ayesha Khan',
    email: 'doctor.upgrade@test.com',
    password: 'Password123!',
    pmdcNumber: 'PMDC-99881',
    specialization: 'General Physician',
    consultationFee: 1500,
    isApproved: true,
    verificationStatus: 'approved'
  });

  unapprovedDoctor = await Doctor.create({
    name: 'Pending Doc',
    email: 'pending.upgrade@test.com',
    password: 'Password123!',
    pmdcNumber: 'PMDC-99882',
    specialization: 'Cardiology',
    consultationFee: 2000,
    isApproved: false,
    verificationStatus: 'pending'
  });

  patientToken = await signFor(patient, 'patient');
  doctorToken = await signFor(doctor, 'doctor');
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Patient proactive record sharing', () => {
  test('rejects missing doctorId and unapproved doctor', async () => {
    const r1 = await request(app)
      .post('/api/patient/access-requests/share')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ scopes: ['lab'] });
    expect(r1.status).toBe(400);

    const r2 = await request(app)
      .post('/api/patient/access-requests/share')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ doctorId: unapprovedDoctor._id.toString(), scopes: ['lab'] });
    expect(r2.status).toBe(404);
  });

  test('shares records directly with approved doctor and updates without duplicating', async () => {
    const r1 = await request(app)
      .post('/api/patient/access-requests/share')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ doctorId: doctor._id.toString(), scopes: ['lab', 'prescription'], reason: 'Checkup' });
    expect(r1.status).toBe(201);
    expect(r1.body.data.status).toBe('approved');
    expect(r1.body.data.requestedBy).toBe('patient');
    expect(r1.body.data.scopes).toEqual(['lab', 'prescription']);

    const r2 = await request(app)
      .post('/api/patient/access-requests/share')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ doctorId: doctor._id.toString(), scopes: ['all'] });
    expect(r2.status).toBe(201);
    expect(r2.body.data.scopes).toEqual(['all']);

    const count = await DataConsent.countDocuments({ patientId: patient._id, doctorId: doctor._id });
    expect(count).toBe(1);
  });
});

describe('In-chat action cards and voice notes', () => {
  let threadId;

  beforeAll(async () => {
    await DataConsent.deleteMany({ patientId: patient._id, doctorId: doctor._id });
    const thread = await ChatThread.create({
      patientId: patient._id,
      doctorId: doctor._id,
      status: 'open'
    });
    threadId = thread._id.toString();
  });

  test('doctor sends passport_request card and patient approval grants DataConsent', async () => {
    const sendRes = await request(app)
      .post(`/api/doctor/chats/${threadId}/action`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ type: 'passport_request', scopes: ['lab'], note: 'Please share labs' });
    expect(sendRes.status).toBe(201);
    const msg = sendRes.body.data.message;
    expect(msg.kind).toBe('action');
    expect(msg.actionCard.type).toBe('passport_request');
    expect(msg.actionCard.status).toBe('pending');

    const respondRes = await request(app)
      .put(`/api/patient/chats/${threadId}/messages/${msg.id}/action`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ decision: 'accepted' });
    expect(respondRes.status).toBe(200);
    expect(respondRes.body.data.actionCard.status).toBe('accepted');

    const consent = await DataConsent.findOne({ patientId: patient._id, doctorId: doctor._id });
    expect(consent).toBeTruthy();
    expect(consent.status).toBe('approved');
  });

  test('doctor sends followup_invite card and patient can decline', async () => {
    const sendRes = await request(app)
      .post(`/api/doctor/chats/${threadId}/action`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ type: 'followup_invite', note: 'Come in next week' });
    expect(sendRes.status).toBe(201);
    const msgId = sendRes.body.data.message.id;

    const respondRes = await request(app)
      .put(`/api/patient/chats/${threadId}/messages/${msgId}/action`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ decision: 'declined' });
    expect(respondRes.status).toBe(200);
    expect(respondRes.body.data.actionCard.status).toBe('declined');
  });

  test('voice note upload rejects missing file and saves valid audio for patient and doctor', async () => {
    const missingRes = await request(app)
      .post(`/api/patient/chats/${threadId}/voice`)
      .set('Authorization', `Bearer ${patientToken}`);
    expect(missingRes.status).toBe(400);

    const pVoice = await request(app)
      .post(`/api/patient/chats/${threadId}/voice`)
      .set('Authorization', `Bearer ${patientToken}`)
      .field('durationMs', '2400')
      .attach('audio', Buffer.from('WEBM_FAKE_AUDIO_BYTES'), 'voice.webm');
    expect(pVoice.status).toBe(201);
    expect(pVoice.body.data.message.kind).toBe('voice');
    expect(pVoice.body.data.message.attachment.url).toMatch(/^\/uploads\/chat-audio\//);
    expect(pVoice.body.data.message.attachment.durationMs).toBe(2400);

    const dVoice = await request(app)
      .post(`/api/doctor/chats/${threadId}/voice`)
      .set('Authorization', `Bearer ${doctorToken}`)
      .field('durationMs', '1800')
      .attach('audio', Buffer.from('WEBM_FAKE_AUDIO_BYTES'), 'reply.webm');
    expect(dVoice.status).toBe(201);
    expect(dVoice.body.data.message.kind).toBe('voice');
    expect(dVoice.body.data.message.senderRole).toBe('doctor');

    const stored = await ChatMessage.countDocuments({ threadId, kind: 'voice' });
    expect(stored).toBe(2);
  });
});
