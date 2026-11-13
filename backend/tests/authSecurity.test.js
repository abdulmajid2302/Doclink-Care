import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';

// No real email or secrets in tests.
process.env.JWT_SECRET = 'test-secret-for-auth-security';
process.env.DEVICE_VERIFICATION = 'force';

let mongoServer;
let deviceTrust;
let sessionService;
let requireAuth;
let verifyCaptcha;
let AuthSession;
let TrustedDevice;
let Patient;

const sentCodes = [];
const alerts = [];

const mockRes = () => {
  const res = { statusCode: 200, headers: {}, cookies: {} };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.cookie = (k, v) => { res.cookies[k] = v; };
  res.clearCookie = () => {};
  return res;
};

const mockReq = (body = {}, headers = {}) => ({
  body,
  headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/120', ...headers },
  ip: '203.0.113.7',
  socket: {},
  cookies: {}
});

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  deviceTrust = await import('../utils/deviceTrust.js');
  sessionService = await import('../utils/sessionService.js');
  ({ requireAuth } = await import('../middleware/authMiddleware.js'));
  ({ verifyCaptcha } = await import('../middleware/captchaMiddleware.js'));
  AuthSession = (await import('../Models/AuthSession.js')).default;
  TrustedDevice = (await import('../Models/TrustedDevice.js')).default;
  Patient = (await import('../Models/Patient.js')).default;
  deviceTrust.setDeviceMailer({
    code: async (email, name, code) => { sentCodes.push({ email, code }); return { success: true }; },
    alert: async (email, label) => { alerts.push({ email, label }); return { success: true }; }
  });
}, 60000);

afterEach(async () => {
  sentCodes.length = 0;
  alerts.length = 0;
  await mongoose.connection.db.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

const user = { _id: new mongoose.Types.ObjectId(), email: 'ayesha@example.com', name: 'Ayesha' };
const DEVICE = 'device-abcdef0123456789';

describe('new-device verification', () => {
  it('an unknown device gets an emailed code instead of a session', async () => {
    const res = mockRes();
    const ok = await deviceTrust.requireTrustedDevice(mockReq({ deviceId: DEVICE }), res, { user, role: 'patient', email: user.email, name: user.name });
    expect(ok).toBe(false);
    expect(res.body.requiresDeviceVerification).toBe(true);
    expect(res.body.token).toBeUndefined();
    expect(res.body.maskedEmail).toBe('ay****@example.com');
    expect(sentCodes).toHaveLength(1);
    expect(sentCodes[0].code).toMatch(/^\d{6}$/);
  });

  it('the right code trusts the device; next sign-in needs no code', async () => {
    const res = mockRes();
    await deviceTrust.requireTrustedDevice(mockReq({ deviceId: DEVICE }), res, { user, role: 'patient', email: user.email, name: user.name });
    const { challengeId } = res.body;

    const result = await deviceTrust.confirmDeviceChallenge(mockReq(), challengeId, sentCodes[0].code);
    expect(result.challenge).toBeTruthy();
    expect(await TrustedDevice.countDocuments({ userId: user._id })).toBe(1);
    await new Promise((r) => setImmediate(r));
    expect(alerts).toHaveLength(1);

    const again = await deviceTrust.requireTrustedDevice(mockReq({ deviceId: DEVICE }), mockRes(), { user, role: 'patient', email: user.email, name: user.name });
    expect(again).toBe(true);
  });

  it('a code works once, and wrong codes run out', async () => {
    const res = mockRes();
    await deviceTrust.requireTrustedDevice(mockReq({ deviceId: DEVICE }), res, { user, role: 'patient', email: user.email, name: user.name });
    const { challengeId } = res.body;
    const right = sentCodes[0].code;
    const wrong = right === '000000' ? '111111' : '000000';

    for (let i = 0; i < 5; i++) {
      const r = await deviceTrust.confirmDeviceChallenge(mockReq(), challengeId, wrong);
      expect(r.challenge).toBeUndefined();
    }
    const locked = await deviceTrust.confirmDeviceChallenge(mockReq(), challengeId, right);
    expect(locked.status).toBe(429);
  });

  it('a device trusted for one account is not trusted for another', async () => {
    const res = mockRes();
    await deviceTrust.requireTrustedDevice(mockReq({ deviceId: DEVICE }), res, { user, role: 'patient', email: user.email, name: user.name });
    await deviceTrust.confirmDeviceChallenge(mockReq(), res.body.challengeId, sentCodes[0].code);

    const other = { _id: new mongoose.Types.ObjectId(), email: 'bilal@example.com', name: 'Bilal' };
    const ok = await deviceTrust.requireTrustedDevice(mockReq({ deviceId: DEVICE }), mockRes(), { user: other, role: 'patient', email: other.email, name: other.name });
    expect(ok).toBe(false);
  });

  it('no device id still requires a code (old clients cannot skip it)', async () => {
    const res = mockRes();
    const ok = await deviceTrust.requireTrustedDevice(mockReq({}), res, { user, role: 'doctor', email: user.email, name: user.name });
    expect(ok).toBe(false);
    await deviceTrust.confirmDeviceChallenge(mockReq(), res.body.challengeId, sentCodes[0].code);
    expect(await TrustedDevice.countDocuments({})).toBe(0);
  });

  it('a failed email does not leave a usable challenge', async () => {
    deviceTrust.setDeviceMailer({ code: async () => ({ success: false }) });
    const res = mockRes();
    const ok = await deviceTrust.requireTrustedDevice(mockReq({ deviceId: DEVICE }), res, { user, role: 'patient', email: user.email, name: user.name });
    expect(ok).toBe(false);
    expect(res.statusCode).toBe(503);
    deviceTrust.setDeviceMailer({ code: async (email, name, code) => { sentCodes.push({ email, code }); return { success: true }; } });
  });
});

const signIn = async ({ issuedMinutesAgo = 0, lastActiveMinutesAgo = 0 } = {}) => {
  const patient = await Patient.create({ name: 'Ayesha', email: `a${Date.now()}@example.com`, password: 'Secret123!', phone: '03001234567' });
  const iat = Math.floor(Date.now() / 1000) - issuedMinutesAgo * 60;
  const exp = iat + 7 * 24 * 3600;
  const jti = sessionService.newJti();
  const token = jwt.sign({ userId: String(patient._id), role: 'patient', jti, iat, exp }, process.env.JWT_SECRET, { algorithm: 'HS256' });
  await AuthSession.create({
    userId: patient._id,
    role: 'patient',
    jti,
    lastActiveAt: new Date(Date.now() - lastActiveMinutesAgo * 60000),
    expiresAt: new Date(exp * 1000)
  });
  return { token, jti, exp };
};

const callAuth = async (token) => {
  const req = mockReq({}, { authorization: `Bearer ${token}` });
  const res = mockRes();
  let passed = false;
  await requireAuth(req, res, () => { passed = true; });
  return { req, res, passed };
};

describe('sessions', () => {
  it('a fresh active session passes', async () => {
    const { token } = await signIn();
    const { passed, res } = await callAuth(token);
    expect(passed).toBe(true);
    expect(res.headers['x-auth-token']).toBeUndefined();
  });

  it('more than 1 hour without activity signs the session out on the server', async () => {
    const { token, jti } = await signIn({ lastActiveMinutesAgo: 61 });
    const { passed, res } = await callAuth(token);
    expect(passed).toBe(false);
    expect(res.statusCode).toBe(401);
    expect(res.body.code).toBe('SESSION_IDLE');
    expect((await AuthSession.findOne({ jti })).revokedAt).toBeTruthy();
  });

  it('an older token is swapped for a new one with the same 7-day limit', async () => {
    const { token, jti, exp } = await signIn({ issuedMinutesAgo: 20 });
    const { passed, res } = await callAuth(token);
    expect(passed).toBe(true);
    const fresh = res.headers['x-auth-token'];
    expect(fresh).toBeTruthy();
    const decoded = jwt.verify(fresh, process.env.JWT_SECRET);
    expect(decoded.exp).toBe(exp);
    expect(decoded.jti).not.toBe(jti);

    // The new token works; the old one only for a short grace period.
    expect((await callAuth(fresh)).passed).toBe(true);
    const old = await AuthSession.findOne({ jti });
    expect(old.rotatedAt).toBeTruthy();
    expect(old.expiresAt.getTime()).toBeLessThan(Date.now() + 3 * 60000);
  });
});

describe('captcha', () => {
  const run = async (body, headers = {}) => {
    const res = mockRes();
    let passed = false;
    await verifyCaptcha(mockReq(body, headers), res, () => { passed = true; });
    return { passed, res };
  };

  it('the live server rejects the fixed bypass token', async () => {
    const env = { ...process.env };
    process.env.NODE_ENV = 'production';
    process.env.TURNSTILE_SECRET_KEY = 'x';
    try {
      const { passed, res } = await run({ turnstileToken: 'development-bypass-token' }, { origin: 'https://doclink.life' });
      expect(passed).toBe(false);
      expect(res.statusCode).toBe(400);
    } finally {
      process.env.NODE_ENV = env.NODE_ENV;
      if (env.TURNSTILE_SECRET_KEY === undefined) delete process.env.TURNSTILE_SECRET_KEY;
      else process.env.TURNSTILE_SECRET_KEY = env.TURNSTILE_SECRET_KEY;
    }
  });

  it('a browser request without a token is refused; the native app is not', async () => {
    const env = { ...process.env };
    process.env.NODE_ENV = 'production';
    process.env.TURNSTILE_SECRET_KEY = 'x';
    try {
      expect((await run({}, { origin: 'https://doclink.life' })).passed).toBe(false);
      expect((await run({}, { origin: 'https://doclink.life', 'x-doclink-client': 'app' })).passed).toBe(false);
      expect((await run({}, { 'x-doclink-client': 'app' })).passed).toBe(true);
    } finally {
      process.env.NODE_ENV = env.NODE_ENV;
      if (env.TURNSTILE_SECRET_KEY === undefined) delete process.env.TURNSTILE_SECRET_KEY;
      else process.env.TURNSTILE_SECRET_KEY = env.TURNSTILE_SECRET_KEY;
    }
  });
});
